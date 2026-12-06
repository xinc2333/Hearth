import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { assemble } from '../src/core/assemble.ts';
import { importCard } from '../src/core/compat/st-card.ts';
import { fromStWorldEntry } from '../src/core/compat/st-lorebook.ts';
import { defaultPreset } from '../src/core/compat/st-preset.ts';
import { applyOps } from '../src/core/ops.ts';
import { normalizeModelOutput } from '../src/core/output.ts';
import { runRegexScript } from '../src/core/regex.ts';
import { getPath, setPath, unsetPath } from '../src/core/state.ts';
import { DEFAULT_LORE_SETTINGS, type ChatMessage, type Lorebook } from '../src/core/types.ts';
import { asNumber } from '../src/core/util.ts';
import { resolveChecks } from '../src/plugins/tabletop/ruling.ts';
import { DEFAULT_RULES } from '../src/plugins/tabletop/rules.ts';
import { applySettlement, extractSettlement } from '../src/plugins/tabletop/settle.ts';
import { mergeSheet, parseSheetPatch, parseSheetYaml, stateFromSheet } from '../src/plugins/tabletop/sheet.ts';
import { applyMvuCommands, parseMvuCommands } from '../src/plugins/tavern-helper/mvu-commands.ts';
import { applyCardEdits, buildEditPrompt } from '../src/server/card-edit.ts';
import { runSandboxed } from '../src/server/sandbox.ts';
import { Store } from '../src/server/store.ts';
import { protectHtmlBlocks, scopeCss } from '../src/web/render.ts';

test('state, ops, and MVU reject prototype-pollution paths', () => {
    const obj: Record<string, unknown> = { ok: 1 };
    setPath(obj, '__proto__.polluted', true);
    setPath(obj, 'constructor.prototype.polluted', true);
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.equal(getPath(obj, 'toString'), undefined);
    assert.equal(unsetPath(obj, '__proto__.toString'), false);

    assert.throws(() => applyOps({ a: 1 }, [{ op: 'set', path: ['__proto__', 'x'], value: 1 }]));
    assert.throws(() => applyOps({ a: 1 }, [{ op: 'set', path: ['constructor', 'prototype', 'x'], value: 1 }]));

    const cmds = parseMvuCommands('<UpdateVariable>[{"op":"replace","path":"/__proto__/polluted","value":1},{"op":"move","from":"/__proto__/toString","path":"/a"},{"op":"add","path":"/safe","value":42}]</UpdateVariable>');
    const res = applyMvuCommands({}, cmds);
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.equal(res.stat_data.safe, 42);
    assert.equal(res.stat_data.a, undefined);
});

test('asNumber rejects null, booleans, and blank strings; regex clamps $N', () => {
    assert.equal(asNumber(null, 7), 7);
    assert.equal(asNumber(undefined, 7), 7);
    assert.equal(asNumber(true, 7), 7);
    assert.equal(asNumber(false, 7), 7);
    assert.equal(asNumber('   ', 7), 7);
    assert.equal(asNumber('42', 7), 42);

    const out = runRegexScript({
        id: 'r1',
        name: 'clamp',
        enabled: true,
        find: '/(foo)/g',
        replace: '$1-$2-$9',
        trim: [],
        placement: ['ai_output'],
        displayOnly: false,
        promptOnly: false,
        runOnEdit: false,
        substitute: 'none',
        minDepth: null,
        maxDepth: null,
    }, 'foo', { macros: s => s });
    assert.equal(out, 'foo--');
});

test('assemble preserves {{original}} when character overrides main prompt', () => {
    const preset = defaultPreset();
    const main = preset.prompts.find(p => p.id === 'main')!;
    main.content = 'ORIGINAL_MAIN';
    const character = importCard({
        name: 'Alice',
        system_prompt: 'BEFORE {{original}} AFTER',
        post_history_instructions: 'POST {{original}}',
    }, 'a.json').character;
    const jb = preset.prompts.find(p => p.id === 'jailbreak');
    if (jb) {
        jb.content = 'ORIGINAL_JB';
        const ord = preset.order.find(o => o.id === 'jailbreak');
        if (ord) ord.enabled = true;
    }
    const result = assemble({
        type: 'normal',
        chatId: 'c1',
        character,
        userName: 'Bob',
        persona: { description: '', position: 'in_prompt', depth: 2, role: 'system' },
        preset,
        lore: { sources: [], settings: DEFAULT_LORE_SETTINGS },
        messages: [],
        authorsNote: { content: '', interval: 1, position: 'in_chat', depth: 4, role: 'system', scan: false },
        variables: { chat: {}, global: {} },
        globalRegex: [],
        options: { preferCharacterPrompt: true, preferCharacterJailbreak: true, pinExamples: false, collapseNewlines: false },
        model: 'test',
        random: () => 0.5,
        now: new Date(2026, 0, 1),
    });
    const joined = result.messages.map(m => m.content).join('\n');
    assert.match(joined, /BEFORE ORIGINAL_MAIN AFTER/);
    if (jb) assert.match(joined, /POST ORIGINAL_JB/);
});

test('lore ignores whitespace keys and strips CRLF decorators', () => {
    const book: Lorebook = {
        id: 'b1',
        kind: 'lorebook',
        name: 'test',
        description: '',
        createdAt: 0,
        updatedAt: 0,
        entries: [
            fromStWorldEntry({ uid: 0, key: ['   ', ''], content: 'should not trigger', comment: 'blank' }, '0'),
            fromStWorldEntry({ uid: 1, key: ['lantern'], content: '@@depth 2\r\nGlowing lantern.', comment: 'crlf' }, '1'),
        ],
    };
    const msg: ChatMessage = {
        id: 'm1', role: 'user', name: 'Bob', activeSwipe: 0, hidden: false, createdAt: 0,
        swipes: [{ id: 's1', content: 'I hold a lantern.', createdAt: 0 }],
    };
    const res = assemble({
        type: 'normal',
        chatId: 'c1',
        character: importCard({ name: 'Alice' }, 'a.json').character,
        userName: 'Bob',
        persona: { description: '', position: 'in_prompt', depth: 2, role: 'system' },
        preset: defaultPreset(),
        lore: { sources: [{ book, scope: 'character' }], settings: DEFAULT_LORE_SETTINGS },
        messages: [msg],
        authorsNote: { content: '', interval: 1, position: 'in_chat', depth: 4, role: 'system', scan: false },
        variables: { chat: {}, global: {} },
        globalRegex: [],
        options: { preferCharacterPrompt: true, preferCharacterJailbreak: true, pinExamples: false, collapseNewlines: false },
        model: 'test',
        dryRun: true,
        random: () => 0.5,
        now: new Date(2026, 0, 1),
    });
    assert.deepEqual(res.lore.activated.map(a => a.title), ['crlf']);
    assert.equal(res.lore.activated[0].content, 'Glowing lantern.');
});

test('normalizeModelOutput decodes \\uXXXX without double-unescaping JSON reply text', () => {
    const raw = JSON.stringify({ content: '第一行\\n保留字面\n第二行\u4e16\u754c' });
    const out = normalizeModelOutput(raw);
    assert.equal(out, '第一行\\n保留字面\n第二行世界');
});

test('sandbox rejects unresolved pending promises without hanging', async () => {
    await assert.rejects(
        () => runSandboxed('new Promise(() => {})', () => undefined, 500),
        /未完成的异步等待/,
    );
});

test('tabletop: partial trait merge, stranger actor_value, spaced axis change, and think-masked settlement', () => {
    const base = parseSheetYaml(`
角色:
  主角:
    属性: { 力量: 100 }
  林晚:
    属性: { 力量: 90 }
    性格: { 敏感: 1.4, 记仇: 1.8, 多疑: 1.5 }
态度:
  - { 从: 林晚, 对: 主角, 亲近: 50, 熟悉: 40 }
`);
    const { sheet: patch, given } = parseSheetPatch(`
角色:
  林晚:
    性格: { 敏感: 1.1 }
`);
    const merged = mergeSheet(base, patch, given);
    assert.deepEqual(merged.characters['林晚'].traits, { 敏感: 1.1, 记仇: 1.8, 多疑: 1.5 });

    const state = stateFromSheet(base);
    const checks = resolveChecks({
        checks: [{
            actor: '陌生旅人',
            actor_value: 120,
            action: '撬锁',
            attribute: '敏捷',
            skill: '开锁',
            difficulty: '一般',
            reason: '临时路人',
            critical_outcome: '立刻打开',
            success_outcome: '顺利打开',
            failure_outcome: '打不开',
            fumble_outcome: '撬棍断了',
        }],
    }, state, '', DEFAULT_RULES, {}, () => 0.5);
    assert.equal(checks[0].value, 120, 'estimated stranger actor_value should not be halved by 未学');

    const { text, raw } = extractSettlement('<think>\n<结算>\n态度｜林晚→主角｜亲近+99｜测试\n</结算>\n</think>\n正文内容。\n<结算>\n态度｜林晚→主角｜亲近 + 10｜帮忙\n</结算>');
    assert.match(text, /正文内容/);
    assert.ok(raw);
    const results = applySettlement(state, raw, '');
    assert.ok(results.some(r => r.ok && r.who === '林晚'));
    assert.ok(state.relations[0].mood.affection > 0 || state.relations[0].base.affection > 50);
});

test('card-edit fills empty character fields and deletes multiple greetings without shifting', async t => {
    const dir = await mkdtemp(path.join(tmpdir(), 'hearth-reg-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const store = new Store(dir);
    store.load();
    const char = await store.create(importCard({
        name: '阿青',
        description: '茶馆掌柜。',
        personality: '',
        alternate_greetings: ['第一条', '第二条', '第三条'],
    }, 'aq.json').character);
    const prompt = buildEditPrompt({ store, character: char, books: [], messages: [], userName: '我', maxContext: 64000, maxTokens: 4000 });
    const reply = `<card_edit>
【改写】角色卡 › 性格
温和细心。
【删除】角色卡 › 备选开场白1
【删除】角色卡 › 备选开场白3
</card_edit>`;
    const edits = await applyCardEdits(store, char.id, reply, prompt, 'stop');
    assert.ok(edits);
    assert.equal(edits.results.filter(r => r.ok).length, 3);
    const after = store.require<typeof char>('character', char.id);
    assert.equal(after.fields.personality, '温和细心。');
    assert.deepEqual(after.fields.alternateGreetings, ['第二条']);
});

test('store blocks double revert with 409 and backs up corrupt settings.json', async t => {
    const dir = await mkdtemp(path.join(tmpdir(), 'hearth-store-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    await writeFile(path.join(dir, 'settings.json'), '{not valid json', 'utf8');
    const store = new Store(dir);
    store.load();
    const files = await readdir(dir);
    assert.ok(files.some(f => f.startsWith('settings.json.corrupt.')), 'corrupt settings.json should be backed up');

    const char = await store.create(importCard({ name: '旧名' }, 'c.json').character);
    const { change } = await store.apply({
        target: { kind: 'character', id: char.id },
        ops: [{ op: 'set', path: ['name'], value: '新名' }],
        author: 'user',
        reason: '改名',
    });
    await store.revert(change.id);
    assert.equal(store.require<typeof char>('character', char.id).name, '旧名');
    await assert.rejects(
        () => store.revert(change.id),
        (err: Error & { status?: number }) => err.status === 409,
    );
});

test('render: scopeCss drops stray closing braces and external @import; protectHtmlBlocks skips code fences', () => {
    const scoped = scopeCss('@import url("https://evil.example/a.css"); } .box { color: red; } } body { content: "}"; }');
    assert.doesNotMatch(scoped, /evil\.example/i);
    assert.match(scoped, /^@scope\s*\{/);
    const withoutStrings = scoped.replace(/"[^"]*"/g, '""');
    const open = (withoutStrings.match(/\{/g) ?? []).length;
    const close = (withoutStrings.match(/\}/g) ?? []).length;
    assert.equal(open, close);
    assert.match(scoped, /content:\s*"\}"/);

    const md = '```html\n<div>\n\nhello\n</div>\n```\n\n<div>\n\nreal block\n</div>';
    const protectedOut = protectHtmlBlocks(md);
    assert.match(protectedOut.text, /```html\n<div>\n\nhello\n<\/div>\n```/);
    assert.equal(protectedOut.blocks.length, 1);
});
