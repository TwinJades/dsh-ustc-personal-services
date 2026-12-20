import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url));
const SERVER_SCRIPT = join(PLUGIN_ROOT, 'mcp.mjs');
const IPC_MAX_REQUEST_BYTES = 16 * 1024;
const IPC_CONNECTION_TIMEOUT_MS = 5_000;
const IPC_HANDLER_TIMEOUT_MS = 10_000;

function tokenMatches(expected, received) {
  if (typeof received !== 'string' || Buffer.byteLength(received) !== Buffer.byteLength(expected)) return false;
  return timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'));
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error('IPC timeout');
      error.code = 'IPC_TIMEOUT';
      reject(error);
    }, ms);
    timer.unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Create a private local IPC pipe for the stdio MCP process. Only the
 * single read-only `portal-query` operation is reachable; enabling the
 * plugin, importing data and granting AI access are UI-only operations
 * and are intentionally absent from this surface.
 */
export async function createPortalPipe({ handlers } = {}) {
  const table = new Map(Object.entries(handlers ?? {}));
  if (table.size === 0) throw new TypeError('at least one handler is required');

  const token = randomBytes(32).toString('hex');
  let socketDir = null;
  let address;
  if (process.platform === 'win32') {
    address = `\\\\.\\pipe\\dsh-ustc-personal-services-${process.pid}-${randomUUID()}`;
  } else {
    socketDir = mkdtempSync(join(tmpdir(), 'dsh-ustc-personal-services-'));
    chmodSync(socketDir, 0o700);
    address = join(socketDir, 'portal.sock');
  }

  const sockets = new Set();
  let closed = false;
  const server = createServer({ allowHalfOpen: false }, (socket) => {
    sockets.add(socket);
    socket.setEncoding('utf8');
    let buffer = '';
    let handled = false;
    let processing = false;
    const drop = () => {
      sockets.delete(socket);
      socket.destroy();
    };
    let timer = setTimeout(drop, IPC_CONNECTION_TIMEOUT_MS);
    timer.unref?.();

    const reply = (payload) => {
      if (handled || socket.destroyed) return;
      handled = true;
      clearTimeout(timer);
      try {
        socket.end(`${JSON.stringify(payload)}\n`);
      } catch {
        drop();
      }
    };

    socket.on('error', drop);
    socket.on('close', () => {
      clearTimeout(timer);
      sockets.delete(socket);
    });
    socket.on('data', async (chunk) => {
      if (handled || processing) return;
      buffer += chunk;
      if (Buffer.byteLength(buffer) > IPC_MAX_REQUEST_BYTES) {
        return reply({ v: 1, ok: false, error: 'too-large' });
      }
      const newline = buffer.indexOf('\n');
      if (newline < 0) return;

      let request;
      try {
        request = JSON.parse(buffer.slice(0, newline));
      } catch {
        request = null;
      }
      if (!request || request.v !== 1 || typeof request.op !== 'string' || !table.has(request.op)) {
        return reply({ v: 1, ok: false, error: 'bad-request' });
      }
      if (!tokenMatches(token, request.token)) {
        return reply({ v: 1, ok: false, error: 'forbidden' });
      }
      const args = request.args ?? {};
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        return reply({ v: 1, ok: false, error: 'bad-request' });
      }
      processing = true;
      clearTimeout(timer);
      try {
        timer = setTimeout(() => {
          if (!handled) drop();
        }, 12_000);
        timer.unref?.();
        const outcome = await withTimeout(
          Promise.resolve().then(() => table.get(request.op)({ ...args })),
          IPC_HANDLER_TIMEOUT_MS
        );
        if (!closed) reply({ v: 1, ok: true, result: outcome ?? null });
      } catch (error) {
        if (!closed) {
          reply({
            v: 1,
            ok: false,
            error: error?.code === 'IPC_TIMEOUT' ? 'timeout' : 'failed'
          });
        }
      }
    });
  });

  await new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);
    server.once('listening', resolvePromise);
    server.listen(address);
  });

  return {
    address,
    token,
    async close() {
      if (closed) return;
      closed = true;
      for (const socket of sockets) {
        try {
          socket.destroy();
        } catch {
          /* ignore socket cleanup errors */
        }
      }
      sockets.clear();
      await new Promise((resolvePromise) => server.close(() => resolvePromise()));
      if (socketDir) {
        try {
          rmSync(socketDir, { recursive: true, force: true });
        } catch {
          /* ignore socket directory cleanup errors */
        }
      }
    }
  };
}

function nodeRuntime() {
  if (process.versions.electron) {
    const resources = process.resourcesPath;
    if (typeof resources === 'string' && resources) {
      const bundled = join(
        resources,
        'runtime',
        'primary-runtime',
        'dependencies',
        'node',
        'bin',
        process.platform === 'win32' ? 'node.exe' : 'node'
      );
      if (existsSync(bundled)) return { command: bundled, env: {} };
    }
    return { command: process.execPath, env: { ELECTRON_RUN_AS_NODE: '1' } };
  }
  return { command: process.execPath, env: {} };
}

export function buildMcpRegistration(pipe) {
  const runtime = nodeRuntime();
  return {
    transport: 'stdio',
    toolLoading: 'on-demand',
    command: runtime.command,
    args: [SERVER_SCRIPT],
    env: {
      ...runtime.env,
      USTC_PORTAL_MCP_PIPE: pipe.address,
      USTC_PORTAL_MCP_IPC_TOKEN: pipe.token
    },
    cwd: PLUGIN_ROOT
  };
}

export const inject = ['mcpManager', 'ustcPersonalServices'];

export async function apply(ctx) {
  const service = ctx?.ustcPersonalServices;
  if (!service || typeof service.queryForAi !== 'function') {
    throw new TypeError('ustcPersonalServices service is required');
  }
  const handlers = {
    'portal-query': async (args = {}) => service.queryForAi(args)
  };
  const pipe = await createPortalPipe({ handlers });
  ctx.effect(() => () => pipe.close());
  try {
    ctx.mcpManager.register('ustc_personal_services', buildMcpRegistration(pipe));
  } catch (error) {
    await pipe.close();
    throw error;
  }
}
