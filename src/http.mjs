/**
 * Local route handler for the personal portal card.
 * Exposes only the in-memory portal service to the local card; no network,
 * no credentials, no persistence.
 */
import { PortalInputError } from './portal.mjs';

export const MAX_REQUEST_BYTES = 512 * 1024;

async function readJsonBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new PortalInputError('请求为空');
  const parts = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) throw new PortalInputError('请求太大', 'too_large');
      parts.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(parts).toString('utf8'));
  } catch {
    throw new PortalInputError('无法解析 JSON 请求');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
    || typeof parsed.op !== 'string' || !parsed.op
    || (parsed.data != null && (typeof parsed.data !== 'object' || Array.isArray(parsed.data)))) {
    throw new PortalInputError('请求格式无效');
  }
  return parsed;
}

export function createPortalRouteHandler({ service }) {
  if (!service) throw new TypeError('portal service is required');
  const operations = new Map([
    ['status', () => service.status()],
    ['snapshot', () => service.snapshotView()],
    ['set-enabled', (data) => service.setEnabled(data?.enabled)],
    ['set-ai-access', (data) => service.setAiAccess(data?.enabled)],
    ['import-text', (data) => service.importText(data)],
    ['import-json', (data) => service.importJson(data)],
    ['clear', () => service.clear()]
  ]);

  return async function fetch(request) {
    const headers = { 'cache-control': 'no-store' };
    const type = request.headers.get('content-type') ?? '';
    if (type.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return Response.json({ error: '仅支持 JSON 请求' }, { status: 415, headers });
    }
    try {
      const body = await readJsonBody(request);
      const handler = operations.get(body.op);
      if (!handler) throw new PortalInputError('未知的个人门户操作');
      const value = await handler(body.data ?? {});
      return Response.json({ value }, { headers });
    } catch (error) {
      if (error instanceof PortalInputError) {
        const status = error.code === 'too_large' ? 413 : 400;
        return Response.json({ error: error.message }, { status, headers });
      }
      return Response.json({ error: '个人门户服务异常，请稍后重试' }, { status: 500, headers });
    }
  };
}
