// Turn runner: resolves the snapshot for a chat, assembles the prompt, streams the reply and
// commits the result. Generation runs server-side, so closing the window does not stop it.

import { assemble, type AssembleInput, type AssembleResult, type GenerationType, type Injection } from '../core/assemble.ts';
import { defaultPreset } from '../core/compat/st-preset.ts';
import type { LoreSource } from '../core/lore.ts';
import { createMacroContext, evaluateMacros } from '../core/macros.ts';
import type { Op } from '../core/ops.ts';
import { applyRegex } from '../core/regex.ts';
import { mergeFeatures, MODE_LABEL, presetFeatures, replyOptions, type ReplyFeatures } from '../core/reply.ts';
import type { Character, Chat, ChatMessage, ChatMode, Connection, Lorebook, Persona, Preset, RegexScript, Role, Swipe } from '../core/types.ts';
import { newId } from '../core/util.ts';
import { applyCardEdits, buildEditPrompt, type EditPrompt } from './card-edit.ts';
import type { ChatControl, EditTaskContext, PluginHost, ReceiveResult } from './plugins.ts';
import { buildBody, sendChat, streamChat, type ProviderHooks, type SendResult } from './providers/openai.ts';
import { estimateTokens, MESSAGE_OVERHEAD } from '../core/tokens.ts';
import type { Store } from './store.ts';

export type GenerateEvent =
    | { type: 'job'; jobId: string; messageId: string; swipeId: string; prefix: string }
    | { type: 'prompt'; model?: string; parts: AssembleResult['parts']; warnings: string[]; tokens: AssembleResult['tokens']; lore: AssembleResult['lore']['activated']; tools: string[]; sent?: AssembleResult['parts']; stages?: PromptStage[] }
    | { type: 'progress'; plugin: string; data: unknown }
    | { type: 'text'; text: string }
    | { type: 'reasoning'; text: string }
    | { type: 'finalizing' }
    | { type: 'done'; message: ChatMessage }
    /** A plugin's background work after the reply (e.g. 跑团's settlement) changed the message. */
    | { type: 'update'; message: ChatMessage }
    | { type: 'error'; error: string; message?: ChatMessage }
    /** A plugin asks the window something during the generation (askWindow); answered at /api/jobs/:id/answers/:ask. */
    | { type: 'ask'; id: string; kind: string; payload: unknown };

/** 酒馆助手 generateRaw's built-in prompt names, as trace sources of the assembled prompt. */
const RAW_SOURCES: Record<string, string> = {
    world_info_before: 'worldInfoBefore',
    world_info_after: 'worldInfoAfter',
    char_description: 'charDescription',
    char_personality: 'charPersonality',
    scenario: 'scenario',
    persona_description: 'personaDescription',
    dialogue_examples: 'dialogueExamples',
};
const DEFAULT_RAW_ORDER = ['world_info_before', 'persona_description', 'char_description', 'char_personality', 'scenario', 'world_info_after', 'dialogue_examples', 'chat_history', 'user_input'];

/** An injected prompt from the window: Hearth's shape, or 酒馆助手's (id, content, position, depth, role, should_scan). */
function injectionFrom(raw: unknown): Injection | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const value = String(r.value ?? r.content ?? '');
    if (!value.trim()) return null;
    const position = r.position === 'in_prompt' || r.position === 'before_prompt' || r.position === 'none' ? r.position : 'in_chat';
    const role = r.role === 'user' || r.role === 'assistant' ? r.role : 'system';
    return {
        key: String(r.key ?? r.id ?? newId('inject')),
        value,
        position,
        depth: Math.max(0, Number(r.depth) || 0),
        role,
        scan: r.scan === true || r.should_scan === true,
    };
}

interface Job {
    id: string;
    chatId: string;
    controller: AbortController;
    /** Questions to the window waiting for an answer (askWindow). */
    asks: Map<string, (value: unknown) => void>;
}

interface FollowUp {
    promise: Promise<void>;
    controller: AbortController;
}

/** What the window adds to a generation: a card interface's injected prompts, the questions it answers. */
export interface WindowParts {
    injections?: Injection[];
    /** Kinds of askWindow questions the window answers during this generation. */
    answers?: string[];
    /** Fires when the client SSE connection drops (resolves pending askWindow calls without stopping generation). */
    disconnect?: AbortSignal;
}

/** How long a generation waits for the window to answer. */
const ASK_TIMEOUT = 60_000;
/** How long a background follow-up (e.g. settlement) may run before timing out. */
const FOLLOWUP_TIMEOUT = 180_000;
/** A card interface's own requests kept per chat for the prompt trace. */
const CARD_STAGES = 10;
/** Maximum number of chats whose last prompt snapshot is retained in memory. */
const MAX_PROMPTS = 50;

export interface PromptSnapshot {
    at: number;
    type: GenerationType;
    model: string;
    parts: AssembleResult['parts'];
    warnings: string[];
    tokens: AssembleResult['tokens'];
    lore: AssembleResult['lore']['activated'];
    /** Tools the preset attached to the request (e.g. its reply tool). */
    tools: string[];
    /** What was actually sent, when a plugin's request hook rewrote the assembled messages. */
    sent?: AssembleResult['parts'];
    /** Extra requests plugins sent before the reply (e.g. 跑团's ruling step). */
    stages?: PromptStage[];
}

export interface PromptStage {
    label: string;
    parts: AssembleResult['parts'];
    tools: string[];
}

/** The final request's messages as trace parts. */
function sentParts(messages: unknown): AssembleResult['parts'] {
    if (!Array.isArray(messages)) return [];
    return messages.map((m: Record<string, unknown>) => {
        const text = typeof m.content === 'string' ? m.content : m.content == null ? '' : JSON.stringify(m.content);
        const calls = Array.isArray(m.tool_calls) ? (m.tool_calls as { function?: { name?: string; arguments?: string } }[]).map(c => `→ ${c.function?.name ?? ''} ${c.function?.arguments ?? ''}`).join('\n') : '';
        const content = [text, calls].filter(Boolean).join('\n');
        const role = m.role === 'user' || m.role === 'assistant' ? m.role : 'system';
        return { role, content, sources: [m.role === 'tool' ? 'sentTool' : 'sent'], tokens: estimateTokens(content) + MESSAGE_OVERHEAD } as AssembleResult['parts'][number];
    });
}

/** Names of tools in request extras, for the prompt trace. */
function toolNames(extra?: Record<string, unknown>): string[] {
    const tools = Array.isArray(extra?.tools) ? extra.tools as { function?: { name?: string } }[] : [];
    return tools.map(t => t.function?.name ?? '').filter(Boolean);
}

export class Runtime {
    private store: Store;
    private plugins: PluginHost;
    private jobs = new Map<string, Job>();
    private lastPrompts = new Map<string, PromptSnapshot>();
    /** A card interface's own requests since the chat's last reply, shown with its prompt trace. */
    private cardStages = new Map<string, PromptStage[]>();
    /** Background work after a reply, per chat; the chat's next reply waits for it. */
    private followUps = new Map<string, FollowUp>();
    /** In-flight non-generation requests (cardGenerate, plugin actions) that auto-restart should wait for. */
    private activities = 0;

    constructor(store: Store, plugins: PluginHost) {
        this.store = store;
        this.plugins = plugins;
    }

    /** Tracks an independent async operation (e.g. manual re-settlement) so auto-restart waits for it. */
    async trackActivity<T>(fn: () => Promise<T>): Promise<T> {
        this.activities++;
        try { return await fn(); } finally { this.activities--; }
    }

    private rememberPrompt(chatId: string, snapshot: PromptSnapshot) {
        this.lastPrompts.delete(chatId);
        this.lastPrompts.set(chatId, snapshot);
        if (this.lastPrompts.size > MAX_PROMPTS) {
            const oldest = this.lastPrompts.keys().next().value;
            if (oldest !== undefined) this.lastPrompts.delete(oldest);
        }
    }

    /** Aborts any active work and frees cached trace snapshots when a chat is deleted. */
    disposeChat(chatId: string) {
        for (const job of this.jobs.values()) {
            if (job.chatId === chatId) job.controller.abort();
        }
        const follow = this.followUps.get(chatId);
        if (follow) follow.controller.abort();
        this.lastPrompts.delete(chatId);
        this.cardStages.delete(chatId);
    }

    /** Aborts every running generation and background follow-up (used when quitting immediately). */
    abortAll() {
        for (const job of this.jobs.values()) job.controller.abort();
        for (const follow of this.followUps.values()) follow.controller.abort();
    }

    // ------------------------------------------------------------------------------------------
    // Snapshot resolution
    // ------------------------------------------------------------------------------------------

    persona(chat?: Chat): { name: string; persona?: Persona } {
        const persona = this.store.get<Persona>('persona', chat?.personaId ?? this.store.settings.personaId);
        return { name: persona?.name || this.store.settings.userName || 'User', persona };
    }

    /** The preset is global: every chat uses the one selected in settings. */
    preset(_chat?: Chat): Preset {
        return this.store.get<Preset>('preset', this.store.settings.presetId)
            ?? this.store.list<Preset>('preset')[0]
            ?? defaultPreset();
    }

    connection(): { conn: Connection; key?: string } | null {
        const s = this.store.settings;
        const conn = s.connections.find(c => c.id === s.connectionId) ?? s.connections[0];
        return conn ? { conn, key: this.store.getSecret(`conn:${conn.id}`) } : null;
    }

    /** What requests report back about the endpoint, remembered on the connection. */
    providerHooks(conn: Connection): ProviderHooks {
        return {
            onNamesRejected: () => {
                const list = this.store.settings.connections;
                const target = list.find(c => c.id === conn.id && c.baseUrl === conn.baseUrl);
                // The rest of this turn's requests skip the failing attempt too.
                conn.sendNames = false;
                if (!target || target.sendNames === false) return;
                void this.store.saveSettings({ connections: list.map(c => (c.id === conn.id && c.baseUrl === conn.baseUrl ? { ...c, sendNames: false } : c)) })
                    .catch(error => console.error('保存连接设置失败：', error));
            },
        };
    }

    regexScripts(chat: Chat): RegexScript[] {
        const character = this.store.get<Character>('character', chat.characterId);
        return [...this.preset(chat).regex, ...(character?.regex ?? [])];
    }

    private loreSources(chat: Chat, character: Character, persona?: Persona): LoreSource[] {
        const sources: LoreSource[] = [];
        const add = (id: string | undefined, scope: LoreSource['scope']) => {
            const book = this.store.get<Lorebook>('lorebook', id);
            if (book) sources.push({ book, scope });
        };
        add(chat.lorebookId, 'chat');
        add(persona?.lorebookId, 'persona');
        character.lorebookIds.forEach(id => add(id, 'character'));
        this.store.settings.lore.globalLorebookIds.forEach(id => add(id, 'global'));
        return sources;
    }

    buildInput(chat: Chat, type: GenerationType, messages: ChatMessage[]): AssembleInput {
        const character = this.store.require<Character>('character', chat.characterId);
        const { name: userName, persona } = this.persona(chat);
        const s = this.store.settings;
        return {
            type,
            chatId: chat.id,
            character,
            userName,
            persona: {
                description: persona?.description ?? '',
                position: persona?.position ?? 'in_prompt',
                depth: persona?.depth ?? 2,
                role: persona?.role ?? 'system',
            },
            preset: this.preset(chat),
            lore: { sources: this.loreSources(chat, character, persona), settings: s.lore },
            // 编辑 conversations are about the card, not part of the story.
            messages: messages.filter(m => m.mode !== 'edit'),
            authorsNote: chat.authorsNote,
            variables: { chat: chat.variables ?? {}, global: s.globalVariables ?? {} },
            timedLore: chat.runtime?.timedLore,
            globalRegex: [],
            options: {
                preferCharacterPrompt: s.preferCharacterPrompt,
                preferCharacterJailbreak: s.preferCharacterJailbreak,
                pinExamples: s.pinExamples,
                collapseNewlines: s.collapseNewlines,
            },
            model: this.connection()?.conn.model ?? '',
            reply: replyOptions(chat),
            injections: [],
        };
    }

    // ------------------------------------------------------------------------------------------
    // The composer's switches
    // ------------------------------------------------------------------------------------------

    /** Which of Hearth's reply switches the current preset supports (its entries, or a plugin for it). */
    features(chat: Chat): ReplyFeatures {
        const preset = this.preset(chat);
        return mergeFeatures(presetFeatures(preset), this.plugins.features(preset));
    }

    /** Hearth's own switches first, then the plugins'. */
    controls(chat: Chat): ChatControl[] {
        const character = this.store.require<Character>('character', chat.characterId);
        const f = this.features(chat);
        const r = replyOptions(chat);
        const own: ChatControl[] = [];
        if (f.chat) own.push({ id: 'mode', type: 'mode', label: '回复模式', value: r.mode, options: [['theater', MODE_LABEL.theater], ['chat', MODE_LABEL.chat]], hint: '聊天：暂停剧情，直接和 AI 聊天，回复一次后回到剧场' });
        if (f.deepThink) own.push({ id: 'deepThink', type: 'toggle', label: '深度思考', value: r.deepThink, hint: '回复前先按预设的要求深入思考' });
        if (f.note) own.push({ id: 'note', type: 'note', label: '纸条', value: r.note, hint: '随下一条回复送达，送达后自动清空' });
        return [...own, ...this.plugins.controls({ chat, character, preset: this.preset(chat) })];
    }

    async changeControl(chat: Chat, id: string, value: unknown): Promise<Op[]> {
        if (id === 'mode') return [{ op: 'set', path: ['reply', 'mode'], value: value === 'chat' ? 'chat' : 'theater' }];
        if (id === 'deepThink') return [{ op: 'set', path: ['reply', 'deepThink'], value: value === true }];
        if (id === 'note') return [{ op: 'set', path: ['reply', 'note'], value: String(value ?? '').trim() }];
        const character = this.store.require<Character>('character', chat.characterId);
        return this.plugins.changeControl(id, value, { chat, character, preset: this.preset(chat) });
    }

    /** A prepared request body sent with the active connection (for plugins). */
    async send(body: Record<string, unknown>, signal?: AbortSignal): Promise<SendResult> {
        const link = this.connection();
        if (!link) throw new Error('还没有配置模型连接');
        // Always honour the currently active connection's model (not a stale model from an earlier cached body).
        return sendChat(link.conn, link.key, { ...body, model: link.conn.model }, signal ?? AbortSignal.timeout(300_000), undefined, this.providerHooks(link.conn));
    }

    private async runAssemble(chat: Chat, input: AssembleInput): Promise<AssembleResult> {
        const character = input.character;
        const ctx = { chat, character, input, injections: input.injections as Injection[] };
        for (const fn of this.plugins.before) await fn(ctx);
        const result = assemble(input);
        for (const fn of this.plugins.after) await fn(result, ctx);
        return result;
    }

    /** Assembles without side effects, e.g. for the inspector. `pending` is an unsent user message. */
    /** The request the next message would send, in the chat's current mode. */
    async preview(chatId: string, pending?: string): Promise<Omit<PromptSnapshot, 'at' | 'type' | 'model'>> {
        const chat = this.store.require<Chat>('chat', chatId);
        const mode = chat.mode ?? 'story';
        const messages = [...chat.messages];
        if (pending?.trim()) {
            messages.push(this.userMessage(chat, pending, mode));
        }
        if (mode === 'edit') {
            const prompt = this.editPrompt(chat, messages);
            return { parts: prompt.parts, warnings: [], tokens: this.editTokens(prompt), lore: [], tools: [] };
        }
        const input = this.buildInput(chat, 'normal', messages);
        input.dryRun = true;
        const result = await this.runAssemble(chat, input);
        return { parts: result.parts, warnings: result.warnings, tokens: result.tokens, lore: result.lore.activated, tools: toolNames(result.request) };
    }

    /** What 编辑 tasks see about this chat. */
    editTaskContext(chat: Chat, messages: ChatMessage[]): EditTaskContext {
        const { name, persona } = this.persona(chat);
        return { character: this.store.require<Character>('character', chat.characterId), messages, userName: name, persona };
    }

    private editPrompt(chat: Chat, messages: ChatMessage[]): EditPrompt {
        const character = this.store.require<Character>('character', chat.characterId);
        const preset = this.preset(chat);
        const ctx = this.editTaskContext(chat, messages);
        const extras = this.plugins.editTasks.map(task => {
            try {
                return task.instruction(ctx);
            } catch (error) {
                console.warn(`[runtime] 编辑任务「${task.label}」出错：`, (error as Error).message);
                return '';
            }
        }).filter(Boolean);
        return buildEditPrompt({
            store: this.store,
            character,
            books: character.lorebookIds.map(id => this.store.get<Lorebook>('lorebook', id)).filter((b): b is Lorebook => Boolean(b)),
            messages,
            userName: this.persona(chat).name,
            maxContext: preset.context.maxContext,
            maxTokens: preset.context.maxTokens,
            extras,
        });
    }

    private editTokens(prompt: EditPrompt): PromptSnapshot['tokens'] {
        const { maxContext, maxTokens } = this.preset().context;
        return { total: prompt.tokens, budget: maxContext - maxTokens, maxContext, maxTokens };
    }

    lastPrompt(chatId: string): PromptSnapshot | undefined {
        const snapshot = this.lastPrompts.get(chatId);
        const card = this.cardStages.get(chatId) ?? [];
        if (!card.length) return snapshot;
        if (snapshot) return { ...snapshot, stages: [...(snapshot.stages ?? []), ...card] };
        // No reply yet: the trace shows the card's own requests alone.
        const { maxContext, maxTokens } = this.preset().context;
        return {
            at: Date.now(), type: 'normal', model: this.connection()?.conn.model ?? '', parts: [], warnings: [],
            tokens: { total: 0, budget: maxContext - maxTokens, maxContext, maxTokens }, lore: [], tools: [], stages: card,
        };
    }

    /** The window answers an askWindow question of a running generation. */
    answer(jobId: string, askId: string, value: unknown): boolean {
        const resolve = this.jobs.get(jobId)?.asks.get(askId);
        resolve?.(value);
        return Boolean(resolve);
    }

    /**
     * A request a card interface sends itself (酒馆助手 generate / generateRaw), with the active
     * connection. `raw` builds the messages from the card's ordered prompts; otherwise the preset's
     * prompt is assembled as for a reply, with the card's input and injections. Nothing is saved to
     * the chat; the request shows in the prompt trace.
     */
    async cardGenerate(chatId: string, raw: boolean, config: Record<string, any>, signal?: AbortSignal): Promise<string> {
        return this.trackActivity(async () => {
        const link = this.connection();
        if (!link || !link.conn.baseUrl || !link.conn.model) throw Object.assign(new Error('还没有配置模型连接'), { status: 400 });
        const chat = this.store.require<Chat>('chat', chatId);
        const character = this.store.require<Character>('character', chat.characterId);
        const userInput = typeof config.user_input === 'string' ? config.user_input : '';
        const story = chat.messages.filter(m => m.mode !== 'edit');
        const input = this.buildInput(chat, 'normal', userInput && !raw ? [...story, this.userMessage(chat, userInput, 'story')] : story);
        input.dryRun = true;
        for (const inject of Array.isArray(config.injects) ? config.injects : []) {
            const injection = injectionFrom(inject);
            if (injection) (input.injections ??= []).push(injection);
        }
        const assembled = await this.runAssemble(chat, input);
        let messages: { role: Role; content: string }[];
        if (raw) {
            const order = Array.isArray(config.ordered_prompts) && config.ordered_prompts.length ? config.ordered_prompts : DEFAULT_RAW_ORDER;
            const rawHist = config.max_chat_history;
            const hasHist = rawHist !== null && rawHist !== undefined && rawHist !== '' && typeof rawHist !== 'boolean' && Number.isFinite(Number(rawHist));
            const history = hasHist ? Math.max(0, Number(rawHist)) : Infinity;
            messages = [];
            for (const item of order) {
                if (item && typeof item === 'object') {
                    const role = (['system', 'user', 'assistant'].includes(item.role) ? item.role : 'system') as Role;
                    if (item.content) messages.push({ role, content: String(item.content) });
                } else if (item === 'user_input') {
                    if (userInput) messages.push({ role: 'user', content: userInput });
                } else if (item === 'chat_history') {
                    const chatParts = assembled.parts.filter(p => p.sources.some(s => s.startsWith('chat:')));
                    for (const p of history === Infinity ? chatParts : chatParts.slice(-history || chatParts.length + 1)) messages.push({ role: p.role, content: p.content });
                } else if (typeof item === 'string' && RAW_SOURCES[item]) {
                    for (const p of assembled.parts.filter(p => p.sources.includes(RAW_SOURCES[item]))) messages.push({ role: p.role, content: p.content });
                }
            }
        } else {
            messages = assembled.messages.map(m => ({ role: m.role, content: m.content }));
        }
        const preset = this.preset(chat);
        const custom = config.custom_api && typeof config.custom_api === 'object' ? config.custom_api : {};
        // The card's own API settings (address, key, model) are not used: its requests go through the
        // user's connection. Sampling it asks for applies.
        const body: Record<string, unknown> = {
            ...buildBody(link.conn, { messages, preset, names: { user: input.userName, char: character.name } }, false),
            ...(Number(custom.max_tokens) > 0 ? { max_tokens: Number(custom.max_tokens) } : {}),
            ...(typeof custom.temperature === 'number' ? { temperature: custom.temperature } : {}),
        };
        if (config.json_schema && typeof config.json_schema === 'object') {
            const s = config.json_schema;
            body.response_format = { type: 'json_schema', json_schema: { name: String(s.name ?? 'output'), strict: s.strict !== false, schema: s.value ?? s.schema ?? {} } };
        }
        const stages = this.cardStages.get(chatId) ?? [];
        stages.push({ label: raw ? '角色卡界面的请求（自定义提示词）' : '角色卡界面的请求（按预设组装）', parts: sentParts(body.messages), tools: [] });
        this.cardStages.set(chatId, stages.slice(-CARD_STAGES));
        const timeout = AbortSignal.timeout(300_000);
        const reqSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
        const result = await sendChat(link.conn, link.key, body, reqSignal, { user: input.userName, char: character.name }, this.providerHooks(link.conn));
        return result.text;
        });
    }

    /** Non-streaming helper completion for plugins. */
    async complete(req: { messages: { role: 'system' | 'user' | 'assistant'; content: string }[]; maxTokens?: number; temperature?: number; signal?: AbortSignal }): Promise<string> {
        const link = this.connection();
        if (!link) throw new Error('还没有配置模型连接');
        const base = this.preset();
        const preset = {
            ...base,
            sampling: { ...base.sampling, temperature: req.temperature ?? 0.3 },
            context: { ...base.context, maxTokens: req.maxTokens ?? 1500, stream: true },
        };
        let text = '';
        const timeout = AbortSignal.timeout(120_000);
        const signal = req.signal ? AbortSignal.any([req.signal, timeout]) : timeout;
        for await (const ev of streamChat(link.conn, link.key, { messages: req.messages, preset, names: { user: 'User', char: 'Assistant' } }, signal, undefined, this.providerHooks(link.conn))) {
            if (ev.type === 'text') text += ev.text;
        }
        return text;
    }

    // ------------------------------------------------------------------------------------------
    // Chats
    // ------------------------------------------------------------------------------------------

    private macroText(text: string, chat: Chat, character: Character): string {
        const ctx = createMacroContext({ user: this.persona(chat).name, char: character.name, seed: chat.id });
        return evaluateMacros(text, ctx);
    }

    private userMessage(chat: Chat, text: string, mode: ChatMode = 'story'): ChatMessage {
        const content = applyRegex(this.regexScripts(chat), text, 'user_input', {
            macros: t => this.macroText(t, chat, this.store.require<Character>('character', chat.characterId)),
        });
        const now = Date.now();
        return {
            id: newId('m'),
            role: 'user',
            name: this.persona(chat).name,
            swipes: [{ id: newId('s'), content, createdAt: now }],
            activeSwipe: 0,
            hidden: false,
            createdAt: now,
            ...(mode === 'story' ? {} : { mode }),
        };
    }

    /**
     * A new chat holding the messages up to the given reply version (only that version of it). It
     * starts with the chat variables as they were after that reply; later edits in either chat do
     * not affect the other. Cards and lorebooks stay shared.
     */
    async branchChat(chatId: string, messageId: string, swipeId: string): Promise<Chat> {
        if (this.isBusy(chatId) || this.following(chatId)) {
            throw Object.assign(new Error('请等当前回复和结算结束后再创建分支'), { status: 409 });
        }
        const source = this.store.require<Chat>('chat', chatId);
        const index = source.messages.findIndex(m => m.id === messageId && m.role === 'assistant');
        const anchor = source.messages[index];
        const swipe = anchor?.swipes.find(s => s.id === swipeId);
        if (!anchor || !swipe) {
            throw Object.assign(new Error('找不到要创建分支的回复版本'), { status: 404 });
        }
        const atEnd = index === source.messages.length - 1 && anchor.swipes[anchor.activeSwipe] === swipe;
        const chatState = atEnd ? { variables: source.variables, runtime: source.runtime } : swipe.chatState;
        const now = Date.now();
        return this.store.create(structuredClone({
            ...source,
            id: newId('chat'),
            name: `${source.name} · 分支 #${index + 1}`,
            messages: [...source.messages.slice(0, index), { ...anchor, swipes: [swipe], activeSwipe: 0 }],
            variables: chatState?.variables ?? source.variables,
            runtime: chatState?.runtime ?? {},
            branch: { chatId: source.id, messageId, swipeId, index: index + 1 },
            createdAt: now,
            updatedAt: now,
        }));
    }

    async createChat(characterId: string): Promise<Chat> {
        const character = this.store.require<Character>('character', characterId);
        const now = Date.now();
        const chat: Chat = {
            id: newId('chat'),
            kind: 'chat',
            name: `${character.name} · ${new Date(now).toLocaleString('zh-CN', { hour12: false })}`,
            createdAt: now,
            updatedAt: now,
            characterId,
            messages: [],
            variables: {},
            authorsNote: { content: '', interval: 1, position: 'in_chat', depth: 4, role: 'system', scan: false },
            runtime: {},
        };
        const greetings = [character.fields.firstMessage, ...character.fields.alternateGreetings].filter(g => g.trim());
        if (greetings.length) {
            const scripts = [...this.preset(chat).regex, ...character.regex];
            chat.messages.push({
                id: newId('m'),
                role: 'assistant',
                name: character.name,
                swipes: greetings.map(g => ({
                    id: newId('s'),
                    content: applyRegex(scripts, this.macroText(g, chat, character), 'ai_output', { macros: t => this.macroText(t, chat, character) }),
                    createdAt: now,
                })),
                activeSwipe: 0,
                hidden: false,
                createdAt: now,
            });
        }
        for (const fn of this.plugins.create) {
            await fn({ chat, character });
        }
        return this.store.create(chat);
    }

    // ------------------------------------------------------------------------------------------
    // Generation
    // ------------------------------------------------------------------------------------------

    abort(jobId: string): boolean {
        const job = this.jobs.get(jobId);
        job?.controller.abort();
        return Boolean(job);
    }

    /** Resolves when no generation or background follow-up is running (or after `timeoutMs`). */
    async idle(timeoutMs: number): Promise<void> {
        const until = Date.now() + timeoutMs;
        while ((this.jobs.size || this.followUps.size) && Date.now() < until) {
            await new Promise(r => setTimeout(r, 200));
        }
    }

    /** How many replies are being generated right now. */
    running(): number {
        return this.jobs.size;
    }

    /** A reply, background follow-up (e.g. 结算), card request or plugin action is running. */
    busy(): boolean {
        return this.jobs.size > 0 || this.followUps.size > 0 || this.activities > 0;
    }

    isBusy(chatId: string): string | undefined {
        return [...this.jobs.values()].find(j => j.chatId === chatId)?.id;
    }

    async generate(chatId: string, req: { type: GenerationType; text?: string } & WindowParts, emit: (e: GenerateEvent) => void): Promise<void> {
        if (this.isBusy(chatId)) {
            throw Object.assign(new Error('这个对话正在生成中'), { status: 409 });
        }
        const link = this.connection();
        if (!link || !link.conn.baseUrl || !link.conn.model) {
            throw Object.assign(new Error('还没有配置模型连接：请先在「设置 → 模型连接」里填写接口地址和模型'), { status: 400 });
        }
        let chat = this.store.require<Chat>('chat', chatId);
        const character = this.store.require<Character>('character', chat.characterId);
        const type = req.type;
        const tail = chat.messages[chat.messages.length - 1];
        // A new message goes to the chat's current mode; redoing or continuing a reply keeps its mode.
        const mode: ChatMode = type === 'normal' ? chat.mode ?? 'story' : tail?.mode ?? 'story';
        if (mode === 'edit' && type === 'normal' && !req.text?.trim()) {
            throw Object.assign(new Error('编辑模式下，请写下想怎么改角色卡或世界书'), { status: 400 });
        }
        if ((type === 'swipe' || type === 'regenerate' || type === 'continue') && tail?.role !== 'assistant') {
            throw Object.assign(new Error('最后一条不是角色的回复'), { status: 400 });
        }

        // Register the job synchronously before any await to prevent concurrent generate() races.
        const job: Job = { id: newId('job'), chatId: chat.id, controller: new AbortController(), asks: new Map() };
        this.jobs.set(job.id, job);
        const onDisconnect = () => {
            for (const resolve of [...job.asks.values()]) resolve(null);
        };
        req.disconnect?.addEventListener('abort', onDisconnect, { once: true });

        let background: NonNullable<ReceiveResult['background']>[] = [];
        let followMessageId = '';
        let followTrace: ((label: string, b: Record<string, unknown>) => void) | null = null;
        let followWork: Promise<void> | null = null;

        try {
            // The last reply's background work (e.g. its settlement) finishes first: this turn builds on it.
            const pending = this.followUps.get(chatId);
            if (pending) {
                emit({ type: 'progress', plugin: 'hearth', data: { phase: 'waiting' } });
                let timer: ReturnType<typeof setTimeout> | null = null;
                let onAbort: (() => void) | null = null;
                const aborted = new Promise<void>(resolve => {
                    if (job.controller.signal.aborted) { resolve(); return; }
                    onAbort = resolve;
                    job.controller.signal.addEventListener('abort', onAbort, { once: true });
                });
                await Promise.race([
                    pending.promise,
                    aborted,
                    new Promise<void>(resolve => {
                        timer = setTimeout(() => { pending.controller.abort(); resolve(); }, FOLLOWUP_TIMEOUT);
                    }),
                ]).finally(() => {
                    if (timer) clearTimeout(timer);
                    if (onAbort) job.controller.signal.removeEventListener('abort', onAbort);
                });
                if (job.controller.signal.aborted || !this.store.get<Chat>('chat', chatId)) return;
                chat = this.store.require<Chat>('chat', chatId);
            }

            if (type === 'normal' && req.text?.trim()) {
                const message = this.userMessage(chat, req.text, mode);
                chat = (await this.store.apply({ target: { kind: 'chat', id: chat.id }, ops: [{ op: 'insert', path: ['messages'], value: message }], author: 'user', journal: false })).resource as Chat;
            }

            const last = chat.messages[chat.messages.length - 1];
            const reuseLast = (type === 'swipe' || type === 'regenerate' || type === 'continue') && last?.role === 'assistant';
            if ((type === 'swipe' || type === 'regenerate' || type === 'continue') && !reuseLast) {
                throw Object.assign(new Error('最后一条不是角色的回复'), { status: 400 });
            }
            const context = type === 'swipe' || type === 'regenerate' ? chat.messages.slice(0, -1) : chat.messages;

            const input = this.buildInput(chat, type, context);
            // A card interface's injected prompts (酒馆助手 injectPrompts), like an extension's prompts in 酒馆.
            if (mode === 'story') for (const raw of req.injections ?? []) {
                const injection = injectionFrom(raw);
                if (injection) (input.injections ??= []).push(injection);
            }
            // 编辑 mode sends the card as a document instead of the role-play prompt.
            const edit = mode === 'edit' ? this.editPrompt(chat, context) : null;
            const result: Pick<AssembleResult, 'messages' | 'parts' | 'warnings' | 'tokens' | 'request'> & Partial<AssembleResult> = edit
                ? { messages: edit.messages, parts: edit.parts, warnings: [], tokens: this.editTokens(edit) }
                : await this.runAssemble(chat, input);
            if (job.controller.signal.aborted || !this.store.get<Chat>('chat', chatId)) return;

            const snapshot: PromptSnapshot = {
                at: Date.now(), type, model: link.conn.model,
                parts: result.parts, warnings: [...result.warnings], tokens: result.tokens, lore: result.lore?.activated ?? [], tools: toolNames(result.request),
            };
            // The card interface's requests made for this turn (before it) belong to its trace.
            const cardStages = this.cardStages.get(chat.id);
            if (cardStages?.length) snapshot.stages = [...cardStages];
            this.cardStages.delete(chat.id);
            this.rememberPrompt(chat.id, snapshot);

            // Target swipe
            const now = Date.now();
            let messageId: string;
            let swipeId: string;
            let prefix = '';
            const ops: Op[] = [];
            if (type === 'normal' || !reuseLast) {
                messageId = newId('m');
                swipeId = newId('s');
                ops.push({ op: 'insert', path: ['messages'], value: {
                    id: messageId, role: 'assistant', name: character.name,
                    swipes: [{ id: swipeId, content: '', createdAt: now, model: link.conn.model }],
                    activeSwipe: 0, hidden: false, createdAt: now,
                    ...(mode === 'story' ? {} : { mode }),
                } satisfies ChatMessage });
            } else if (type === 'swipe') {
                messageId = last.id;
                swipeId = newId('s');
                ops.push({ op: 'insert', path: ['messages', `@${last.id}`, 'swipes'], value: { id: swipeId, content: '', createdAt: now, model: link.conn.model } satisfies Swipe });
                ops.push({ op: 'set', path: ['messages', `@${last.id}`, 'activeSwipe'], value: last.swipes.length });
            } else {
                messageId = last.id;
                const swipe = last.swipes[last.activeSwipe];
                swipeId = swipe.id;
                if (type === 'continue') {
                    prefix = swipe.content;
                } else {
                    ops.push({ op: 'set', path: ['messages', `@${last.id}`, 'swipes', `@${swipe.id}`], value: { id: swipe.id, content: '', createdAt: now, model: link.conn.model } satisfies Swipe });
                }
            }
            // Macro side effects ({{setvar}}) and world-info timers persist like in ST.
            if (result.variables) ops.push({ op: 'set', path: ['variables'], value: result.variables.chat });
            if (result.timedLore) ops.push({ op: 'set', path: ['runtime', 'timedLore'], value: result.timedLore });
            chat = (await this.store.apply({ target: { kind: 'chat', id: chat.id }, ops, author: 'system', journal: false })).resource as Chat;
            if (result.variables && JSON.stringify(result.variables.global) !== JSON.stringify(this.store.settings.globalVariables)) {
                await this.store.saveSettings({ globalVariables: result.variables.global });
            }

            const sentReply = replyOptions(chat);
            const answers = new Set(req.answers ?? []);
            const askWindow = (kind: string, payload: unknown): Promise<unknown> => {
                if (!answers.has(kind) || job.controller.signal.aborted || req.disconnect?.aborted) return Promise.resolve(null);
                const askId = newId('ask');
                return new Promise(resolve => {
                    const onAbort = () => done(null);
                    const done = (value: unknown) => {
                        clearTimeout(timer);
                        job.controller.signal.removeEventListener('abort', onAbort);
                        job.asks.delete(askId);
                        resolve(value ?? null);
                    };
                    const timer = setTimeout(() => done(null), ASK_TIMEOUT);
                    job.controller.signal.addEventListener('abort', onAbort, { once: true });
                    job.asks.set(askId, done);
                    emit({ type: 'ask', id: askId, kind, payload });
                });
            };
            const emitPrompt = () => emit({
                type: 'prompt',
                model: snapshot.model,
                parts: result.parts,
                warnings: snapshot.warnings,
                tokens: result.tokens,
                lore: snapshot.lore,
                tools: snapshot.tools,
                ...(snapshot.sent ? { sent: snapshot.sent } : {}),
                ...(snapshot.stages ? { stages: snapshot.stages } : {}),
            });
            emit({ type: 'job', jobId: job.id, messageId, swipeId, prefix });
            emitPrompt();

            const live = (): { current: Chat; message: ChatMessage; swipe: Swipe } | null => {
                const current = this.store.get<Chat>('chat', chatId);
                const message = current?.messages.find(m => m.id === messageId);
                const swipe = message?.swipes.find(s => s.id === swipeId);
                return current && message && swipe ? { current, message, swipe } : null;
            };

            let text = '';
            let reasoning = '';
            let finish: Swipe['finish'] = 'stop';
            let error: string | undefined;
            const request = { messages: result.messages, preset: input.preset, names: { user: input.userName, char: character.name }, extra: result.request };
            let preparedBody: Record<string, unknown> | undefined;
            let usedTools = Boolean(result.request?.tools);

            const streamOnce = async (bodyOverride?: Record<string, unknown>, extraOverride?: Record<string, unknown>) => {
                const activeReq = extraOverride === request.extra ? request : { ...request, extra: extraOverride };
                const stream = streamChat(link.conn, link.key, activeReq, job.controller.signal, bodyOverride, this.providerHooks(link.conn));
                let lastFlush = Date.now();
                for await (const ev of stream) {
                    if (ev.type === 'text') {
                        text += ev.text;
                        emit({ type: 'text', text: ev.text });
                    } else if (ev.type === 'reasoning') {
                        reasoning += ev.text;
                        emit({ type: 'reasoning', text: ev.text });
                    } else if (ev.type === 'done') {
                        finish = ev.finish;
                    }
                    if (Date.now() - lastFlush > 1000) {
                        lastFlush = Date.now();
                        const state = live();
                        if (!state) { job.controller.abort(); break; }
                        state.swipe.content = prefix + text;
                        if (reasoning) state.swipe.reasoning = reasoning;
                        this.store.markDirty('chat', chatId, 1500);
                    }
                }
            };

            try {
                // Run plugin onRequest hooks ONCE per generation (never re-run on tool-rejection retry).
                if (!edit && this.plugins.request.length) {
                    preparedBody = buildBody(link.conn, request, input.preset.context.stream);
                    const before = JSON.stringify(preparedBody);
                    const warnCount = snapshot.warnings.length;
                    for (const { plugin, fn } of this.plugins.requestHooks) {
                        if (job.controller.signal.aborted) break;
                        const currentChat = this.store.get<Chat>('chat', chatId);
                        if (!currentChat) { job.controller.abort(); break; }
                        const ctx = {
                            chat: currentChat, character, preset: input.preset, type, messageId, swipeId, userName: input.userName,
                            warn: (t: string) => { snapshot.warnings.push(t); },
                            send: (b: Record<string, unknown>) => sendChat(link.conn, link.key, b, job.controller.signal, request.names, this.providerHooks(link.conn)),
                            progress: (data: unknown) => emit({ type: 'progress', plugin, data }),
                            trace: (label: string, b: Record<string, unknown>) => {
                                snapshot.stages = [...(snapshot.stages ?? []), { label, parts: sentParts(b.messages), tools: toolNames(b) }];
                                emitPrompt();
                            },
                            signal: job.controller.signal,
                            askWindow,
                        };
                        try {
                            preparedBody = (await fn(preparedBody, ctx)) ?? preparedBody;
                        } catch (e) {
                            if (job.controller.signal.aborted) throw e;
                            snapshot.warnings.push(`插件处理请求时出错，已跳过：${(e as Error).message}`);
                        }
                    }
                    if (job.controller.signal.aborted) {
                        finish = 'aborted';
                    } else {
                        usedTools ||= Boolean(preparedBody.tools);
                        const changed = JSON.stringify(preparedBody) !== before;
                        if (changed) {
                            snapshot.sent = sentParts(preparedBody.messages);
                            snapshot.tools = toolNames(preparedBody);
                        }
                        if (changed || snapshot.warnings.length > warnCount) emitPrompt();
                    }
                }
                if (!job.controller.signal.aborted) {
                    try {
                        await streamOnce(preparedBody, result.request);
                    } catch (e) {
                        const status = (e as { status?: number }).status;
                        const rejectStatus = status === 400 || status === 422 || status === undefined;
                        // Retry once without tools only when the endpoint appears to reject tool fields before emitting text.
                        if (!usedTools || !rejectStatus || text || job.controller.signal.aborted) throw e;
                        console.warn('[runtime] 接口不接受预设附带的工具，改用普通请求重试：', (e as Error).message);
                        snapshot.warnings.push('接口不接受预设附带的工具，已改用普通请求重试');
                        if (preparedBody) {
                            const { tools: _t, tool_choice: _tc, toolConfig: _cfg, ...plainBody } = preparedBody;
                            snapshot.sent = sentParts(plainBody.messages);
                            snapshot.tools = [];
                            emitPrompt();
                            await streamOnce(plainBody, undefined);
                        } else {
                            snapshot.tools = [];
                            emitPrompt();
                            await streamOnce(undefined, undefined);
                        }
                    }
                }
            } catch (e) {
                if (job.controller.signal.aborted) {
                    finish = 'aborted';
                } else {
                    finish = 'error';
                    error = (e as Error).message;
                }
            }

            // If the chat, message or swipe was removed mid-generation, exit cleanly.
            const liveState = live();
            if (!liveState) return;

            // Commit: AI-output regex, plugin post-processing, then one change set for the swipe.
            // 编辑 replies skip both (they are not story text) and apply their edit block instead.
            if (edit || this.plugins.receive.length) emit({ type: 'finalizing' });
            const { current, message, swipe } = liveState;
            let content = prefix + text;
            const extraOps: Op[] = [];
            let edits = swipe.edits;
            const warnBeforeReceive = snapshot.warnings.length;
            if (edit) {
                if (finish === 'aborted' || finish === 'error') {
                    if (content.includes('<card_edit>') && !edits) edits = { results: [], changes: [], note: finish === 'aborted' ? '已中止，修改没有执行' : '生成出错，修改没有执行' };
                } else if (!edits?.changes.length) {
                    try {
                        edits = await applyCardEdits(this.store, character.id, content, edit, finish, { list: this.plugins.editTasks, ctx: this.editTaskContext(current, current.messages) });
                    } catch (e) {
                        edits = { results: [], changes: [], note: `修改没有执行：${(e as Error).message}` };
                    }
                }
            } else {
                if (finish !== 'error' || text) {
                    content = applyRegex(this.regexScripts(current), content, 'ai_output', { macros: t => this.macroText(t, current, character) });
                }
                for (const fn of this.plugins.receive) {
                    try {
                        const out = await fn({ chat: current, character, preset: input.preset, message, swipe, text: content, finish: finish ?? 'stop' });
                        if (out?.text !== undefined) content = out.text;
                        if (out?.ops) extraOps.push(...out.ops);
                        if (out?.background) background.push(out.background);
                    } catch (e) {
                        console.warn('[runtime] 插件整理回复时出错，已跳过：', (e as Error).message);
                        snapshot.warnings.push(`插件整理回复时出错，已跳过：${(e as Error).message}`);
                    }
                }
                // After a story reply arrives, a delivered note is cleared and 聊天 goes back to 剧场.
                const ended = finish as Swipe['finish'];
                if ((ended === 'stop' || ended === 'length') && content.trim()) {
                    const nowReply = replyOptions(current);
                    if (sentReply.note && nowReply.note === sentReply.note && this.features(current).note) extraOps.push({ op: 'set', path: ['reply', 'note'], value: '' });
                    if (sentReply.mode === 'chat' && nowReply.mode === 'chat') extraOps.push({ op: 'set', path: ['reply', 'mode'], value: 'theater' });
                }
            }
            if (snapshot.warnings.length > warnBeforeReceive) emitPrompt();

            const latestLive = live();
            if (!latestLive) return;
            const latest = latestLive.current;
            const finalSwipe: Swipe = {
                ...latestLive.swipe,
                content,
                ...(reasoning ? { reasoning } : {}),
                finish,
                ...(error ? { error } : {}),
                model: link.conn.model,
                chatState: structuredClone({ variables: latest.variables, runtime: latest.runtime }),
                ...(edits ? { edits } : {}),
            };
            const committed = await this.store.apply({
                target: { kind: 'chat', id: chatId },
                ops: [{ op: 'set', path: ['messages', `@${messageId}`, 'swipes', `@${swipeId}`], value: finalSwipe }, ...extraOps],
                author: 'system',
                journal: false,
            });
            let committedChat = committed.resource as Chat;
            if (extraOps.some(o => o.path[0] === 'variables' || o.path[0] === 'runtime')) {
                const updatedState = structuredClone({ variables: committedChat.variables, runtime: committedChat.runtime });
                committedChat = (await this.store.apply({
                    target: { kind: 'chat', id: chatId },
                    ops: [{ op: 'set', path: ['messages', `@${messageId}`, 'swipes', `@${swipeId}`, 'chatState'], value: updatedState }],
                    author: 'system',
                    journal: false,
                })).resource as Chat;
            }
            const finalMessage = committedChat.messages.find(m => m.id === messageId) as ChatMessage;
            if (background.length) {
                followMessageId = messageId;
                followTrace = (label: string, b: Record<string, unknown>) => {
                    snapshot.stages = [...(snapshot.stages ?? []), { label, parts: sentParts(b.messages), tools: toolNames(b) }];
                    emitPrompt();
                };
                // Register followUp BEFORE releasing job so busy() never flickers false.
                followWork = this.startFollowUps(chatId, followMessageId, background, emit, followTrace);
            }
            if (error) {
                emit({ type: 'error', error, message: finalMessage });
            } else {
                emit({ type: 'done', message: finalMessage });
            }
        } finally {
            req.disconnect?.removeEventListener('abort', onDisconnect);
            for (const resolve of [...job.asks.values()]) resolve(null);
            this.jobs.delete(job.id);
        }

        if (followWork) {
            await followWork;
        }
    }

    /** Starts plugins' background work after a reply, one after another, and reports each change. */
    private startFollowUps(chatId: string, messageId: string, list: NonNullable<ReceiveResult['background']>[], emit: (e: GenerateEvent) => void, trace: (label: string, body: Record<string, unknown>) => void): Promise<void> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FOLLOWUP_TIMEOUT);
        const promise = (async () => {
            for (const fn of list) {
                if (controller.signal.aborted || !this.store.get<Chat>('chat', chatId)) break;
                try {
                    const out = await fn({ signal: controller.signal, trace });
                    if (!out?.ops?.length || !this.store.get<Chat>('chat', chatId)) continue;
                    const done = await this.store.apply({ target: { kind: 'chat', id: chatId }, ops: out.ops, author: 'system', journal: false });
                    const message = (done.resource as Chat).messages.find(m => m.id === messageId);
                    if (message) emit({ type: 'update', message });
                } catch (e) {
                    console.warn('[runtime] 回复之后的后台处理出错：', (e as Error).message);
                }
            }
        })().finally(() => {
            clearTimeout(timer);
            if (this.followUps.get(chatId)?.promise === promise) this.followUps.delete(chatId);
        });
        this.followUps.set(chatId, { promise, controller });
        return promise;
    }

    /** The chat has background work running (the next reply will wait for it). */
    following(chatId: string): boolean {
        return this.followUps.has(chatId);
    }
}
