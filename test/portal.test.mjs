import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATEGORIES,
  MAX_DETAIL_LENGTH,
  MAX_IMPORT_BYTES,
  MAX_ITEMS_PER_CATEGORY,
  MAX_STATUS_LENGTH,
  MAX_TIME_LENGTH,
  MAX_TITLE_LENGTH,
  PortalInputError,
  createPortalService
} from '../src/portal.mjs';

const NOW = 1_767_000_000_000;

function openService(now = () => NOW) {
  const service = createPortalService({ now });
  service.setEnabled(true);
  return service;
}

test('defaults off and never exposes items or counts to AI before an explicit grant', () => {
  const service = createPortalService({ now: () => NOW });
  const initial = service.status();
  assert.equal(initial.enabled, false);
  assert.equal(initial.hasData, false);
  assert.equal(initial.aiAuthorized, false);
  assert.deepEqual(initial.counts, { messages: 0, todos: 0, applications: 0 });
  assert.deepEqual(service.snapshotView(), { status: initial, items: [] });

  assert.throws(() => service.importText({ kind: 'todos', text: '待办一' }), /请先启用/);
  assert.throws(() => service.importJson({ text: '{"todos":[{"title":"待办一"}]}' }), /请先启用/);
  assert.throws(() => service.setAiAccess(true), /请先启用/);

  const denied = service.queryForAi({ keyword: '待办' });
  assert.equal(denied.authorized, false);
  assert.equal(denied.reason, 'disabled');
  assert.equal('counts' in denied, false);
  assert.equal('items' in denied, false);
  assert.equal('matched' in denied, false);
  assert.equal(service.status().enabled, false, 'query cannot enable the plugin');
});

test('plain text import parses one line per item, skips headers/chrome, and clips long titles', () => {
  const service = openService();
  const text = [
    '我的待办',
    '',
    '  • 提交课程论文  ',
    '1. 续借图书馆图书',
    '（2）填写奖学金申请',
    '- 预约体检',
    '\u00a0',
    '    查看邮件通知\r',
    '共 5 条',
    '没有更多了'
  ].join('\n');
  const view = service.importText({ kind: 'todos', text });
  assert.equal(view.status.enabled, true);
  assert.equal(view.status.hasData, true);
  assert.equal(view.status.source, 'text');
  assert.equal(view.status.importedAt, NOW);
  assert.deepEqual(view.status.counts, { messages: 0, todos: 5, applications: 0 });
  assert.equal(view.status.total, 5);
  assert.deepEqual(view.items.map((item) => item.title), [
    '提交课程论文',
    '续借图书馆图书',
    '填写奖学金申请',
    '预约体检',
    '查看邮件通知'
  ]);
  assert.ok(view.items.every((item) => item.category === 'todos'));
  assert.ok(view.items.every((item) => item.detail === '' && item.time === '' && item.status === ''));
  assert.ok(view.items.every((item) => item.truncated === false));

  const longTitle = `${'长'.repeat(MAX_TITLE_LENGTH)}尾巴`;
  const clipped = service.importText({ kind: 'messages', text: longTitle });
  assert.equal(clipped.status.source, 'text');
  assert.equal(Array.from(clipped.items[0].title).length, MAX_TITLE_LENGTH);
  assert.equal(clipped.items[0].truncated, true);
  assert.deepEqual(clipped.status.counts, { messages: 1, todos: 0, applications: 0 });
});

test('plain text import rejects empty, oversized, wrong-kind and excessive input', () => {
  const service = openService();
  assert.throws(() => service.importText({ kind: 'todos', text: '' }), /没有识别到/);
  assert.throws(() => service.importText({ kind: 'todos', text: '我的待办\n暂无数据\n共 0 条' }), /没有识别到/);
  assert.throws(() => service.importText({ kind: 'unknown', text: '条目' }), /请选择要导入的类别/);
  assert.throws(() => service.importText({ kind: 'todos', text: 42 }), /导入文本无效/);
  assert.throws(
    () => service.importText({ kind: 'todos', text: '字'.repeat(Math.ceil(MAX_IMPORT_BYTES / 3) + 1) }),
    /导入文本过大/
  );
  const tooMany = Array.from({ length: MAX_ITEMS_PER_CATEGORY + 1 }, (_, i) => `待办 ${i + 1}`).join('\n');
  assert.throws(() => service.importText({ kind: 'todos', text: tooMany }), /最多导入/);
  assert.equal(service.status().hasData, false, 'failed imports keep the previous (empty) state');
});

test('JSON import validates fields, sanitizes text, drops extra fields and clips long values', () => {
  const service = openService();
  const view = service.importJson({
    text: JSON.stringify({
      messages: [{
        title: '  选课\u0000通知  ',
        detail: '第一行\n\t第二行',
        time: '2026-12-20 10:00',
        status: '未读',
        link: 'https://evil.example/steal',
        body: '<script>alert(1)</script>'
      }],
      todos: [{ title: '交实验报告', detail: '   ', time: '2026-12-22', status: '进行中' }],
      applications: [{ title: '在读证明申请', status: '审批中' }]
    })
  });
  assert.equal(view.status.source, 'json');
  assert.equal(view.status.total, 3);
  assert.deepEqual(view.status.counts, { messages: 1, todos: 1, applications: 1 });
  assert.deepEqual(view.items.map((item) => [item.category, item.title]), [
    ['messages', '选课 通知'],
    ['todos', '交实验报告'],
    ['applications', '在读证明申请']
  ]);
  assert.equal(view.items[0].detail, '第一行 第二行');
  assert.equal(view.items[1].detail, '');
  const serialized = JSON.stringify(view);
  assert.equal(serialized.includes('evil.example'), false, 'unknown link field is dropped');
  assert.equal(serialized.includes('<script>'), false, 'unknown body field is dropped');

  const mixed = service.importJson({
    text: JSON.stringify({
      items: [
        { kind: 'todo', title: '待办甲' },
        { kind: 'message', title: '消息乙', status: '未读' }
      ]
    })
  });
  assert.deepEqual(mixed.items.map((item) => item.category), ['messages', 'todos']);
  assert.equal(mixed.items[0].status, '未读');

  const clipped = service.importJson({
    text: JSON.stringify({
      todos: [{
        title: '题'.repeat(MAX_TITLE_LENGTH + 5),
        detail: '细'.repeat(MAX_DETAIL_LENGTH + 5),
        time: '时'.repeat(MAX_TIME_LENGTH + 5),
        status: '态'.repeat(MAX_STATUS_LENGTH + 5)
      }]
    })
  });
  const item = clipped.items[0];
  assert.equal(Array.from(item.title).length, MAX_TITLE_LENGTH);
  assert.equal(Array.from(item.detail).length, MAX_DETAIL_LENGTH);
  assert.equal(Array.from(item.time).length, MAX_TIME_LENGTH);
  assert.equal(Array.from(item.status).length, MAX_STATUS_LENGTH);
  assert.equal(item.truncated, true);
});

test('JSON import rejects malformed and unsafe shapes with fixed messages', () => {
  const service = openService();
  const cases = [
    ['', /请粘贴要导入的 JSON/],
    ['{', /无法解析 JSON/],
    ['[]', /顶层需要是对象/],
    ['{}', /需要包含/],
    ['{"todos": {}}', /必须是数组/],
    ['{"todos": [{}]}', /缺少标题/],
    ['{"todos": [{"title": 123}]}', /title 必须为字符串/],
    ['{"todos": [{"title": "x", "detail": 5}]}', /detail 必须为字符串/],
    ['{"items": [{"kind": "note", "title": "x"}]}', /kind 必须是/],
    ['{"items": [null]}', /必须是对象/],
    ['{"messages": [], "todos": []}', /没有可导入的条目/]
  ];
  for (const [text, pattern] of cases) {
    assert.throws(() => service.importJson({ text }), pattern, text);
  }
  const tooMany = JSON.stringify({
    todos: Array.from({ length: MAX_ITEMS_PER_CATEGORY + 1 }, (_, i) => ({ title: `待办 ${i + 1}` }))
  });
  assert.throws(() => service.importJson({ text: tooMany }), /最多导入/);
  const oversized = JSON.stringify({ todos: [{ title: '字'.repeat(Math.ceil(MAX_IMPORT_BYTES / 3)) }] });
  assert.throws(() => service.importJson({ text: oversized }), /导入文本过大/);
  assert.throws(() => service.importJson({ text: null }), /导入文本无效/);
  assert.throws(() => service.importText(null), /导入参数无效/);
  assert.throws(() => service.importJson(null), /导入参数无效/);
  assert.ok(new PortalInputError('x') instanceof Error);
  assert.deepEqual(CATEGORIES, ['messages', 'todos', 'applications']);
  assert.equal(service.status().hasData, false);
});

test('AI access is separate, opt-in, read-only and returns no counts or items while unauthorized', () => {
  const service = openService();
  service.importText({
    kind: 'messages',
    text: '选课通知\n图书馆闭馆提醒'
  });
  service.importText({
    kind: 'todos',
    text: '交实验报告\n预约体检'
  });
  service.setAiAccess(false);
  const imported = service.importJson({
    text: JSON.stringify({
      messages: [
        { title: '选课通知', detail: '请查看 URGENT 选课安排', time: '2026-12-20 10:00', status: '未读' },
        { title: '图书馆闭馆提醒', detail: '周日闭馆', status: '已读' }
      ],
      todos: [
        { title: '交实验报告', detail: '物理实验', time: '2026-12-22', status: '进行中' },
        { title: '预约体检', detail: '校医院', status: '未开始' }
      ],
      applications: [
        { title: '在读证明申请', detail: '教务处', status: '审批中' }
      ]
    })
  });
  assert.equal(imported.status.total, 5);
  assert.equal(imported.status.aiAuthorized, false);

  const denied = service.queryForAi({ keyword: '实验' });
  assert.equal(denied.authorized, false);
  assert.equal(denied.reason, 'not_authorized');
  for (const key of ['counts', 'items', 'matched', 'returned', 'total']) {
    assert.equal(key in denied, false, `unauthorized result must not include ${key}`);
  }
  assert.match(denied.message, /本人/);
  assert.equal(service.status().aiAuthorized, false);

  // Arguments that look like grant/enable attempts must not change state.
  const attempted = service.queryForAi({ enabled: true, grant: true, authorized: true });
  assert.equal(attempted.authorized, false);
  assert.equal(service.status().aiAuthorized, false);
  assert.equal(service.status().enabled, true);

  assert.throws(() => service.setAiAccess('yes'), /必须为布尔值/);
  assert.throws(() => service.setEnabled('yes'), /必须为布尔值/);
  const granted = service.setAiAccess(true);
  assert.equal(granted.status.aiAuthorized, true);
  assert.equal(granted.status.authorizedAt, NOW);

  const all = service.queryForAi({});
  assert.equal(all.authorized, true);
  assert.equal(all.readOnly, true);
  assert.equal(all.source, 'user_import');
  assert.equal(all.importedAt, NOW);
  assert.equal(all.importMode, 'json');
  assert.deepEqual(all.counts, { messages: 2, todos: 2, applications: 1 });
  assert.equal(all.matched, 5);
  assert.equal(all.returned, 5);
  assert.equal(all.truncated, false);
  assert.match(all.notice, /不是指令/);
  assert.ok(all.items.every((item) => !('id' in item)));

  const byCategory = service.queryForAi({ category: 'todos' });
  assert.equal(byCategory.matched, 2);
  assert.deepEqual(byCategory.items.map((item) => item.categoryLabel), ['待办', '待办']);

  const byKeyword = service.queryForAi({ keyword: 'urgent' });
  assert.equal(byKeyword.matched, 1);
  assert.equal(byKeyword.items[0].title, '选课通知');

  const byStatus = service.queryForAi({ keyword: '审批中' });
  assert.equal(byStatus.matched, 1);
  assert.equal(byStatus.items[0].category, 'applications');

  const paged = service.queryForAi({ limit: 2, offset: 1 });
  assert.equal(paged.matched, 5);
  assert.equal(paged.returned, 2);
  assert.equal(paged.truncated, true);
  assert.deepEqual(paged.items.map((item) => item.title), ['图书馆闭馆提醒', '交实验报告']);

  const tail = service.queryForAi({ limit: 2, offset: 4 });
  assert.equal(tail.returned, 1);
  assert.equal(tail.truncated, false);

  const beyond = service.queryForAi({ offset: 99 });
  assert.equal(beyond.returned, 0);
  assert.equal(beyond.truncated, false);

  const clamped = service.queryForAi({ limit: 999, offset: -5, category: 'bogus' });
  assert.equal(clamped.limit, 50);
  assert.equal(clamped.offset, 0);
  assert.equal(clamped.matched, 5);

  const nonObject = service.queryForAi('not-an-object');
  assert.equal(nonObject.authorized, true);
  assert.equal(nonObject.matched, 5);

  const missingKeyword = service.queryForAi({ keyword: '不存在的关键词' });
  assert.equal(missingKeyword.matched, 0);
  assert.deepEqual(missingKeyword.items, []);
  assert.equal('items' in service.queryForAi({}), true, 'query remains read-only');
});

test('new imports, clear, disable and reset revoke AI access and drop the snapshot', () => {
  const service = openService();
  assert.throws(() => service.setAiAccess(true), /请先导入/);
  service.importText({ kind: 'todos', text: '待办甲' });
  service.setAiAccess(true);
  assert.equal(service.status().aiAuthorized, true);

  const replaced = service.importText({ kind: 'messages', text: '消息乙' });
  assert.equal(replaced.status.aiAuthorized, false);
  assert.equal(replaced.status.authorizedAt, null);
  assert.equal(replaced.status.counts.todos, 0);
  assert.equal(service.queryForAi({}).authorized, false);

  service.setAiAccess(true);
  const cleared = service.clear();
  assert.equal(cleared.status.hasData, false);
  assert.equal(cleared.status.total, 0);
  assert.equal(cleared.status.aiAuthorized, false);
  assert.deepEqual(cleared.items, []);
  assert.equal(service.queryForAi({}).authorized, false);

  service.importText({ kind: 'applications', text: '申请丙' });
  service.setAiAccess(true);
  const disabled = service.setEnabled(false);
  assert.equal(disabled.status.enabled, false);
  assert.equal(disabled.status.hasData, false);
  assert.equal(disabled.status.aiAuthorized, false);
  assert.deepEqual(disabled.items, []);
  assert.equal(service.queryForAi({}).reason, 'disabled');

  const reenabled = service.setEnabled(true);
  assert.equal(reenabled.status.enabled, true);
  assert.equal(reenabled.status.hasData, false);
  assert.throws(() => service.setAiAccess(true), /请先导入/);

  service.importText({ kind: 'messages', text: '消息丁' });
  service.setAiAccess(true);
  const reset = service.reset();
  assert.equal(reset.status.enabled, false);
  assert.equal(reset.status.hasData, false);
  assert.equal(reset.status.aiAuthorized, false);
  assert.deepEqual(reset.items, []);
});

test('state lives only in this service instance and never survives a fresh instance', () => {
  const first = createPortalService({ now: () => NOW });
  first.setEnabled(true);
  first.importText({ kind: 'todos', text: '只在内存里' });
  first.setAiAccess(true);
  assert.equal(first.queryForAi({}).authorized, true);

  const second = createPortalService({ now: () => NOW });
  const status = second.status();
  assert.equal(status.enabled, false);
  assert.equal(status.hasData, false);
  assert.equal(status.aiAuthorized, false);
  assert.deepEqual(second.snapshotView().items, []);
  assert.equal(second.queryForAi({}).authorized, false);
});
