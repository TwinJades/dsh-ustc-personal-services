import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATEGORY_KEYS,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  JSON_FORMAT_HINT,
  PORTAL_URL,
  badgeForStatus,
  formatShanghaiTime,
  portalApi
} from '../src/client-api.mjs';

test('client helpers expose the three categories and official portal link', () => {
  assert.deepEqual(CATEGORY_KEYS, ['messages', 'todos', 'applications']);
  assert.deepEqual(CATEGORY_LABELS, { messages: '消息', todos: '待办', applications: '申请' });
  assert.deepEqual(CATEGORY_OPTIONS.map((option) => option.value), CATEGORY_KEYS);
  assert.equal(PORTAL_URL, 'https://i.ustc.edu.cn/');
  assert.match(JSON_FORMAT_HINT, /"messages"/);
  assert.match(JSON_FORMAT_HINT, /"todos"/);
  assert.match(JSON_FORMAT_HINT, /"applications"/);
  assert.doesNotThrow(() => JSON.parse(JSON_FORMAT_HINT));
  assert.equal(JSON.parse(JSON_FORMAT_HINT).messages[0].title.length > 0, true);
});

test('badgeForStatus reflects default off, enabled empty, data without grant and granted states', () => {
  assert.deepEqual(badgeForStatus(null), { tone: 'neutral', text: '读取中' });
  assert.deepEqual(badgeForStatus({ enabled: false, hasData: false }), { tone: 'neutral', text: '已关闭' });
  assert.deepEqual(badgeForStatus({ enabled: true, hasData: false }), { tone: 'primary', text: '已启用 · 未导入' });
  assert.deepEqual(
    badgeForStatus({ enabled: true, hasData: true, aiAuthorized: false }),
    { tone: 'neutral', text: '仅本机只读' }
  );
  assert.deepEqual(
    badgeForStatus({ enabled: true, hasData: true, aiAuthorized: true }),
    { tone: 'success', text: '已授权 AI 只读' }
  );
});

test('formatShanghaiTime renders a deterministic Beijing time and handles invalid input', () => {
  assert.equal(formatShanghaiTime(Date.UTC(2026, 11, 20, 16, 30)), '2026-12-21 00:30');
  assert.equal(formatShanghaiTime(0), '1970-01-01 08:00');
  assert.equal(formatShanghaiTime(undefined), '—');
  assert.equal(formatShanghaiTime(Number.NaN), '—');
});

test('portalApi posts JSON to the local route and surfaces fixed errors', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({
        value: { status: { enabled: false }, items: [] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const value = await portalApi('snapshot', { probe: 1 });
    assert.deepEqual(value, { status: { enabled: false }, items: [] });
    assert.equal(calls[0].url, '/api/ustc-personal-services');
    assert.equal(calls[0].init.method, 'POST');
    assert.equal(calls[0].init.headers['content-type'], 'application/json');
    assert.deepEqual(JSON.parse(calls[0].init.body), { op: 'snapshot', data: { probe: 1 } });

    globalThis.fetch = async () => new Response(JSON.stringify({ error: '请先启用本地导入' }), { status: 400 });
    await assert.rejects(portalApi('import-text', { kind: 'todos', text: 'x' }), /请先启用本地导入/);

    globalThis.fetch = async () => new Response('not json', { status: 502 });
    await assert.rejects(portalApi('status'), /未返回有效结果/);

    globalThis.fetch = async () => new Response(JSON.stringify({ value: { status: {}, items: [] } }), { status: 200 });
    const signal = new AbortController().signal;
    const next = await portalApi('snapshot', {}, signal);
    assert.ok(next.status);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
