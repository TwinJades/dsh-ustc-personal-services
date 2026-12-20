export const CATEGORY_KEYS = Object.freeze(['messages', 'todos', 'applications']);
export const CATEGORY_LABELS = Object.freeze({
  messages: '消息',
  todos: '待办',
  applications: '申请'
});
export const CATEGORY_OPTIONS = Object.freeze([
  { value: 'messages', label: '消息' },
  { value: 'todos', label: '待办' },
  { value: 'applications', label: '申请' }
]);
export const PORTAL_URL = 'https://i.ustc.edu.cn/';
export const JSON_FORMAT_HINT = [
  '{',
  '  "messages": [{ "title": "消息标题（示例）", "detail": "可选说明", "time": "2026-12-20 10:00", "status": "未读" }],',
  '  "todos": [{ "title": "待办标题（示例）", "time": "2026-12-21" }],',
  '  "applications": [{ "title": "申请标题（示例）", "status": "审批中" }]',
  '}'
].join('\n');

const SH_TIME = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

export function formatShanghaiTime(ms) {
  if (!Number.isFinite(ms)) return '—';
  return SH_TIME.format(new Date(ms));
}

export async function portalApi(op, data = {}, signal) {
  const response = await fetch('/api/ustc-personal-services', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op, data }),
    signal
  });
  const payload = await response.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    throw new Error(`个人门户服务未返回有效结果（HTTP ${response.status}）`);
  }
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' && payload.error
      ? payload.error
      : `HTTP ${response.status}`);
  }
  return payload.value;
}

export function badgeForStatus(status) {
  if (!status || typeof status !== 'object') return { tone: 'neutral', text: '读取中' };
  if (!status.enabled) return { tone: 'neutral', text: '已关闭' };
  if (!status.hasData) return { tone: 'primary', text: '已启用 · 未导入' };
  if (status.aiAuthorized) return { tone: 'success', text: '已授权 AI 只读' };
  return { tone: 'neutral', text: '仅本机只读' };
}
