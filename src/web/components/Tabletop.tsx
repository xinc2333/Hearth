// 跑团 in the window: the check bar above a reply, the settlement note under it, and the 跑团 tab of
// the inspector. The data comes from the 跑团 plugin (message / swipe plugin data); see docs/tabletop.md.

import { useEffect, useState } from 'react';

import type { Character, Chat, ChatMessage, Preset, PromptEntry } from '../../core/types.ts';
import { TABLETOP_ENTRIES } from '../../plugins/tabletop/entries.ts';
import { describe } from '../../plugins/tabletop/attitude.ts';
import { CORE_ATTRIBUTES, difficultyWord, fmt, levelWord, PROTAGONIST, TIER_LABEL, type Tier } from '../../plugins/tabletop/rules.ts';
import {
    applyYamlEdit, AXES, cardSheet, messageData, relationValue, sheetToYaml, stateBefore, stateFromSheet, stateTarget, swipeData,
    type CheckView, type TabletopState,
} from '../../plugins/tabletop/sheet.ts';
import { api } from '../api.ts';
import { Icon } from '../icons.tsx';
import { change, changeChat, getState, pluginAction, refresh, reloadContext, reportError, toast, useAppState } from '../state.ts';
import { AutoTextarea, Button, Empty, Field } from './common.tsx';

/** Live 跑团 progress while a reply is being prepared. */
export interface TabletopProgress {
    phase: 'ruling' | 'narrating';
    round?: number;
    checks: CheckView[];
    skipped?: 'pass';
}

function against(c: CheckView): string {
    return 'difficulty' in c.against ? difficultyWord(c.against.difficulty) : `对抗 ${c.against.opponent}`;
}

function CheckChip({ check }: { check: CheckView }) {
    const [open, setOpen] = useState(false);
    const tier = check.tier as Tier;
    return (
        <div className={`check tier-${tier}${open ? ' open' : ''}`}>
            <button type="button" className="check-head" onClick={() => setOpen(!open)} aria-expanded={open}>
                <Icon name="dice" size={13} className="check-die" />
                {check.actor !== PROTAGONIST && <span className="check-actor">{check.actor}</span>}
                <span className="check-action">{check.action}</span>
                <span className="check-meta">{against(check)} · {check.line}% · 掷出 {check.roll}</span>
                <span className="check-tier">{TIER_LABEL[tier] ?? check.tier}</span>
            </button>
            {open && (
                <div className="check-body">
                    <p className="check-outcome">{check.outcome}</p>
                    {check.reason && <p><span className="muted">为什么说不准：</span>{check.reason}</p>}
                    <p><span className="muted">有效值：</span>{check.steps.join(' × ')} = {Math.round(check.value)}</p>
                    {'opponent' in check.against && <p><span className="muted">对方：</span>{check.against.steps.join(' × ')} = {Math.round(check.against.value)}</p>}
                    <p className="muted small">成功线 {check.line}：掷出 ≤ {Math.max(1, Math.round(check.line / 10))} 大成功，≤ {check.line} 成功，&gt; {100 - Math.max(1, Math.round((100 - check.line) / 10))} 大失败</p>
                </div>
            )}
        </div>
    );
}

/** The checks of a reply: open rolls shown, hidden rolls folded behind a count. */
export function CheckBar({ message, live }: { message: ChatMessage; live?: TabletopProgress | null }) {
    const [reveal, setReveal] = useState(false);
    const ruling = messageData(message)?.ruling;
    const checks = live?.checks ?? ruling?.checks ?? [];
    const judging = live ? live.phase === 'ruling' : false;
    const skipped = live?.skipped ?? ruling?.skipped;
    if (!live && !ruling) return null;
    const open = checks.filter(c => !c.hidden);
    const hidden = checks.filter(c => c.hidden);
    return (
        <div className="checks">
            {judging && <div className="check-status"><span className="pulse" />{live?.round && live.round > 1 ? `正在裁定（第 ${live.round} 次）…` : '正在裁定…'}</div>}
            {skipped === 'pass' && <div className="check-status"><Icon name="dice" size={13} />本轮检定绝对通过</div>}
            {ruling?.error && !live && <div className="check-status muted" title={ruling.error}><Icon name="dice" size={13} />裁定没有完成，这一轮按没有检定写（{ruling.error}）</div>}
            {open.map((c, i) => <CheckChip key={i} check={c} />)}
            {(reveal ? hidden : []).map((c, i) => <CheckChip key={`h${i}`} check={c} />)}
            {hidden.length > 0 && (
                <button type="button" className="check-hidden" onClick={() => setReveal(!reveal)} title="主角察觉不到的检定">
                    {reveal ? '收起暗骰' : `暗骰 ×${hidden.length}`}
                </button>
            )}
            {!live && !checks.length && !skipped && !ruling?.error && <div className="check-status muted"><Icon name="dice" size={13} />这一轮没有需要掷骰的事</div>}
        </div>
    );
}

/** A settlement still pending after this long is taken as lost (e.g. Hearth was closed meanwhile). */
const STALE_MS = 4 * 60 * 1000;

/**
 * Under a reply: what its settlement changed, from the protagonist's side. The protagonist's own
 * changes show plainly; others' attitudes only say who will remember this, and open on a click.
 */
export function SettleNote({ chat, message }: { chat: Chat; message: ChatMessage }) {
    const [open, setOpen] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [, setTick] = useState(0);
    const data = swipeData(message);
    const settle = data?.settle;
    const pendingAt = settle?.status === 'pending' ? (settle.at ?? 0) : null;
    useEffect(() => {
        if (pendingAt === null) return;
        const left = STALE_MS - (Date.now() - pendingAt);
        if (left <= 0) return;
        const timer = window.setTimeout(() => setTick(t => t + 1), left + 250);
        return () => window.clearTimeout(timer);
    }, [pendingAt]);
    if (!messageData(message)?.ruling || !settle) return null;
    const swipe = message.swipes[message.activeSwipe];
    const retry = () => {
        if (!swipe) return;
        setRetrying(true);
        void pluginAction(chat.id, 'tabletop', 'settle', { messageId: message.id, swipeId: swipe.id })
            .then(() => toast('已重新结算', 'success'))
            .catch(reportError)
            .finally(() => setRetrying(false));
    };
    const stale = settle.status === 'pending' && Date.now() - (settle.at ?? 0) > STALE_MS;
    if (settle.status === 'pending' && !stale) {
        return <div className="settle-note muted"><span className="pulse" />正在结算这一轮…</div>;
    }
    if (settle.status === 'failed' || stale) {
        return (
            <div className="settle-note muted">
                <Icon name="alert" size={13} />
                <span>这一轮没有结算{settle.error ? `：${settle.error}` : ''}</span>
                <button type="button" className="link" disabled={retrying} onClick={retry}>{retrying ? '正在结算…' : '重新结算'}</button>
            </div>
        );
    }
    const done = settle.results.filter(r => r.ok);
    const skipped = settle.results.filter(r => !r.ok);
    if (!done.length && !skipped.length) return null;
    const mine = done.filter(r => r.who === PROTAGONIST && (r.kind === 'status' || r.kind === 'growth'));
    const remember = [...new Set(done.filter(r => r.kind === 'attitude' && r.who).map(r => r.who as string))];
    const rest = done.filter(r => !mine.includes(r));
    const lines = [...rest.map(r => r.text), ...skipped.map(r => `${r.text}（未生效）`)];
    return (
        <div className={`settle-note${!done.length ? ' muted' : ''}`}>
            {mine.length > 0 && <span className="settle-mine">{mine.map(r => r.text.replace(`${PROTAGONIST}：`, '')).join('；')}</span>}
            {lines.length > 0 && (
                <button type="button" className="link settle-more" onClick={() => setOpen(!open)} aria-expanded={open} title="点一下查看具体变化">
                    {open ? '收起' : !done.length ? `有 ${skipped.length} 条结算未生效` : remember.length ? `${remember.join('、')}记住了这件事` : '还有一些变化'}
                </button>
            )}
            {open && <ul className="settle-list">{lines.map((text, i) => <li key={i}>{text}</li>)}</ul>}
        </div>
    );
}

/** Hides the settlement block while the reply is still streaming (when 跑团 is active). */
export function hideSettlement(text: string, active = true): string {
    if (!active || !text.includes('<结算>')) return text;
    const hidden: string[] = [];
    const masked = text.replace(/<(think|thought|thinking)\b[^>]*>[\s\S]*?<\/\1>/gi, m => {
        hidden.push(m);
        return `\u0000TT${hidden.length - 1}\u0000`;
    });
    const cleaned = masked
        .replace(/<结算>[\s\S]*?<\/结算>/g, '')
        .replace(/(?:^|\n)[ \t]*<结算>[\s\S]*$/, '');
    return hidden.length ? cleaned.replace(/\u0000TT(\d+)\u0000/g, (_, i) => hidden[Number(i)]) : cleaned;
}

// ---------------------------------------------------------------------------------------------
// Inspector tab
// ---------------------------------------------------------------------------------------------

function Attributes({ attrs, exact }: { attrs: Record<string, number>; exact: boolean }) {
    const order = [...CORE_ATTRIBUTES, ...Object.keys(attrs).filter(k => !(CORE_ATTRIBUTES as readonly string[]).includes(k))].filter(k => attrs[k] !== undefined);
    if (!order.length) return <p className="muted small">还没有登记属性</p>;
    return (
        <div className={`tt-attrs${exact ? '' : ' words'}`}>
            {order.map(k => (
                <div key={k} className="tt-attr">
                    <span className="tt-attr-name">{k}</span>
                    <span className="tt-attr-value">{exact ? attrs[k] : levelWord(attrs[k])}</span>
                </div>
            ))}
        </div>
    );
}

function CharacterCard({ name, state, exact, userName }: { name: string; state: TabletopState; exact: boolean; userName: string }) {
    const c = state.characters[name];
    const skills = Object.entries(c.skills);
    return (
        <div className="tt-card">
            <div className="tt-card-head">
                <span className="tt-name">{name === PROTAGONIST ? `${PROTAGONIST}${userName ? `（${userName}）` : ''}` : name}</span>
                {c.temporary && <span className="tag subtle">临时登记</span>}
                {c.aliases.length > 0 && <span className="muted small">又名 {c.aliases.join('、')}</span>}
            </div>
            <Attributes attrs={c.attributes} exact={exact} />
            {skills.length > 0 && <p className="small"><span className="muted">特长：</span>{skills.map(([k, v]) => `${k}·${v}`).join('、')}</p>}
            {c.status.length > 0 && <p className="small"><span className="muted">状态：</span>{c.status.map(s => `${s.name}${exact && Object.keys(s.effects).length ? `（${Object.entries(s.effects).map(([k, f]) => `${k}×${fmt(f)}`).join(' ')}）` : ''}`).join('、')}</p>}
            {exact && name !== PROTAGONIST && Object.values(c.traits).some(v => v !== 1) && <p className="small"><span className="muted">性格：</span>{Object.entries(c.traits).map(([k, v]) => `${k} ${fmt(v)}`).join('　')}</p>}
            {exact && c.description && <p className="small muted">{c.description}</p>}
        </div>
    );
}

function RelationCard({ state, index }: { state: TabletopState; index: number }) {
    const r = state.relations[index];
    return (
        <div className="tt-card">
            <div className="tt-card-head">
                <span className="tt-name">{r.from}</span>
                <span className="tt-words">{describe(r)}</span>
                <span className="muted small">熟悉 {r.familiarity}</span>
            </div>
            <div className="tt-axes">
                {AXES.map(([axis, label]) => {
                    const v = relationValue(r, axis);
                    const mood = Math.round(r.mood[axis]);
                    return (
                        <div key={axis} className={`tt-axis axis-${axis}`} title={mood ? `其中一时的情绪 ${mood > 0 ? '+' : ''}${mood}` : undefined}>
                            <span className="tt-axis-name">{label}</span>
                            <span className="tt-bar"><span style={{ width: `${v}%` }} /></span>
                            <span className="tt-axis-value">{v}{mood ? <sup>{mood > 0 ? '+' : ''}{mood}</sup> : null}</span>
                        </div>
                    );
                })}
            </div>
            {r.reasons.length > 0 && (
                <ul className="tt-reasons">
                    {r.reasons.slice().reverse().map((x, i) => <li key={i}>{x.text}{x.change ? <span className="muted">（{x.change}）</span> : null}</li>)}
                </ul>
            )}
        </div>
    );
}

const entryMarker = (kind: string) => new RegExp(`<<<\\|\\s*hearth\\s*\\|\\s*${kind}\\s*>>>`, 'i');

/** The preset has the 跑团 entries switched on: 'ready', 'old' (no 结算 entry yet) or 'missing'. */
function presetStatus(preset: Preset): 'ready' | 'old' | 'missing' {
    const on = new Set(preset.order.filter(o => o.enabled).map(o => o.id));
    const has = (kind: string) => preset.prompts.some(p => on.has(p.id) && entryMarker(kind).test(p.content));
    return !has('ruling') ? 'missing' : has('settle') ? 'ready' : 'old';
}

/**
 * Offers to add the 跑团 entries to the current preset (at the end, switched on). For a preset with
 * older entries, adds the 结算 entry and updates the entries Hearth added itself.
 */
function PresetNotice({ presetId }: { presetId: string }) {
    const presetUpdatedAt = useAppState(s => s.boot?.resources.preset.find(p => p.id === presetId)?.updatedAt);
    const [preset, setPreset] = useState<Preset | null>(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        let live = true;
        void api.get<Preset>('preset', presetId)
            .then(p => { if (live) setPreset(p); })
            .catch(() => { if (live) setPreset(null); });
        return () => { live = false; };
    }, [presetId, presetUpdatedAt]);
    if (!preset) return null;
    const status = presetStatus(preset);
    if (status === 'ready') return null;
    const add = async () => {
        setBusy(true);
        try {
            const template = preset.prompts.find(p => !p.marker);
            const ops = TABLETOP_ENTRIES.flatMap(e => {
                const id = `hearth-tabletop-${e.kind}`;
                const own = preset.prompts.some(p => p.id === id);
                // Keep a user/adapted entry's wording intact, but switch it on if it is currently disabled.
                const existing = !own ? preset.prompts.find(p => entryMarker(e.kind).test(p.content)) : undefined;
                if (existing) {
                    const order = preset.order.find(o => o.id === existing.id);
                    if (order?.enabled) return [];
                    return [order
                        ? { op: 'set' as const, path: ['order', `@${existing.id}`, 'enabled'], value: true }
                        : { op: 'insert' as const, path: ['order'], value: { id: existing.id, enabled: true } }];
                }
                const entry: PromptEntry = {
                    id, name: e.name, role: 'system', content: e.content, marker: false, builtin: false,
                    injection: template?.injection ?? { mode: 'relative', depth: 4, order: 100 }, triggers: [], forbidOverrides: false,
                };
                return [
                    own ? { op: 'set' as const, path: ['prompts', `@${id}`], value: entry } : { op: 'insert' as const, path: ['prompts'], value: entry },
                    preset.order.some(o => o.id === id) ? { op: 'set' as const, path: ['order', `@${id}`, 'enabled'], value: true } : { op: 'insert' as const, path: ['order'], value: { id, enabled: true } },
                ];
            });
            if (!ops.length) return;
            const updated = await change<Preset>('preset', preset.id, ops, status === 'old' ? '更新跑团条目' : '加上跑团条目');
            setPreset(updated);
            await refresh();
            const chatId = getState().activeChatId;
            if (chatId) await reloadContext(chatId).catch(() => {});
            toast(status === 'old' ? '已更新跑团条目，之后每轮回复后单独结算' : '已把跑团条目加到当前预设末尾，可以在预设里查看和修改', 'success');
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="notice small tt-notice">
            {status === 'missing'
                ? <span>当前预设「{preset.name}」里没有跑团条目，跑团不会启动。</span>
                : <span>当前预设的跑团条目是旧版的：结算写在回复末尾，模型容易漏写。更新后，每轮回复之后单独结算。</span>}
            <Button variant="primary" disabled={busy} onClick={() => void add().catch(reportError)}>{busy ? '处理中…' : status === 'missing' ? '加到当前预设' : '更新跑团条目'}</Button>
        </div>
    );
}

export function TabletopTab({ chat, userName, presetId }: { chat: Chat; userName: string; presetId?: string }) {
    const charUpdatedAt = useAppState(s => s.boot?.resources.character.find(c => c.id === chat.characterId)?.updatedAt);
    const [character, setCharacter] = useState<Character | null>(null);
    const [reveal, setReveal] = useState(false);
    const [editing, setEditing] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        let live = true;
        void api.get<Character>('character', chat.characterId)
            .then(c => { if (live) setCharacter(c); })
            .catch(() => { if (live) setCharacter(null); });
        return () => { live = false; };
    }, [chat.characterId, charUpdatedAt]);
    const state = stateBefore(chat, chat.messages.length, character);
    const fromCard = cardSheet(character);
    if (!state) {
        return (
            <div className="tab-body">
                {presetId && <PresetNotice presetId={presetId} />}
                <Empty title="这张卡还没有跑团数据">切换到「编辑」模式，点「数据化适配」，让 AI 通读卡片，建立角色表和初始态度。</Empty>
            </div>
        );
    }
    const save = async (next: TabletopState, note: string) => {
        setSaving(true);
        try {
            await changeChat(chat.id, [{ op: 'set', path: stateTarget(chat), value: next }], note);
            setEditing(null);
            toast('已保存跑团数据，可以在「历史」里撤销', 'success');
        } finally {
            setSaving(false);
        }
    };
    const others = Object.keys(state.characters).filter(n => n !== PROTAGONIST);
    const theirs = state.relations.map((r, i) => ({ r, i }));
    const hiddenCount = theirs.length + state.bonds.length;
    const log = reveal ? state.log : state.log.filter(l => l.text.startsWith(`${PROTAGONIST}：`));
    return (
        <div className="tab-body tt">
            {presetId && <PresetNotice presetId={presetId} />}
            <div className="tab-toolbar">
                <span className="muted">第 {state.turn} 轮{state.turn === 0 ? ' · 来自卡片' : ''}</span>
                <span className="grow" />
                <Button variant="ghost" onClick={() => setReveal(!reveal)}>{reveal ? '藏起来' : '揭开'}</Button>
                <Button variant="ghost" onClick={() => setEditing(editing === null ? sheetToYaml(state) : null)}>{editing === null ? '编辑数值' : '取消编辑'}</Button>
            </div>
            {!reveal && <p className="muted small">按主角的视角：NPC 只显示大致水平，他们心里的态度默认藏着。点「揭开」查看全部数值。</p>}
            {editing !== null ? (
                <Field label="跑团数据（YAML）" hint="态度改过的线会成为长期态度；保存后从这一轮开始生效">
                    <AutoTextarea className="mono" data-unsaved={editing !== sheetToYaml(state) ? '' : undefined} value={editing} minRows={12} maxHeight={Math.round(window.innerHeight * 0.65)} spellCheck={false} onChange={e => setEditing(e.target.value)} />
                    <div className="row-end">
                        {fromCard && <Button variant="ghost" disabled={saving} onClick={() => void save({ ...stateFromSheet(fromCard), turn: state.turn, log: state.log }, '从卡片重新载入跑团数据').catch(reportError)}>从卡片重新载入</Button>}
                        <span className="grow" />
                        <Button variant="primary" disabled={saving} onClick={() => {
                            try {
                                const next = applyYamlEdit(state, editing);
                                void save(next, '手动修改跑团数据').catch(reportError);
                            } catch (error) {
                                reportError(error);
                            }
                        }}>{saving ? '保存中…' : '保存'}</Button>
                    </div>
                </Field>
            ) : (
                <>
                    {state.characters[PROTAGONIST] && <CharacterCard name={PROTAGONIST} state={state} exact userName={userName} />}
                    {others.length > 0 && <div className="field"><span className="field-label">其他角色</span>{others.map(n => <CharacterCard key={n} name={n} state={state} exact={reveal} userName={userName} />)}</div>}
                    {reveal && theirs.length > 0 && <div className="field"><span className="field-label">他们对你的态度</span>{theirs.map(({ i }) => <RelationCard key={i} state={state} index={i} />)}</div>}
                    {reveal && state.bonds.length > 0 && (
                        <div className="field">
                            <span className="field-label">角色之间</span>
                            {state.bonds.map((b, i) => (
                                <div key={i} className="tt-card">
                                    <div className="tt-card-head"><span className="tt-name">{b.between[0]} 与 {b.between[1]}</span><span className="tt-words">{b.text}</span></div>
                                    {b.reasons.length > 0 && <ul className="tt-reasons">{b.reasons.slice().reverse().map((x, j) => <li key={j}>{x.text}</li>)}</ul>}
                                </div>
                            ))}
                        </div>
                    )}
                    {!reveal && hiddenCount > 0 && <p className="muted small">他们对你的态度和彼此之间的关系藏着，点「揭开」查看。</p>}
                    {log.length > 0 && (
                        <div className="field">
                            <span className="field-label">变化记录</span>
                            <ul className="tt-log">{log.slice().reverse().slice(0, 40).map((l, i) => <li key={i}><span className="muted">第 {l.turn} 轮</span> {l.text}</li>)}</ul>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
