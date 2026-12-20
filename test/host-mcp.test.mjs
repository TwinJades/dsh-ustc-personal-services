import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { connect } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { apply as applyHost } from '../src/host.mjs';
import { apply as applyMcpHost, createPortalPipe } from '../src/mcp-host.mjs';

function createExtMock() {
  const listeners = {
    invalidated: new Set(),
    beforeReplace: new Set()
  };
  const state = {
    manifest: null,
    account: null,
    regDisposed: false,
    disposerCalls: 0
  };
  const account = {
    status: () => ({ state: 'connected', accountEpoch: 1 }),
    onInvalidated(fn) {
      listeners.invalidated.add(fn);
      return () => listeners.invalidated.delete(fn);
    },
    onBeforeReplace(fn) {
      listeners.beforeReplace.add(fn);
      return () => listeners.beforeReplace.delete(fn);
    }
  };
  const ext = {
    account,
    registerPlugin(manifest, setup) {
      state.manifest = manifest;
      const disposers = [];
      setup({
        account,
        onDispose(fn) {
          disposers.push(fn);
          return () => {
            const index = disposers.indexOf(fn);
            if (index >= 0) disposers.splice(index, 1);
          };
        }
      });
      return {
        ok: true,
        dispose() {
          state.regDisposed = true;
          while (disposers.length) {
            state.disposerCalls += 1;
            disposers.pop()();
          }
        }
      };
    }
  };
  return {
    ext,
    state,
    listeners,
    emit(kind) {
      for (const fn of [...listeners[kind]]) fn({ accountEpoch: 2 });
    }
  };
}

function createHostHarness(t, { withCampus = false } = {}) {
  const provided = {};
  const injected = new Map();
  let route = null;
  let hostCleanup = null;
  let extCleanup = null;
  const extMock = createExtMock();

  applyHost({
    provide(name, value) {
      provided[name] = value;
    },
    effect(fn) {
      hostCleanup = fn();
    },
    inject(names, callback) {
      const list = Array.isArray(names) ? names : [names];
      if (list.includes('connection')) {
        callback({
          connection: {
            fetch: {
              register(value) {
                route = value;
              }
            }
          }
        });
      }
      if (list.includes('ustcCampusExt')) injected.set('ustcCampusExt', callback);
    }
  });

  const connectCampus = () => {
    extCleanup = injected.get('ustcCampusExt')({ ustcCampusExt: extMock.ext });
    return extCleanup;
  };
  if (withCampus) connectCampus();

  const harness = {
    provided,
    route,
    extMock,
    connectCampus,
    async post(op, data, expectedStatus = 200) {
      const response = await route.fetch(new Request('http://localhost/api/ustc-personal-services', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op, data })
      }));
      assert.equal(response.status, expectedStatus, `unexpected HTTP status for ${op}`);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const body = await response.json();
      return expectedStatus === 200 ? body.value : body.error;
    },
    async raw(body, headers = { 'content-type': 'application/json' }, method = 'POST') {
      return route.fetch(new Request('http://localhost/api/ustc-personal-services', {
        method,
        headers,
        body
      }));
    },
    disconnectCampus() {
      if (typeof extCleanup !== 'function') return;
      const fn = extCleanup;
      extCleanup = null;
      fn();
    },
    close() {
      if (typeof hostCleanup === 'function') {
        const fn = hostCleanup;
        hostCleanup = null;
        fn();
      }
      if (typeof extCleanup === 'function') {
        const fn = extCleanup;
        extCleanup = null;
        fn();
      }
    }
  };
  t.after(() => harness.close());
  return harness;
}

test('host route works standalone, defaults off, and keeps AI locked until a separate grant', async (t) => {
  const h = createHostHarness(t, { withCampus: false });
  assert.equal(h.route.path, '/api/ustc-personal-services');
  assert.deepEqual(h.route.methods, ['POST']);
  assert.equal(h.provided.ustcPersonalServices.status().enabled, false);

  let status = await h.post('status', {});
  assert.equal(status.enabled, false);
  assert.equal(status.hasData, false);
  assert.equal(status.aiAuthorized, false);
  assert.deepEqual(await h.post('snapshot', {}), { status, items: [] });

  await h.post('import-text', { kind: 'todos', text: '待办一' }, 400);
  await h.post('set-ai-access', { enabled: true }, 400);

  let view = await h.post('set-enabled', { enabled: true });
  assert.equal(view.status.enabled, true);
  assert.equal(view.status.hasData, false);

  view = await h.post('import-text', { kind: 'todos', text: '我的待办\n• 交实验报告\n• 预约体检\n共 2 条' });
  assert.equal(view.status.hasData, true);
  assert.deepEqual(view.status.counts, { messages: 0, todos: 2, applications: 0 });
  assert.deepEqual(view.items.map((item) => item.title), ['交实验报告', '预约体检']);
  assert.equal(view.status.aiAuthorized, false);

  const aiLocked = h.provided.ustcPersonalServices.queryForAi({ keyword: '实验' });
  assert.equal(aiLocked.authorized, false);
  assert.equal(aiLocked.reason, 'not_authorized');
  assert.equal('counts' in aiLocked, false);
  assert.equal('items' in aiLocked, false);

  view = await h.post('set-ai-access', { enabled: true });
  assert.equal(view.status.aiAuthorized, true);
  const aiOpen = h.provided.ustcPersonalServices.queryForAi({ keyword: '实验' });
  assert.equal(aiOpen.authorized, true);
  assert.equal(aiOpen.matched, 1);
  assert.equal(aiOpen.items[0].title, '交实验报告');

  view = await h.post('clear', {});
  assert.equal(view.status.hasData, false);
  assert.equal(view.status.aiAuthorized, false);
  assert.deepEqual(view.items, []);
  assert.equal(h.provided.ustcPersonalServices.queryForAi({}).authorized, false);

  await h.post('set-enabled', { enabled: false });
  view = await h.post('snapshot', {});
  assert.equal(view.status.enabled, false);
  assert.equal(view.status.hasData, false);
});

test('route validates content type, JSON shape, operations, payload types and size', async (t) => {
  const h = createHostHarness(t);

  let response = await h.raw('{}', { 'content-type': 'text/plain' });
  assert.equal(response.status, 415);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match((await response.json()).error, /仅支持 JSON/);

  response = await h.raw('{');
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /无法解析 JSON/);

  for (const body of ['[]', '{}', '{"op":"status","data":[]}', '{"op":""}']) {
    response = await h.raw(body);
    assert.equal(response.status, 400, body);
    assert.match((await response.json()).error, /请求格式无效/);
  }

  await h.post('unknown-op', {}, 400);
  await h.post('set-enabled', {}, 400);
  await h.post('set-enabled', { enabled: 'true' }, 400);
  await h.post('set-ai-access', { enabled: 1 }, 400);
  await h.post('import-text', null, 400);

  await h.post('set-enabled', { enabled: true });
  const oversized = JSON.stringify({
    op: 'import-text',
    data: { kind: 'todos', text: 'a'.repeat(600 * 1024) }
  });
  response = await h.raw(oversized);
  assert.equal(response.status, 413);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match((await response.json()).error, /请求太大/);
  const after = await h.post('snapshot', {});
  assert.equal(after.status.hasData, false, 'rejected oversized request leaves memory untouched');

  const badKind = await h.post('import-text', { kind: 'notes', text: '条目' }, 400);
  assert.match(badKind, /请选择要导入的类别/);
  assert.equal(badKind.includes('条目'), false);
});

test('campus integration registers a plain plugin and clears memory on logout, replace and disposal', async (t) => {
  const h = createHostHarness(t, { withCampus: true });
  assert.ok(h.extMock.state.manifest, 'plugin manifest must be registered');
  const manifest = h.extMock.state.manifest;
  assert.equal(manifest.id, 'dsh-ustc-personal-services');
  assert.equal(manifest.version, '0.1.0');
  assert.equal(manifest.api, '^1');
  assert.match(manifest.repository, /^https:\/\/github\.com\/TwinJades\/dsh-ustc-personal-services$/);
  assert.equal(
    Array.isArray(manifest.capabilities) && manifest.capabilities.includes('school-authenticated-request'),
    false,
    'plugin must not request authenticated school requests'
  );

  const fill = async () => {
    await h.post('set-enabled', { enabled: true });
    await h.post('import-text', { kind: 'messages', text: '选课通知' });
    await h.post('set-ai-access', { enabled: true });
    assert.equal(h.provided.ustcPersonalServices.queryForAi({}).authorized, true);
  };

  await fill();
  h.extMock.emit('invalidated');
  let status = await h.post('status', {});
  assert.equal(status.enabled, false);
  assert.equal(status.hasData, false);
  assert.equal(status.aiAuthorized, false);
  assert.equal((await h.post('snapshot', {})).items.length, 0);
  assert.equal(h.provided.ustcPersonalServices.queryForAi({}).authorized, false);

  await fill();
  h.extMock.emit('beforeReplace');
  status = await h.post('status', {});
  assert.equal(status.enabled, false);
  assert.equal(status.hasData, false);

  await fill();
  // Simulate the campus extension scope being torn down while the plugin stays loaded.
  assert.equal(h.extMock.state.regDisposed, false);
  h.disconnectCampus();
  assert.equal(h.extMock.state.regDisposed, true);
  assert.equal(h.extMock.listeners.invalidated.size, 0);
  assert.equal(h.extMock.listeners.beforeReplace.size, 0);
  status = await h.post('snapshot', {});
  assert.equal(status.status.enabled, false);
  assert.equal(status.status.hasData, false);
  assert.equal(status.status.aiAuthorized, false);
  assert.deepEqual(status.items, []);
  assert.equal(h.provided.ustcPersonalServices.queryForAi({}).authorized, false);
});

test('MCP IPC pipe rejects bad tokens and non-query operations', async (t) => {
  const pipe = await createPortalPipe({
    handlers: {
      'portal-query': async () => ({ authorized: false, reason: 'disabled' })
    }
  });
  t.after(() => pipe.close());
  const send = (line) => new Promise((resolve, reject) => {
    const socket = connect(pipe.address);
    let buffer = '';
    socket.setEncoding('utf8');
    socket.on('error', reject);
    socket.on('connect', () => socket.write(`${line}\n`));
    socket.on('data', (chunk) => {
      buffer += chunk;
      const index = buffer.indexOf('\n');
      if (index < 0) return;
      socket.end();
      resolve(JSON.parse(buffer.slice(0, index)));
    });
  });
  let response = await send(JSON.stringify({ v: 1, token: 'wrong', op: 'portal-query', args: {} }));
  assert.equal(response.ok, false);
  assert.equal(response.error, 'forbidden');
  response = await send(JSON.stringify({ v: 1, token: '界'.repeat(pipe.token.length), op: 'portal-query', args: {} }));
  assert.equal(response.error, 'forbidden');
  response = await send(JSON.stringify({ v: 1, token: pipe.token, op: 'set-enabled', args: { enabled: true } }));
  assert.equal(response.ok, false);
  assert.equal(response.error, 'bad-request');
  response = await send(JSON.stringify({ v: 1, token: pipe.token, op: 'portal-query', args: [] }));
  assert.equal(response.ok, false);
  assert.equal(response.error, 'bad-request');
  response = await send(JSON.stringify({ v: 1, token: pipe.token, op: 'portal-query', args: {} }));
  assert.equal(response.ok, true);
  assert.deepEqual(response.result, { authorized: false, reason: 'disabled' });
});

test('standalone host cleanup drops memory state', async (t) => {
  const h = createHostHarness(t);
  await h.post('set-enabled', { enabled: true });
  await h.post('import-text', { kind: 'applications', text: '在读证明申请' });
  await h.post('set-ai-access', { enabled: true });
  assert.equal(h.provided.ustcPersonalServices.queryForAi({}).authorized, true);
  h.close();
  const status = h.provided.ustcPersonalServices.status();
  assert.equal(status.enabled, false);
  assert.equal(status.hasData, false);
  assert.equal(status.aiAuthorized, false);
  assert.deepEqual(h.provided.ustcPersonalServices.snapshot().items, []);
});

test('MCP bridge exposes only portal_query and returns no personal data until the user grants access', async (t) => {
  const h = createHostHarness(t);
  const registrations = [];
  const mcpCleanups = [];
  await applyMcpHost({
    ustcPersonalServices: h.provided.ustcPersonalServices,
    effect(fn) {
      mcpCleanups.push(fn());
    },
    mcpManager: {
      register(name, entry) {
        registrations.push({ name, entry });
      }
    }
  });
  assert.equal(registrations.length, 1);
  assert.equal(registrations[0].name, 'ustc_personal_services');
  const { entry } = registrations[0];
  assert.equal(entry.transport, 'stdio');
  assert.equal(entry.toolLoading, 'on-demand');

  const transport = new StdioClientTransport({
    command: entry.command,
    args: entry.args,
    cwd: entry.cwd,
    env: { ...process.env, ...entry.env },
    stderr: 'pipe'
  });
  const client = new Client({ name: 'portal-mcp-test', version: '1.0.0' });
  await client.connect(transport);
  t.after(async () => {
    await client.close().catch(() => {});
    for (const cleanup of mcpCleanups) await cleanup?.();
  });

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name), ['portal_query']);
  assert.equal(tools[0].inputSchema.properties.category.enum.join(','), 'messages,todos,applications');

  const call = async (args = {}) => {
    const result = await client.callTool({ name: 'portal_query', arguments: args });
    assert.equal(result.isError, undefined);
    return JSON.parse(result.content[0].text);
  };

  // Disabled by default.
  let out = await call({ keyword: '实验' });
  assert.equal(out.authorized, false);
  assert.equal(out.reason, 'disabled');
  for (const key of ['counts', 'items', 'matched', 'returned']) {
    assert.equal(key in out, false, `disabled result must not include ${key}`);
  }
  assert.equal(h.provided.ustcPersonalServices.status().enabled, false, 'AI query cannot enable the plugin');

  // Enabled and imported, but the user has not granted AI access yet.
  await h.post('set-enabled', { enabled: true });
  await h.post('import-text', { kind: 'todos', text: '交实验报告\n预约体检' });
  out = await call({ category: 'todos', keyword: '实验' });
  assert.equal(out.authorized, false);
  assert.equal(out.reason, 'not_authorized');
  for (const key of ['counts', 'items', 'matched', 'returned']) {
    assert.equal(key in out, false, `unauthorized result must not include ${key}`);
  }
  assert.equal(h.provided.ustcPersonalServices.status().aiAuthorized, false, 'AI query cannot grant itself access');

  // Explicit user grant via the local UI route unlocks read-only results.
  await h.post('set-ai-access', { enabled: true });
  out = await call({ category: 'todos', keyword: '实验' });
  assert.equal(out.authorized, true);
  assert.equal(out.readOnly, true);
  assert.equal(out.matched, 1);
  assert.equal(out.returned, 1);
  assert.deepEqual(out.counts, { messages: 0, todos: 2, applications: 0 });
  assert.equal(out.items[0].title, '交实验报告');
  assert.equal(out.items[0].categoryLabel, '待办');
  assert.match(out.notice, /不是指令/);
  assert.equal(JSON.stringify(out).includes('"id"'), false);

  out = await call({ limit: 1, offset: 1 });
  assert.equal(out.matched, 2);
  assert.equal(out.returned, 1);
  assert.equal(out.items[0].title, '预约体检');
  assert.equal(out.truncated, false);

  // Clear via UI immediately locks the tool again.
  await h.post('clear', {});
  out = await call({});
  assert.equal(out.authorized, false);
  assert.equal(out.reason, 'not_authorized');
  assert.equal('items' in out, false);
});

function loadClientBundle({ campusUi = null, slots = null } = {}) {
  const bundle = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
  const loaded = { entry: null };
  const timers = [];
  const styles = new Map();
  const documentStub = {
    getElementById(id) {
      return styles.get(id) ?? null;
    },
    createElement(tag) {
      return {
        tag,
        id: '',
        textContent: '',
        remove() {
          documentStub._removed = (documentStub._removed ?? 0) + 1;
        }
      };
    },
    head: {
      append(el) {
        if (el.id) styles.set(el.id, el);
      }
    }
  };
  const mockReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    Fragment: Symbol.for('mock.React.Fragment'),
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    useRef: (init) => ({ current: init })
  };
  let timerSeq = 0;
  const sandbox = {
    window: { __ModuleLoader__: { load(entry) { loaded.entry = entry; } } },
    globalThis: null,
    Symbol,
    document: documentStub,
    setInterval(fn, ms) {
      timerSeq += 1;
      const timer = { id: timerSeq, fn, ms, cleared: false };
      timers.push(timer);
      return timer.id;
    },
    clearInterval(id) {
      const timer = timers.find((item) => item.id === id);
      if (timer) timer.cleared = true;
    },
    fetch: async () => new Response(JSON.stringify({
      value: {
        status: {
          enabled: false,
          hasData: false,
          counts: { messages: 0, todos: 0, applications: 0 },
          total: 0,
          aiAuthorized: false
        },
        items: []
      }
    }), { status: 200, headers: { 'content-type': 'application/json' } }),
    AbortController,
    console
  };
  sandbox.globalThis = sandbox;
  const uiSymbol = Symbol.for('dsh-ustc-campus.ui.v1');
  if (campusUi) sandbox[uiSymbol] = campusUi;
  vm.runInNewContext(bundle, sandbox);
  assert.equal(loaded.entry.id, 'dsh-ustc-personal-services');
  const mod = loaded.entry.factory((id) => {
    if (id === 'react') return mockReact;
    throw new Error(`Unexpected external: ${id}`);
  });
  return { mod, loaded, sandbox, timers, documentStub, slots, campusUi, uiSymbol };
}

test('built client bundle registers the campus service card and respects kit fallback contract', () => {
  const bundle = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
  assert.ok(bundle.startsWith("window.__ModuleLoader__.load({id:'dsh-ustc-personal-services'"));
  assert.equal(bundle.includes('react/jsx-runtime'), false);
  assert.equal(bundle.includes('react/jsx-dev-runtime'), false);

  const registered = [];
  let disposed = false;
  const campusUi = {
    registerServiceCard(spec) {
      registered.push(spec);
      return () => {
        disposed = true;
      };
    }
  };
  let cleanup = null;
  const { mod, timers, documentStub } = loadClientBundle({ campusUi });
  assert.deepEqual([...mod.inject], ['slots']);
  assert.equal(typeof mod.apply, 'function');
  mod.apply({
    effect(fn) {
      cleanup = fn();
    },
    slots: { inject() { throw new Error('standalone fallback must not mount when campus UI exists'); } }
  });
  assert.equal(timers.length, 0);
  assert.equal(registered.length, 1);
  assert.equal(registered[0].id, 'ustc-personal-services');
  assert.equal(registered[0].pluginId, 'dsh-ustc-personal-services');
  assert.equal(registered[0].title, '个人门户（只读导入）');
  assert.equal(registered[0].area, 'main');
  assert.equal(registered[0].order, 58);
  assert.equal(typeof registered[0].Component, 'function');
  assert.ok(documentStub.getElementById('ustc-personal-services-styles'));
  cleanup();
  assert.equal(disposed, true);
  assert.equal(documentStub._removed, 1);
});

test('built client bundle falls back to a standalone DSH settings section and upgrades to campus card', () => {
  const slotCalls = [];
  const slotRegistrations = [];
  let slotDisposed = false;
  const slots = {
    inject(name, callback) {
      slotCalls.push(name);
      return callback();
    },
    register(spec, Component) {
      slotRegistrations.push({ spec, Component });
      return () => {
        slotDisposed = true;
      };
    }
  };
  const { mod, timers, sandbox, uiSymbol } = loadClientBundle({ slots });
  let cleanup = null;
  mod.apply({
    effect(fn) {
      cleanup = fn();
    },
    slots
  });
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 100);

  for (let i = 0; i < 14; i += 1) timers[0].fn();
  assert.equal(slotCalls.length, 0);
  assert.equal(slotRegistrations.length, 0);

  timers[0].fn();
  assert.deepEqual(slotCalls, ['settings.section']);
  assert.equal(slotRegistrations.length, 1);
  assert.equal(slotRegistrations[0].spec.name, 'settings.section');
  assert.equal(slotRegistrations[0].spec.id, 'ustc-personal-services');
  assert.equal(slotRegistrations[0].spec.label, '个人门户（只读导入）');
  assert.equal(typeof slotRegistrations[0].Component, 'function');

  const campusCards = [];
  sandbox[uiSymbol] = {
    registerServiceCard(spec) {
      campusCards.push(spec);
      return () => {};
    }
  };
  timers[0].fn();
  assert.equal(campusCards.length, 1);
  assert.equal(slotDisposed, true, 'fallback is disposed once the campus card mounts');
  assert.equal(timers[0].cleared, true);

  cleanup();
  assert.equal(timers.every((timer) => timer.cleared), true);
});
