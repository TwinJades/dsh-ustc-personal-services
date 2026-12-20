import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { connect } from 'node:net';
import { z } from 'zod';

const SERVER_VERSION = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
).version;
const IPC_MAX_BYTES = 2 * 1024 * 1024;
const IPC_TIMEOUT_MS = 12_000;
const CATEGORIES = ['messages', 'todos', 'applications'];

export function requestHost(args = {}) {
  const pipe = process.env.USTC_PORTAL_MCP_PIPE;
  const token = process.env.USTC_PORTAL_MCP_IPC_TOKEN;
  if (!pipe || !token) return Promise.resolve({ ok: false, error: 'not-configured' });
  return new Promise((resolvePromise) => {
    const socket = connect(pipe);
    let buffer = '';
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolvePromise(value);
    };
    const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), IPC_TIMEOUT_MS);
    timer.unref?.();
    socket.setEncoding('utf8');
    socket.on('error', () => finish({ ok: false, error: 'unavailable' }));
    socket.on('connect', () => {
      socket.write(`${JSON.stringify({ v: 1, token, op: 'portal-query', args })}\n`);
    });
    socket.on('data', (chunk) => {
      buffer += chunk;
      if (Buffer.byteLength(buffer) > IPC_MAX_BYTES) return finish({ ok: false, error: 'too-large' });
      const index = buffer.indexOf('\n');
      if (index < 0) return;
      try {
        const response = JSON.parse(buffer.slice(0, index));
        if (response?.ok) return finish({ ok: true, value: response.result ?? null });
        const error = typeof response?.error === 'string' && /^[a-z-]{1,32}$/.test(response.error)
          ? response.error
          : 'failed';
        finish({ ok: false, error });
      } catch {
        finish({ ok: false, error: 'parse' });
      }
    });
    socket.on('end', () => finish({ ok: false, error: 'ended' }));
  });
}

function textResult(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

export function registerTools(server) {
  server.registerTool(
    'portal_query',
    {
      title: '个人门户只读查询（需本人单独授权）',
      description:
        '只读查询用户本人手动从中国科大智慧门户（我的消息/我的待办/我的申请）粘贴到本机「个人门户」卡片的文字内容。\n'
        + '默认关闭且默认未授权：未启用或用户未在卡片中单独开启「允许 AI 读取本次导入内容（仅本次会话）」时，只返回未授权提示，不返回任何条目、统计或内容；'
        + 'AI 不能自行开启开关或授权。授权后仅返回本次导入的只读条目，不写文件、不联网、不调用学校接口。需要办理请让用户前往官方智慧门户。',
      inputSchema: {
        category: z.enum(CATEGORIES).optional().describe('类别筛选：messages=消息，todos=待办，applications=申请'),
        keyword: z.string().max(80).optional().describe('关键词（匹配标题、说明、时间和状态）'),
        limit: z.number().int().min(1).max(50).optional().describe('返回条数（1–50，默认 20）'),
        offset: z.number().int().min(0).max(1000).optional().describe('分页起点（默认 0）')
      },
      annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true }
    },
    async ({ category, keyword, limit, offset }) => {
      const args = {};
      if (category !== undefined) args.category = category;
      if (keyword !== undefined) args.keyword = keyword;
      if (limit !== undefined) args.limit = Math.trunc(limit);
      if (offset !== undefined) args.offset = Math.trunc(offset);
      const reply = await requestHost(args);
      if (!reply.ok) {
        const detail = ['not-configured', 'unavailable', 'timeout', 'too-large', 'failed', 'ended', 'parse']
          .includes(reply.error) ? reply.error : 'unavailable';
        return textResult({
          authorized: false,
          reason: 'host_unavailable',
          detail,
          message: '个人门户插件宿主暂不可用，未返回任何个人数据。'
        });
      }
      const value = reply.value && typeof reply.value === 'object' ? reply.value : null;
      if (!value) {
        return textResult({
          authorized: false,
          reason: 'host_unavailable',
          message: '个人门户插件未返回有效结果，未返回任何个人数据。'
        });
      }
      return textResult(value);
    }
  );
}

export async function startServer() {
  const server = new McpServer({ name: 'ustc_personal_services', version: SERVER_VERSION });
  registerTools(server);
  await server.connect(new StdioServerTransport());
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  startServer().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
