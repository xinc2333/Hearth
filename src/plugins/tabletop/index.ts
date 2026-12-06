// 跑团: dice checks, attributes and attitudes. See docs/tabletop.md.
//
// Each story turn, for a card with a 跑团 sheet and a preset with the 跑团 entries:
//   1. 裁定 — the preset's request plus the ruling step goes out with hearth_check forced; the model
//      lists the uncertain actions and an outcome for each result tier; Hearth rolls.
//   2. 叙述 — the preset's request plus this turn's outcomes goes out as the reply request.
//   3. 结算 — once the reply is shown, the same request plus the reply and the settlement step goes
//      out in the background with hearth_settle forced; Hearth applies what changed to the state the
//      reply version carries. The next reply waits for it.
// The ruling belongs to the reply message, so other versions of the reply keep the same dice.
// Presets whose 叙述 entry still asks for a <结算> block in the reply are settled from that block.

import type { Op } from '../../core/ops.ts';
import { replyOptions } from '../../core/reply.ts';
import { estimateTokens, MESSAGE_OVERHEAD } from '../../core/tokens.ts';
import type { Chat, ChatMessage, Persona, Preset } from '../../core/types.ts';
import type { HearthPlugin, PluginApi } from '../../server/plugins.ts';
import { adaptTask } from './adapt.ts';
import { decay } from './attitude.ts';
import { rulesFrom } from './rules.ts';
import { runRuling } from './ruling.ts';
import { sceneOf } from './scene.ts';
import { applySettleArgs, applySettlement, extractSettlement, parseSettleArgs, SETTLE_TOOL_NAME } from './settle.ts';
import { appendReply, appendStep, forceTool, replyForHistory, replyTools } from './shape.ts';
import { CHECK_TOOL_NAME } from './ruling.ts';
import { messageData, PLUGIN_ID, stateBefore, type Ruling, type SwipeData, type TabletopState } from './sheet.ts';
import { rulingText, stateText } from './text.ts';

type StepKind = 'ruling' | 'narrate' | 'pass' | 'settle';
type EntryKind = StepKind | `${StepKind}-lead`;
type Entries = Partial<Record<EntryKind, string>> & { role?: 'system' | 'user' | 'assistant' };
const STEPS = new Set<string>(['ruling', 'narrate', 'pass', 'settle']);
// Any step marker, also one for a step this version doesn't run (the 世界 entries of 跑团 1.3, or a
// newer version's): it ends the entry before it, and its own text never goes out as an ordinary entry.
const MARKER = /<<<\|\s*hearth\s*\|\s*([a-z][a-z-]*?)(-lead)?\s*>>>/gi;

/**
 * Splits the 跑团 entries' text out of a message: what stays, and the text of each entry kind. The
 * text of a step Hearth doesn't run is dropped.
 */
export function takeEntries(content: string): { rest: string; found: Partial<Record<EntryKind, string>> } {
    const found: Partial<Record<EntryKind, string>> = {};
    const marks = [...content.matchAll(MARKER)];
    if (!marks.length) return { rest: content, found };
    const rest = content.slice(0, marks[0].index).trimEnd();
    marks.forEach((m, i) => {
        const step = m[1].toLowerCase();
        if (!STEPS.has(step)) return;
        const end = i + 1 < marks.length ? marks[i + 1].index : content.length;
        const kind = `${step}${m[2] ? '-lead' : ''}` as EntryKind;
        const text = content.slice((m.index ?? 0) + m[0].length, end).trim();
        if (text) found[kind] = found[kind] ? `${found[kind]}\n\n${text}` : text;
    });
    return { rest, found };
}

const enabledEntries = (preset: Preset) => {
    const on = new Set(preset.order.filter(o => o.enabled).map(o => o.id));
    return preset.prompts.filter(p => on.has(p.id));
};

function mergeEntries(target: Entries, found: Partial<Record<EntryKind, string>>, role?: 'system' | 'user' | 'assistant') {
    for (const [k, v] of Object.entries(found) as [EntryKind, string][]) {
        target[k] = target[k] ? `${target[k]}\n\n${v}` : v;
    }
    if ((found.ruling || found.settle) && role) target.role ??= role;
}

function entriesFromPreset(preset: Preset, evalMacros?: (text: string) => string): Entries {
    const found: Entries = {};
    for (const p of enabledEntries(preset)) {
        if (!MARKER.test(p.content)) continue;
        MARKER.lastIndex = 0;
        const out = takeEntries(evalMacros ? evalMacros(p.content) : p.content);
        mergeEntries(found, out.found, p.role);
    }
    return found;
}

function resolveUserName(api: PluginApi, chat: Chat, before: number, fallback = ''): string {
    for (let i = Math.min(before, chat.messages.length) - 1; i >= 0; i--) {
        const m = chat.messages[i];
        if (m.role === 'user' && m.mode !== 'edit' && !m.hidden && m.name) return m.name;
    }
    if (fallback) return fallback;
    const persona = api.store.get<Persona>('persona', chat.personaId ?? api.store.settings.personaId);
    return persona?.name || api.store.settings.userName || '';
}

/** The preset carries an enabled 跑团 裁定 entry. */
export function presetReady(preset: Preset): boolean {
    return enabledEntries(preset).some(p => /<<<\|\s*hearth\s*\|\s*ruling\s*>>>/i.test(p.content));
}

const passOn = (chat: Chat) => (chat.plugins?.[PLUGIN_ID] as { pass?: boolean } | undefined)?.pass === true;

function lastUserText(messages: ChatMessage[], before: number): string {
    for (let i = before - 1; i >= 0; i--) {
        const m = messages[i];
        if (m.role === 'user' && m.mode !== 'edit' && !m.hidden) return m.swipes[m.activeSwipe]?.content ?? '';
    }
    return '';
}

function withAdded(state: TabletopState, ruling: Ruling | undefined): TabletopState {
    const next = structuredClone(state);
    for (const [name, sheet] of Object.entries(ruling?.added ?? {})) next.characters[name] ??= structuredClone(sheet);
    return next;
}

const DEFAULT_PASS = '【本轮检定】这一轮开启了「检定绝对通过」：不掷骰，主角的行动全部顺利完成。';
const SETTLE_RETRIES = 2;

/** What the settlement step needs from the reply request, kept for the chat's latest reply. */
interface SettleSource {
    messageId: string;
    swipeId: string;
    body: Record<string, unknown>;
    texts: Entries;
    userName: string;
}

const swipePath = (messageId: string, swipeId: string) => ['messages', `@${messageId}`, 'swipes', `@${swipeId}`, 'plugins', PLUGIN_ID];

/** Step 3: asks for the settlement of a written reply and applies it to `state` (the reply's state, already advanced). */
async function settle(api: PluginApi, source: SettleSource, state: TabletopState, ruling: Ruling, reply: string, scene: Set<string>, opts: { signal?: AbortSignal; trace?: (label: string, body: Record<string, unknown>) => void } = {}): Promise<SwipeData> {
    const texts = source.texts;
    const content = [texts.settle ?? '', ruling.checks.length ? rulingText(ruling) : '', stateText(state, source.userName, scene)].filter(Boolean).join('\n\n');
    const history = replyForHistory(reply);
    // Without the reply request (Hearth restarted since), the step goes out on its own.
    const body = forceTool(Array.isArray(source.body.messages) && source.body.messages.length
        ? appendStep(appendReply(source.body, history), { content, lead: texts['settle-lead'], role: texts.role }, 'settle')
        : { messages: [{ role: 'system', content }, { role: 'user', content: `【刚才的回复】\n${history}` }] }, SETTLE_TOOL_NAME);
    let lastError = '';
    for (let attempt = 1; attempt <= SETTLE_RETRIES; attempt++) {
        if (opts.signal?.aborted) break;
        try {
            opts.trace?.(attempt > 1 ? `跑团结算（重试）` : '跑团结算', body);
            const res = await api.send(body, opts.signal);
            const call = res.toolCalls.find(c => c.function?.name === SETTLE_TOOL_NAME) ?? res.toolCalls.find(c => /"attitudes"/.test(c.function?.arguments ?? ''));
            const args = parseSettleArgs(call?.function?.arguments || res.text);
            if (!args) throw new Error(res.toolCalls.length ? `模型调用了 ${res.toolCalls.map(c => c.function?.name).join('、')}，没有调用结算工具` : '模型没有调用结算工具');
            const next = structuredClone(state);
            const results = applySettleArgs(next, args, source.userName);
            const present = Array.isArray(args.present) ? args.present.map(String).filter(Boolean) : [];
            return { state: next, settle: { raw: JSON.stringify(args), results, present } };
        } catch (error) {
            lastError = (error as Error).message;
            api.log(`结算失败（第 ${attempt} 次）：`, lastError);
        }
    }
    return { state, settle: { raw: '', results: [], status: 'failed', error: lastError || '已中止' } };
}

const plugin: HearthPlugin = {
    setup(api) {
        const rules = () => rulesFrom(api.config());
        // The 跑团 entries of the latest assembly, per chat (they never go out as ordinary entries).
        const entries = new Map<string, Entries>();
        // Entries extracted before assemble() (prevents squashSystemMessages from swallowing neighbors).
        const preExtracted = new WeakMap<object, Entries>();
        // The latest reply request per chat, for its settlement (and a retry of it).
        const MAX_CACHED = 64;
        const sources = new Map<string, SettleSource>();
        const remember = <T>(map: Map<string, T>, key: string, value: T) => {
            map.delete(key);
            map.set(key, value);
            if (map.size > MAX_CACHED) {
                const oldest = map.keys().next().value;
                if (oldest !== undefined) map.delete(oldest);
            }
        };

        api.onBeforeAssemble(ctx => {
            const preset = ctx.input.preset;
            const on = new Set(preset.order.filter(o => o.enabled).map(o => o.id));
            const hasStep = preset.prompts.some(p => {
                if (!on.has(p.id)) return false;
                MARKER.lastIndex = 0;
                return MARKER.test(p.content);
            });
            if (!hasStep) return;
            const macroCtx = api.macros.context({
                user: ctx.input.userName,
                char: ctx.input.character.name,
                seed: ctx.input.chatId,
            });
            const found: Entries = {};
            const prompts = preset.prompts.map(p => {
                if (!on.has(p.id)) return p;
                MARKER.lastIndex = 0;
                if (!MARKER.test(p.content)) return p;
                MARKER.lastIndex = 0;
                const out = takeEntries(p.content);
                const evaluated: Partial<Record<EntryKind, string>> = {};
                for (const [k, v] of Object.entries(out.found) as [EntryKind, string][]) {
                    evaluated[k] = api.macros.evaluate(v, macroCtx);
                }
                mergeEntries(found, evaluated, p.role);
                return { ...p, content: out.rest };
            });
            ctx.input.preset = { ...preset, prompts };
            preExtracted.set(ctx.input, found);
        });

        api.onAfterAssemble((result, ctx) => {
            const found: Entries = { ...(preExtracted.get(ctx.input) ?? {}) };
            let changed = false;
            for (const part of result.parts) {
                if (part.messageId) continue;
                MARKER.lastIndex = 0;
                if (!MARKER.test(part.content)) continue;
                MARKER.lastIndex = 0;
                const out = takeEntries(part.content);
                mergeEntries(found, out.found, part.role);
                part.content = out.rest;
                part.tokens = out.rest.trim() ? estimateTokens(out.rest) + MESSAGE_OVERHEAD : 0;
                changed = true;
            }
            const hasFound = Object.keys(found).some(k => k !== 'role');
            if (!ctx.input.dryRun) {
                if (hasFound) remember(entries, ctx.chat.id, found);
                else entries.delete(ctx.chat.id);
            }
            if (!changed) return;
            result.parts = result.parts.filter(p => p.content.trim());
            result.messages = result.parts.map(p => ({ role: p.role, content: p.content, ...(p.name ? { name: p.name } : {}) }));
            result.tokens.total = result.parts.reduce((s, p) => s + p.tokens, 0);
        });

        api.onRequest(async (body, ctx) => {
            if (!ctx.messageId || !ctx.swipeId || !ctx.send) return;
            const texts = entries.get(ctx.chat.id);
            if (!texts?.ruling || !texts.narrate) return;
            // 聊天 talks with the AI outside the story: no 跑团.
            if (replyOptions(ctx.chat).mode === 'chat') return;
            const chat = ctx.chat;
            const index = chat.messages.findIndex(m => m.id === ctx.messageId);
            if (index < 0) return;
            const before = stateBefore(chat, index, ctx.character);
            if (!before) return;
            const userName = ctx.userName ?? '';
            const userText = lastUserText(chat.messages, index);
            const role = texts.role;
            const scene = (state: TabletopState, ruling?: Ruling) => sceneOf({ chat, index, state, characterName: ctx.character.name, userName, texts: [userText], ruling });

            let ruling = messageData(chat.messages[index])?.ruling;
            if (!ruling || ruling.userText !== userText || Boolean(ruling.error) || (passOn(chat) && ruling.skipped !== 'pass')) {
                if (passOn(chat)) {
                    ruling = { userText, checks: [], skipped: 'pass' };
                } else {
                    ctx.progress?.({ phase: 'ruling', checks: [] });
                    const working = structuredClone(before);
                    const content = [texts.ruling, stateText(working, userName, scene(working)), `【这一轮的用户输入】\n${userText || '（没有写新的行动，让剧情自然推进）'}`].join('\n\n');
                    try {
                        ruling = await runRuling({
                            body: forceTool(appendStep(body, { content, lead: texts['ruling-lead'], role }, 'ruling'), CHECK_TOOL_NAME),
                            send: ctx.send,
                            state: working,
                            userName,
                            userText,
                            rules: rules(),
                            onRound: (round, sent, checks) => {
                                ctx.trace?.(`跑团裁定 · 第 ${round} 次`, sent);
                                ctx.progress?.({ phase: 'ruling', round, checks });
                            },
                        });
                    } catch (error) {
                        if (ctx.signal?.aborted) throw error;
                        ctx.warn?.(`跑团裁定没有完成，这一轮按没有检定继续：${(error as Error).message}`);
                        ruling = { userText, checks: [], error: (error as Error).message };
                    }
                }
                await api.store.apply({
                    target: { kind: 'chat', id: chat.id },
                    ops: [{ op: 'set', path: ['messages', `@${ctx.messageId}`, 'plugins', PLUGIN_ID], value: { ruling } }],
                    author: `plugin:${api.id}`,
                    journal: false,
                });
            }
            ctx.progress?.({ phase: 'narrating', checks: ruling.checks, skipped: ruling.skipped });
            const pass = ruling.skipped === 'pass';
            const state = withAdded(before, ruling);
            const content = [pass ? texts.pass || DEFAULT_PASS : rulingText(ruling), stateText(state, userName, scene(state, ruling)), texts.narrate].filter(Boolean).join('\n\n');
            const lead = pass ? texts['pass-lead'] ?? texts['narrate-lead'] : texts['narrate-lead'];
            const reply = replyTools(appendStep(body, { content, lead, role }, pass ? 'pass' : 'results'));
            if (texts.settle) remember(sources, chat.id, { messageId: ctx.messageId, swipeId: ctx.swipeId, body: reply, texts, userName });
            return reply;
        });

        api.onAfterReceive(ctx => {
            const ruling = messageData(ctx.message)?.ruling;
            if (!ruling) return;
            // Older presets ask for the settlement inside the reply.
            const { text, raw } = extractSettlement(ctx.text);
            if (ctx.finish === 'error' || ctx.finish === 'aborted' || (!text.trim() && !raw)) return raw === null ? undefined : { text };
            const index = ctx.chat.messages.findIndex(m => m.id === ctx.message.id);
            const before = stateBefore(ctx.chat, index, ctx.character);
            if (!before) return raw === null ? undefined : { text };
            const source = sources.get(ctx.chat.id);
            const userName = resolveUserName(api, ctx.chat, index, source?.userName ?? '');
            const state = withAdded(before, ruling);
            state.turn += 1;
            decay(state, rules());
            const ops: Op[] = [];
            if (ruling.skipped === 'pass' && passOn(ctx.chat)) ops.push({ op: 'set', path: ['plugins', PLUGIN_ID, 'pass'], value: false });
            const path = swipePath(ctx.message.id, ctx.swipe.id);
            if (raw !== null || !source || source.messageId !== ctx.message.id || source.swipeId !== ctx.swipe.id) {
                const results = raw ? applySettlement(state, raw, userName) : [];
                const data: SwipeData = { state, ...(raw ? { settle: { raw, results } } : {}) };
                return { text, ops: [{ op: 'set', path, value: data }, ...ops] };
            }
            // Step 3 runs once the reply is saved; until then the reply shows that it is being settled.
            const pending: SwipeData = { state, settle: { raw: '', results: [], status: 'pending', at: Date.now() } };
            return {
                text,
                ops: [{ op: 'set', path, value: pending }, ...ops],
                background: async ({ signal, trace }) => {
                    const scene = sceneOf({ chat: ctx.chat, index, state, characterName: ctx.character?.name, userName, texts: [lastUserText(ctx.chat.messages, index), text], ruling });
                    const data = await settle(api, source, state, ruling, text, scene, { signal, trace });
                    return { ops: [{ op: 'set', path, value: data }] };
                },
            };
        });

        // 「重新结算」 for a reply whose settlement failed (or needs re-running from the pre-turn state).
        api.registerAction('settle', async ({ chat, character, preset, payload }) => {
            const messageId = String(payload.messageId ?? '');
            const swipeId = String(payload.swipeId ?? '');
            const message = chat.messages.find(m => m.id === messageId);
            const swipe = message?.swipes.find(s => s.id === swipeId);
            const ruling = messageData(message)?.ruling;
            if (!message || !swipe || !ruling) throw Object.assign(new Error('找不到这条回复的跑团数据'), { status: 404 });
            const index = chat.messages.indexOf(message);
            const existing = swipe.plugins?.[PLUGIN_ID] as SwipeData | undefined;
            const kept = existing?.state;
            const before = stateBefore(chat, index, character);
            if (!kept && !before) throw Object.assign(new Error('这张卡还没有跑团数据'), { status: 400 });
            // Always rebuild from `before` when available so re-settling never double-applies prior deltas.
            const state = before ? withAdded(before, ruling) : structuredClone(kept!);
            if (before) {
                state.turn += 1;
                decay(state, rules());
            }
            const known = sources.get(chat.id);
            const userName = resolveUserName(api, chat, index, known?.userName ?? '');
            const macroCtx = api.macros.context({ user: userName || 'User', char: character.name, seed: chat.id });
            const settleText = entries.get(chat.id)?.settle || entriesFromPreset(preset, t => api.macros.evaluate(t, macroCtx)).settle || '';
            // After a restart the reply request is gone: settle from the reply and the data alone.
            const source: SettleSource = known && known.messageId === messageId && known.swipeId === swipeId
                ? known
                : { messageId, swipeId, userName, texts: { settle: settleText }, body: { messages: [] } };
            if (!source.texts.settle) throw Object.assign(new Error('当前预设里没有跑团的结算条目'), { status: 400 });
            const scene = sceneOf({ chat, index, state, characterName: character?.name, userName, texts: [lastUserText(chat.messages, index), swipe.content], ruling });
            const data = await settle(api, source, state, ruling, swipe.content, scene);
            if (data.settle?.status === 'failed') throw Object.assign(new Error(`结算没有完成：${data.settle.error}`), { status: 502 });
            return { ops: [{ op: 'set', path: swipePath(messageId, swipeId), value: data }] };
        });

        api.registerControls({
            list: ({ chat, character, preset }) => {
                if (!presetReady(preset) || !stateBefore(chat, chat.messages.length, character)) return [];
                if (replyOptions(chat).mode === 'chat') return [];
                return [{ id: 'pass', type: 'toggle', label: '检定绝对通过', value: passOn(chat), hint: '这一轮不掷骰，主角的行动全部顺利；发出后自动关掉' }];
            },
            change: (id, value) => (id === 'pass' ? [{ op: 'set', path: ['plugins', PLUGIN_ID, 'pass'], value: value === true }] : []),
        });

        api.registerEditTask(adaptTask);
    },
};

export default plugin;
