// Minimal app state: one observable object, updated immutably, read with useAppState().

import { useMemo, useSyncExternalStore } from 'react';

import type { Op } from '../core/ops.ts';
import type { Chat, ChatMessage, ReadingSettings, ResourceKind } from '../core/types.ts';
import { api, generate, type Bootstrap, type ChatContext, type PromptSnapshot, type VersionInfo } from './api.ts';
import { askPage, broadcast } from './card-page.ts';

export type GenerationKind = 'normal' | 'swipe' | 'regenerate' | 'continue';
export type InspectorTab = 'prompt' | 'state' | 'tabletop' | 'character' | 'lore' | 'history' | 'card';
const INSPECTOR_TABS: InspectorTab[] = ['prompt', 'state', 'tabletop', 'character', 'lore', 'history', 'card'];

export interface Streaming {
    chatId: string;
    kind: GenerationKind;
    jobId?: string;
    messageId?: string;
    swipeId?: string;
    /** Existing text being continued. */
    prefix: string;
    /** The reply is complete and being post-processed (e.g. variable updates). */
    finalizing?: boolean;
    text: string;
    reasoning: string;
    /** Plugin progress while the reply is being prepared (e.g. 跑团's ruling), keyed by plugin id. */
    progress?: Record<string, unknown>;
}

export interface Toast {
    id: number;
    text: string;
    tone: 'info' | 'error' | 'success';
    action?: { label: string; run: () => void };
}

export interface ConfirmRequest {
    title: string;
    body?: string;
    confirm?: string;
    danger?: boolean;
    resolve: (ok: boolean) => void;
}

export interface AppState {
    boot: Bootstrap | null;
    activeChatId: string | null;
    chats: Record<string, Chat>;
    contexts: Record<string, ChatContext>;
    prompts: Record<string, PromptSnapshot>;
    streaming: Streaming | null;
    inspector: null | InspectorTab;
    /** The chat whose card page is open (CardFrames.tsx); the panel shows its 界面 tab. */
    cardPage: string | null;
    /** That page's script buttons, shown on the 界面 tab. */
    cardButtons: string[];
    sidebarOpen: boolean;
    paletteOpen: boolean;
    settingsOpen: boolean;
    settingsSection: string | null;
    confirm: ConfirmRequest | null;
    toasts: Toast[];
    /** From /api/version: Hearth's version and, in the desktop app, its update. */
    version: VersionInfo | null;
}

/** Interface preferences that belong to this window (layout, last panel), kept in localStorage. */
export function loadPref<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(`hearth.${key}`);
        return raw === null ? fallback : JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}

export function savePref(key: string, value: unknown) {
    try { localStorage.setItem(`hearth.${key}`, JSON.stringify(value)); } catch { /* ignore */ }
}

let state: AppState = {
    boot: null,
    activeChatId: null,
    cardPage: null,
    cardButtons: [],
    chats: {},
    contexts: {},
    prompts: {},
    streaming: null,
    inspector: null,
    sidebarOpen: loadPref('sidebar', window.innerWidth >= 820),
    paletteOpen: false,
    settingsOpen: false,
    settingsSection: null,
    confirm: null,
    toasts: [],
    version: null,
};

const listeners = new Set<() => void>();

export function getState() {
    return state;
}

export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
    state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
    listeners.forEach(l => l());
}

export function useAppState<T>(select: (s: AppState) => T): T {
    return useSyncExternalStore(cb => {
        listeners.add(cb);
        return () => listeners.delete(cb);
    }, () => select(state));
}

let toastSeq = 0;
export function toast(text: string, tone: Toast['tone'] = 'info', action?: Toast['action']) {
    const id = ++toastSeq;
    const dismiss = () => setState(s => ({ toasts: s.toasts.filter(t => t.id !== id) }));
    setState(s => ({ toasts: [...s.toasts, { id, text, tone, action: action && { label: action.label, run: () => { dismiss(); action.run(); } } }] }));
    setTimeout(dismiss, tone === 'error' || action ? 7000 : 3500);
}

/** Asks before something that cannot be undone from the history panel. */
export function confirmAction(request: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
    const prev = state.confirm;
    if (prev) prev.resolve(false);
    return new Promise(resolve => setState({
        confirm: { ...request, resolve: ok => { setState({ confirm: null }); resolve(ok); } },
    }));
}

export function toggleSidebar() {
    setState(s => ({ sidebarOpen: !s.sidebarOpen }));
    savePref('sidebar', getState().sidebarOpen);
}

/** Opens a panel; without a tab, toggles the one used last. */
export function toggleInspector(tab?: InspectorTab) {
    const current = getState().inspector;
    // The tab used last may be gone (the 预设 tab moved to Settings).
    const last = loadPref<InspectorTab>('inspector', 'prompt');
    const next = tab ? (current === tab ? null : tab) : current ? null : INSPECTOR_TABS.includes(last) ? last : 'prompt';
    if (next) savePref('inspector', next);
    setState({ inspector: next });
}

// ---------------------------------------------------------------------------------------------
// Reading preferences
// ---------------------------------------------------------------------------------------------

export const DEFAULT_READING: ReadingSettings = {
    font: 'sans',
    customFont: '',
    size: 17,
    lineHeight: 1.85,
    width: 740,
    indent: false,
    justify: false,
    quotes: true,
    follow: false,
};

export function useReading(): ReadingSettings {
    const saved = useAppState(s => s.boot?.settings.reading);
    return useMemo(() => ({ ...DEFAULT_READING, ...saved }), [saved]);
}

let pendingReading: ReadingSettings | null = null;
let readingTimer = 0;
export function setReading(patch: Partial<ReadingSettings>) {
    const boot = state.boot;
    if (!boot) return;
    const reading = { ...DEFAULT_READING, ...boot.settings.reading, ...patch };
    pendingReading = reading;
    setState({ boot: { ...boot, settings: { ...boot.settings, reading } } });
    // Sliders fire continuously; save once they settle.
    window.clearTimeout(readingTimer);
    readingTimer = window.setTimeout(() => {
        const target = pendingReading;
        pendingReading = null;
        if (target) void api.saveSettings({ reading: target }).catch(reportError);
    }, 400);
}

export function reportError(error: unknown) {
    toast((error as Error).message ?? String(error), 'error');
}

// ---------------------------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------------------------

export async function refresh() {
    const boot = await api.bootstrap();
    // Preserve in-flight debounced reading slider tweaks while saving.
    const next = pendingReading ? { ...boot, settings: { ...boot.settings, reading: pendingReading } } : boot;
    setState({ boot: next });
    return next;
}

const openSeq = new Map<string, number>();
let pollTimer = 0;
let pollingChatId: string | null = null;
const liveStreams = new Set<string>();

function hasPendingSettle(chat: Chat | undefined): boolean {
    const last = chat?.messages.findLast(m => m.role === 'assistant' && m.mode !== 'edit');
    const swipe = last?.swipes[last.activeSwipe];
    const settle = (swipe?.plugins?.tabletop as { settle?: { status?: string; at?: number } } | undefined)?.settle;
    return settle?.status === 'pending' && Date.now() - (settle.at ?? 0) < 4 * 60_000;
}

/** Lightly polls a chat when the server is still running a generation or follow-up after a reload / dropped SSE. */
function scheduleRecoveryPoll(chatId: string) {
    if (pollingChatId === chatId && pollTimer) return;
    window.clearTimeout(pollTimer);
    pollingChatId = chatId;
    const tick = async () => {
        pollTimer = 0;
        if (getState().activeChatId !== chatId || liveStreams.has(chatId)) {
            pollingChatId = null;
            return;
        }
        try {
            const [chat, context] = await Promise.all([api.get<Chat>('chat', chatId), api.context(chatId)]);
            if (liveStreams.has(chatId)) { pollingChatId = null; return; }
            setState(s => {
                const prev = s.chats[chatId];
                const newer = !prev || chat.updatedAt >= prev.updatedAt;
                return {
                    ...(newer ? { chats: { ...s.chats, [chatId]: chat } } : {}),
                    contexts: { ...s.contexts, [chatId]: context },
                };
            });
            if (context.busy || context.following || hasPendingSettle(chat)) {
                pollTimer = window.setTimeout(() => void tick(), 2500);
            } else {
                pollingChatId = null;
                void api.lastPrompt(chatId).then(p => { if (p) setState(s => ({ prompts: { ...s.prompts, [chatId]: p } })); }).catch(() => {});
                void refresh().catch(() => {});
            }
        } catch {
            pollingChatId = null;
        }
    };
    pollTimer = window.setTimeout(() => void tick(), 2000);
}

export async function openChat(chatId: string) {
    setState({ activeChatId: chatId });
    try { localStorage.setItem('hearth.chat', chatId); } catch { /* ignore */ }
    const seq = (openSeq.get(chatId) ?? 0) + 1;
    openSeq.set(chatId, seq);
    const [chat, context, prompt] = await Promise.all([api.get<Chat>('chat', chatId), api.context(chatId), api.lastPrompt(chatId)]);
    if (openSeq.get(chatId) !== seq) return;
    setState(s => {
        const prev = s.chats[chatId];
        const keepPrev = prev && liveStreams.has(chatId) && prev.updatedAt > chat.updatedAt;
        return {
            chats: keepPrev ? s.chats : { ...s.chats, [chatId]: chat },
            contexts: { ...s.contexts, [chatId]: context },
            prompts: prompt ? { ...s.prompts, [chatId]: prompt } : s.prompts,
        };
    });
    if (!liveStreams.has(chatId) && (context.busy || context.following || hasPendingSettle(chat))) {
        scheduleRecoveryPoll(chatId);
    }
}

export async function reloadContext(chatId: string) {
    const context = await api.context(chatId);
    setState(s => ({ contexts: { ...s.contexts, [chatId]: context } }));
}

export async function newChat(characterId: string) {
    const chat = await api.createChat(characterId);
    await refresh();
    await openChat(chat.id);
}

export async function branchChat(chatId: string, messageId: string, swipeId: string) {
    const chat = await api.branchChat(chatId, messageId, swipeId);
    await refresh();
    await openChat(chat.id);
    toast(`已从第 ${chat.branch?.index ?? ''} 条创建分支，原对话保持不变`, 'success', { label: '回到原对话', run: () => void openChat(chatId).catch(reportError) });
}

export async function setControl(chatId: string, id: string, value: unknown) {
    const { chat, controls } = await api.setControl(chatId, id, value);
    setState(s => ({
        chats: { ...s.chats, [chatId]: chat },
        contexts: s.contexts[chatId] ? { ...s.contexts, [chatId]: { ...s.contexts[chatId], controls } } : s.contexts,
    }));
}

export async function deleteChat(chatId: string) {
    if (getState().streaming?.chatId === chatId) {
        await stopGeneration().catch(() => {});
    }
    await api.remove('chat', chatId);
    setState(s => {
        const chats = { ...s.chats };
        const contexts = { ...s.contexts };
        const prompts = { ...s.prompts };
        delete chats[chatId];
        delete contexts[chatId];
        delete prompts[chatId];
        return {
            chats,
            contexts,
            prompts,
            ...(s.activeChatId === chatId ? { activeChatId: null, inspector: null } : {}),
        };
    });
    try {
        localStorage.removeItem(`hearth.draft.${chatId}`);
        if (localStorage.getItem('hearth.chat') === chatId) localStorage.removeItem('hearth.chat');
    } catch { /* ignore */ }
    await refresh();
}

/** Applies ops to a chat through the change channel and stores the result. */
export async function changeChat(chatId: string, ops: Op[], reason?: string) {
    const { resource } = await api.change<Chat>('chat', chatId, ops, reason);
    setState(s => ({ chats: { ...s.chats, [chatId]: resource } }));
    return resource;
}

export async function change<T>(kind: ResourceKind, id: string, ops: Op[], reason?: string) {
    const { resource } = await api.change<T>(kind, id, ops, reason);
    if (kind === 'chat') {
        setState(s => ({ chats: { ...s.chats, [id]: resource as Chat } }));
    }
    return resource;
}

let preJobCancel: (() => void) | null = null;

/** Starts a turn generation. Returns `true` once accepted by the server (`job` event received). */
export async function runGeneration(chatId: string, type: GenerationKind, text?: string): Promise<boolean> {
    if (getState().streaming) return false;
    setState({ streaming: { chatId, kind: type, prefix: '', text: '', reasoning: '' } });
    liveStreams.add(chatId);
    // Once the reply is final, late callbacks (a queued frame, the early chat fetch) must not
    // bring the "generating" state back.
    let finished = false;
    let frame = 0;
    let jobStarted = false;
    let gotTerminal = false;
    let earlyFetched = false;
    let localCancelled = false;
    let seenWarnings = 0;
    const fetchAbort = new AbortController();
    preJobCancel = () => {
        localCancelled = true;
        fetchAbort.abort();
    };
    let pending: Streaming = { chatId, kind: type, prefix: '', text: '', reasoning: '' };
    const flush = () => {
        frame = 0;
        if (!finished) setState({ streaming: { ...pending } });
    };
    const finish = (message?: ChatMessage) => {
        if (finished) return;
        finished = true;
        preJobCancel = null;
        if (frame) cancelAnimationFrame(frame);
        setState(s => {
            const chat = s.chats[chatId];
            if (!message || !chat) return { streaming: null };
            const exists = chat.messages.some(m => m.id === message.id);
            const messages = exists ? chat.messages.map(m => (m.id === message.id ? message : m)) : [...chat.messages, message];
            return { streaming: null, chats: { ...s.chats, [chatId]: { ...chat, messages, updatedAt: Math.max(chat.updatedAt, Date.now()) } } };
        });
        broadcast(chatId, 'generation_ended', (getState().chats[chatId]?.messages.length ?? 0) - 1);
    };
    try {
        // The card's page runs its scripts' handlers first (they may inject prompts or call the model).
        const story = (getState().chats[chatId]?.mode ?? 'story') !== 'edit';
        const prep = story
            ? await Promise.race([
                askPage(chatId, 'beforeGeneration', { type }) as Promise<{ injections?: unknown[]; answers?: string[] } | null>,
                new Promise<null>(resolve => fetchAbort.signal.addEventListener('abort', () => resolve(null), { once: true })),
            ])
            : null;
        if (localCancelled) return false;
        let jobId = '';
        await generate(chatId, { type, text, injections: prep?.injections, answers: prep?.answers }, event => {
            switch (event.type) {
                case 'ask':
                    // A plugin asks the card's page during the generation (e.g. for its prompt handler).
                    void askPage(chatId, event.kind, event.payload, 55_000)
                        .then(value => (jobId ? api.answer(jobId, event.id, value) : null))
                        .catch(() => {});
                    break;
                case 'job':
                    jobId = event.jobId;
                    jobStarted = true;
                    preJobCancel = null;
                    pending = { ...pending, jobId: event.jobId, messageId: event.messageId, swipeId: event.swipeId, prefix: event.prefix };
                    // Fetch the chat so the user message and placeholder appear immediately.
                    void api.get<Chat>('chat', chatId).then(chat => {
                        earlyFetched = true;
                        if (!finished) setState(s => ({ chats: { ...s.chats, [chatId]: chat } }));
                    }).catch(() => {});
                    flush();
                    break;
                case 'prompt': {
                    const { type: _t, ...snapshot } = event;
                    setState(s => ({ prompts: { ...s.prompts, [chatId]: { ...snapshot, at: Date.now() } } }));
                    const fresh = snapshot.warnings.slice(seenWarnings);
                    seenWarnings = snapshot.warnings.length;
                    for (const w of fresh) toast(w, 'info');
                    break;
                }
                case 'text':
                case 'reasoning':
                    if (event.type === 'text') pending.text += event.text;
                    else pending.reasoning += event.text;
                    if (!frame) frame = requestAnimationFrame(flush);
                    break;
                case 'finalizing':
                    pending = { ...pending, finalizing: true };
                    flush();
                    break;
                case 'progress':
                    pending = { ...pending, progress: { ...pending.progress, [event.plugin]: event.data } };
                    flush();
                    break;
                case 'done': {
                    gotTerminal = true;
                    finish(event.message);
                    if (!earlyFetched && type === 'normal' && text?.trim()) {
                        void api.get<Chat>('chat', chatId).then(c => {
                            if (getState().streaming?.chatId !== chatId) setState(s => ({ chats: { ...s.chats, [chatId]: c } }));
                        }).catch(() => {});
                    }
                    const index = getState().chats[chatId]?.messages.findIndex(m => m.id === event.message.id) ?? -1;
                    if (index >= 0) {
                        broadcast(chatId, 'message_received', index, type);
                        broadcast(chatId, 'character_message_rendered', index, type);
                    }
                    // The switches may change with the reply (a note delivered, 聊天 back to 剧场).
                    void reloadContext(chatId).catch(() => {});
                    break;
                }
                case 'update': {
                    const message = event.message;
                    setState(s => {
                        const chat = s.chats[chatId];
                        if (!chat) return {};
                        return { chats: { ...s.chats, [chatId]: { ...chat, messages: chat.messages.map(m => (m.id === message.id ? message : m)), updatedAt: Math.max(chat.updatedAt, Date.now()) } } };
                    });
                    break;
                }
                case 'error':
                    gotTerminal = true;
                    toast(event.error, 'error');
                    finish(event.message);
                    break;
            }
        }, fetchAbort.signal);
        if (!gotTerminal && !localCancelled) {
            toast('生成连接意外中断，正在同步最新状态', 'error');
        }
    } catch (error) {
        if (!localCancelled) reportError(error);
    } finally {
        liveStreams.delete(chatId);
        finish();
        const chat = await api.get<Chat>('chat', chatId).catch(() => null);
        // A newer reply may have started while background work kept this stream open.
        if (chat && getState().streaming?.chatId !== chatId) setState(s => ({ chats: { ...s.chats, [chatId]: chat } }));
        void refresh().catch(() => {});
        // Plugins may change their switches after a reply (a note delivered, a mode returned).
        void reloadContext(chatId).then(() => {
            const ctx = getState().contexts[chatId];
            if (getState().activeChatId === chatId && (ctx?.busy || ctx?.following || hasPendingSettle(getState().chats[chatId]))) {
                scheduleRecoveryPoll(chatId);
            }
        }).catch(() => {});
    }
    return jobStarted;
}

/** Runs a plugin's action for a chat (e.g. 跑团's「重新结算」) and stores the changed chat. */
export async function pluginAction(chatId: string, plugin: string, id: string, payload: Record<string, unknown>) {
    const { chat } = await api.action(chatId, plugin, id, payload);
    setState(s => ({ chats: { ...s.chats, [chatId]: chat } }));
    return chat;
}

export async function stopGeneration(remoteJobId?: string) {
    const jobId = remoteJobId ?? getState().streaming?.jobId;
    if (jobId) {
        await api.abort(jobId);
        return;
    }
    if (preJobCancel) {
        preJobCancel();
        preJobCancel = null;
    }
}
