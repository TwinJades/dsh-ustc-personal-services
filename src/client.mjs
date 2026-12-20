import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CATEGORY_KEYS,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  JSON_FORMAT_HINT,
  PORTAL_URL,
  badgeForStatus,
  formatShanghaiTime,
  portalApi
} from './client-api.mjs';

const UI_REGISTRY_SYMBOL = Symbol.for('dsh-ustc-campus.ui.v1');
const STYLE_ID = 'ustc-personal-services-styles';
const h = React.createElement;

const PORTAL_CSS = `
.ups-root {
  --ups-primary: var(--md-sys-color-primary, light-dark(#6750A4, #D0BCFF));
  --ups-on-primary: var(--md-sys-color-on-primary, light-dark(#FFFFFF, #381E72));
  --ups-primary-container: var(--md-sys-color-primary-container, light-dark(#EADDFF, #4F378B));
  --ups-on-primary-container: var(--md-sys-color-on-primary-container, light-dark(#21005D, #EADDFF));
  --ups-secondary-container: var(--md-sys-color-secondary-container, light-dark(#E8DEF8, #4A4458));
  --ups-on-secondary-container: var(--md-sys-color-on-secondary-container, light-dark(#1D192B, #E8DEF8));
  --ups-surface: var(--md-sys-color-surface, light-dark(#FEF7FF, #141218));
  --ups-on-surface: var(--md-sys-color-on-surface, light-dark(#1D1B20, #E6E0E9));
  --ups-on-surface-variant: var(--md-sys-color-on-surface-variant, light-dark(#49454F, #CAC4D0));
  --ups-surface-container-low: var(--md-sys-color-surface-container-low, light-dark(#F7F2FA, #1D1B20));
  --ups-surface-container-high: var(--md-sys-color-surface-container-high, light-dark(#ECE6F0, #2B2930));
  --ups-surface-container-highest: var(--md-sys-color-surface-container-highest, light-dark(#E6E0E9, #36343B));
  --ups-outline: var(--md-sys-color-outline, light-dark(#79747E, #938F99));
  --ups-outline-variant: var(--md-sys-color-outline-variant, light-dark(#CAC4D0, #49454F));
  --ups-error: var(--md-sys-color-error, light-dark(#B3261E, #F2B8B5));
  --ups-on-error: var(--md-sys-color-on-error, light-dark(#FFFFFF, #601410));
  --ups-error-container: var(--md-sys-color-error-container, light-dark(#F9DEDC, #8C1D18));
  --ups-on-error-container: var(--md-sys-color-on-error-container, light-dark(#410E0B, #F9DEDC));
  --ups-success: var(--md-sys-color-success, light-dark(#146C2E, #6DD58C));
  --ups-success-container: var(--md-sys-color-success-container, light-dark(#C4EED0, #1F4B2C));
  --ups-radius-m: var(--md-sys-shape-corner-medium, 12px);
  --ups-radius-l: var(--md-sys-shape-corner-large, 16px);
  --ups-radius-full: var(--md-sys-shape-corner-full, 9999px);
  --ups-small: var(--md-sys-typescale-body-small-size, 0.8125rem);
  --ups-title: var(--md-sys-typescale-title-medium-size, 1rem);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: var(--ups-radius-l);
  border: 1px solid var(--ups-outline-variant);
  background: var(--ups-surface-container-low);
  color: var(--ups-on-surface);
  font-family: var(--md-ref-typeface-brand, "Roboto Flex", "Segoe UI", "Microsoft YaHei", system-ui, sans-serif);
  font-size: var(--md-sys-typescale-body-medium-size, 0.875rem);
  line-height: 1.5;
}
.ups-root *,
.ups-root *::before,
.ups-root *::after { box-sizing: border-box; }
.ups-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
}
.ups-title {
  margin: 0;
  font-size: var(--ups-title);
  font-weight: 600;
  line-height: 1.35;
}
.ups-subtitle {
  margin: 0;
  font-size: var(--ups-title);
  font-weight: 600;
  line-height: 1.35;
}
.ups-muted {
  color: var(--ups-on-surface-variant);
  font-size: var(--ups-small);
}
.ups-intro { margin: 0; }
.ups-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ups-enable-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 200px;
  flex: 1 1 240px;
}
.ups-enable-copy strong { font-weight: 600; }
.ups-switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  color: var(--ups-on-surface-variant);
  font-size: var(--ups-small);
}
.ups-disabled-note,
.ups-ai-box,
.ups-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: var(--ups-radius-m);
  border: 1px solid var(--ups-outline-variant);
  background: var(--ups-surface);
}
.ups-ai-box { background: var(--ups-surface-container-high); }
.ups-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
}
.ups-form-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ups-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ups-label {
  font-size: var(--ups-small);
  font-weight: 600;
  color: var(--ups-on-surface);
}
.ups-hint {
  margin: 0;
  font-size: var(--ups-small);
  color: var(--ups-on-surface-variant);
}
.ups-textarea,
.ups-select {
  width: 100%;
  font: inherit;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--ups-on-surface);
  background: var(--ups-surface);
  border: 1px solid var(--ups-outline);
  border-radius: var(--ups-radius-m);
  padding: 10px 12px;
}
.ups-textarea { min-height: 112px; resize: vertical; }
.ups-select { min-height: 44px; max-width: 220px; }
.ups-textarea:focus-visible,
.ups-select:focus-visible,
.ups-btn:focus-visible,
.ups-filter:focus-visible,
.ups-link:focus-visible,
.ups-summary:focus-visible,
.ups-switch-input:focus-visible + .ups-switch-track {
  outline: 3px solid var(--ups-primary);
  outline-offset: 2px;
}
.ups-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.ups-btn {
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--ups-radius-full);
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: inherit;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition: background-color 200ms cubic-bezier(0.2, 0, 0, 1), border-color 200ms cubic-bezier(0.2, 0, 0, 1);
}
.ups-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ups-btn--filled { background: var(--ups-primary); color: var(--ups-on-primary); }
.ups-btn--tonal { background: var(--ups-secondary-container); color: var(--ups-on-secondary-container); }
.ups-btn--outlined { background: transparent; border-color: var(--ups-outline); color: var(--ups-primary); }
.ups-btn--text { background: transparent; color: var(--ups-primary); padding: 0 10px; }
.ups-btn--danger { background: var(--ups-error); color: var(--ups-on-error); }
.ups-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  cursor: pointer;
}
.ups-switch-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
 .ups-switch-track,
.ups-switch-thumb {
  pointer-events: none;
}
.ups-switch-track {
  display: inline-flex;
  align-items: center;
  width: 52px;
  height: 32px;
  padding: 4px;
  border-radius: var(--ups-radius-full);
  border: 2px solid var(--ups-outline);
  background: var(--ups-surface-container-highest);
  transition: background-color 200ms cubic-bezier(0.2, 0, 0, 1), border-color 200ms cubic-bezier(0.2, 0, 0, 1);
}
.ups-switch-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--ups-outline);
  transition: transform 200ms cubic-bezier(0.2, 0, 0, 1), background-color 200ms cubic-bezier(0.2, 0, 0, 1);
}
.ups-switch-input:checked + .ups-switch-track {
  background: var(--ups-primary);
  border-color: var(--ups-primary);
}
.ups-switch-input:checked + .ups-switch-track .ups-switch-thumb {
  transform: translateX(20px);
  background: var(--ups-on-primary);
}
.ups-switch-input:disabled { cursor: not-allowed; }
.ups-switch-input:disabled + .ups-switch-track { opacity: 0.5; }
.ups-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: var(--ups-radius-full);
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
  background: var(--ups-secondary-container);
  color: var(--ups-on-secondary-container);
}
.ups-badge--primary { background: var(--ups-primary-container); color: var(--ups-on-primary-container); }
.ups-badge--success { background: var(--ups-success-container); color: var(--ups-success); }
.ups-badge--warning,
.ups-badge--error { background: var(--ups-error-container); color: var(--ups-on-error-container); }
.ups-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--ups-radius-m);
  font-size: var(--ups-small);
  background: var(--ups-surface-container-high);
  color: var(--ups-on-surface);
}
.ups-banner--error { background: var(--ups-error-container); color: var(--ups-on-error-container); }
.ups-notice {
  padding: 10px 12px;
  border-radius: var(--ups-radius-m);
  background: var(--ups-primary-container);
  color: var(--ups-on-primary-container);
  font-size: var(--ups-small);
}
.ups-notice:empty { display: none; }
.ups-summary {
  min-height: 44px;
  display: flex;
  align-items: center;
  font-weight: 600;
  cursor: pointer;
}
.ups-details[open] .ups-summary { margin-bottom: 6px; }
.ups-snapshot-head { margin-top: 2px; }
.ups-snapshot-head p { margin: 0; }
.ups-view {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ups-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ups-filter {
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--ups-radius-full);
  border: 1px solid var(--ups-outline);
  background: transparent;
  color: var(--ups-on-surface);
  font: inherit;
  font-size: var(--ups-small);
  cursor: pointer;
}
.ups-filter[aria-pressed="true"] {
  background: var(--ups-secondary-container);
  color: var(--ups-on-secondary-container);
  border-color: transparent;
  font-weight: 600;
}
.ups-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ups-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border-radius: var(--ups-radius-m);
  border: 1px solid var(--ups-outline-variant);
  background: var(--ups-surface);
}
.ups-item-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.ups-item-title {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.ups-item-detail {
  margin: 0;
  font-size: var(--ups-small);
  color: var(--ups-on-surface-variant);
  overflow-wrap: anywhere;
}
.ups-empty { margin: 2px 0; }
.ups-links {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  font-size: var(--ups-small);
  color: var(--ups-on-surface-variant);
}
.ups-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--ups-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.ups-standalone {
  max-width: 820px;
  margin: 0 auto;
  padding: 8px 0;
}
@media (pointer: coarse) {
  .ups-btn,
  .ups-select,
  .ups-filter,
  .ups-link,
  .ups-switch,
  .ups-switch-label,
  .ups-summary { min-height: 48px; }
}
@media (prefers-reduced-motion: reduce) {
  .ups-root *,
  .ups-root *::before,
  .ups-root *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;

function ensureStyles() {
  if (typeof document === 'undefined' || !document?.head) return () => {};
  const existing = document.getElementById(STYLE_ID);
  if (existing) return () => {};
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = PORTAL_CSS;
  document.head.append(style);
  return () => {
    try {
      style.remove();
    } catch {
      /* ignore style cleanup failures */
    }
  };
}

function ActionButton({ kit, variant = 'tonal', size = 'sm', type = 'button', children, ...props }) {
  const MdButton = kit?.MdButton;
  if (typeof MdButton === 'function') {
    return h(MdButton, { variant, size, type, ...props }, children);
  }
  return h('button', { type, className: `ups-btn ups-btn--${variant}`, ...props }, children);
}

function ToggleSwitch({ kit, checked, disabled, onChange, label }) {
  const MdSwitch = kit?.MdSwitch;
  if (typeof MdSwitch === 'function') {
    return h(MdSwitch, { checked, disabled, onChange, label });
  }
  return h('label', { className: 'ups-switch' },
    h('input', {
      type: 'checkbox',
      role: 'switch',
      switch: '',
      className: 'ups-switch-input',
      checked: Boolean(checked),
      disabled: Boolean(disabled),
      'aria-label': label,
      onChange: (event) => onChange?.(event.target.checked)
    }),
    h('span', { className: 'ups-switch-track', 'aria-hidden': 'true' },
      h('span', { className: 'ups-switch-thumb' })
    )
  );
}

function StatusBadge({ kit, tone = 'neutral', children }) {
  const MdBadge = kit?.MdBadge;
  if (typeof MdBadge === 'function') return h(MdBadge, { tone }, children);
  return h('span', { className: `ups-badge ups-badge--${tone}` }, children);
}

function MessageBanner({ kit, tone = 'info', action = null, children }) {
  const MdStatusBanner = kit?.MdStatusBanner;
  if (typeof MdStatusBanner === 'function') {
    return h(MdStatusBanner, { tone, action }, children);
  }
  return h('div', { className: `ups-banner ups-banner--${tone}`, role: tone === 'error' ? 'alert' : 'status' },
    h('span', null, children),
    action
  );
}

function ExternalLink({ kit, href, children }) {
  const SafeLink = kit?.SafeLink;
  if (typeof SafeLink === 'function') return h(SafeLink, { href }, children);
  return h('a', {
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
    className: 'ups-link'
  }, children);
}

function CategoryPicker({ kit, value, onChange, label, id }) {
  const MdSegmentedButton = kit?.MdSegmentedButton;
  return h('div', { className: 'ups-field' },
    h('span', { id: `${id}-label`, className: 'ups-label' }, label),
    typeof MdSegmentedButton === 'function'
      ? h(MdSegmentedButton, {
          options: CATEGORY_OPTIONS,
          value,
          onChange,
          ariaLabel: label
        })
      : h('select', {
          id,
          name: 'kind',
          className: 'ups-select',
          value,
          'aria-labelledby': `${id}-label`,
          onChange: (event) => onChange(event.target.value)
        }, CATEGORY_OPTIONS.map((option) => h('option', { key: option.value, value: option.value }, option.label)))
  );
}

function firstPopulatedCategory(counts, preferred) {
  if (preferred && (counts?.[preferred] ?? 0) > 0) return preferred;
  return CATEGORY_KEYS.find((key) => (counts?.[key] ?? 0) > 0) ?? preferred ?? 'todos';
}

export function PersonalPortalCard({
  active = true,
  accountVersion,
  recoveryVersion,
  kit
} = {}) {
  const [status, setStatus] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [kind, setKind] = useState('todos');
  const [text, setText] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [view, setView] = useState('todos');
  const [confirmClear, setConfirmClear] = useState(false);
  const seqRef = useRef(0);
  const ctrlRef = useRef(null);

  const applyView = useCallback((value) => {
    if (!value || typeof value !== 'object') return;
    if (value.status && typeof value.status === 'object') setStatus(value.status);
    else if ('enabled' in value) setStatus(value);
    if (Array.isArray(value.items)) setItems(value.items);
  }, []);

  const run = useCallback(async (op, data = {}) => {
    const seq = ++seqRef.current;
    ctrlRef.current?.abort();
    const controller = new AbortController();
    ctrlRef.current = controller;
    setBusy(true);
    setError('');
    try {
      const value = await portalApi(op, data, controller.signal);
      if (controller.signal.aborted || seq !== seqRef.current) return null;
      applyView(value);
      return value;
    } catch (err) {
      if (controller.signal.aborted || seq !== seqRef.current) return null;
      setError(err?.message || '个人门户操作失败');
      return null;
    } finally {
      if (seq === seqRef.current) setBusy(false);
    }
  }, [applyView]);

  useEffect(() => {
    if (!active) return undefined;
    seqRef.current += 1;
    ctrlRef.current?.abort();
    setBusy(false);
    setConfirmClear(false);
    setNotice('');
    const controller = new AbortController();
    ctrlRef.current = controller;
    let cancelled = false;
    portalApi('snapshot', {}, controller.signal)
      .then((value) => {
        if (cancelled) return;
        if (value?.status && typeof value.status === 'object') setStatus(value.status);
        else if (value && typeof value === 'object' && 'enabled' in value) setStatus(value);
        setItems(Array.isArray(value?.items) ? value.items : []);
        setError('');
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        setError(err?.message || '读取个人门户状态失败');
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [active, accountVersion, recoveryVersion]);

  useEffect(() => {
    setText('');
    setJsonText('');
    setConfirmClear(false);
  }, [accountVersion, recoveryVersion]);

  useEffect(() => () => {
    seqRef.current += 1;
    ctrlRef.current?.abort();
  }, []);

  const handleToggleEnabled = useCallback(async (next) => {
    if (busy) return;
    setNotice('');
    const value = await run('set-enabled', { enabled: next });
    if (!value) return;
    if (!next) {
      setText('');
      setJsonText('');
      setConfirmClear(false);
      setNotice('已关闭并清空内存中的导入内容与 AI 读取授权。');
    } else {
      setNotice('已启用。请粘贴个人门户列表文字并导入；内容仅保存在内存，不写入磁盘。');
    }
  }, [busy, run]);

  const handleImportText = useCallback(async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!text.trim()) {
      setError('请先粘贴从智慧门户复制的列表文字');
      return;
    }
    setNotice('');
    const value = await run('import-text', { kind, text });
    if (!value) return;
    setText('');
    setConfirmClear(false);
    setView(firstPopulatedCategory(value.status?.counts, kind));
    const count = value.status?.counts?.[kind] ?? 0;
    setNotice(`已导入 ${count} 条${CATEGORY_LABELS[kind]}到内存；AI 读取授权已撤销，如需让 AI 读取请重新开启授权。`);
  }, [busy, kind, run, text]);

  const handleImportJson = useCallback(async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!jsonText.trim()) {
      setError('请先粘贴要导入的 JSON');
      return;
    }
    setNotice('');
    const value = await run('import-json', { text: jsonText });
    if (!value) return;
    setJsonText('');
    setConfirmClear(false);
    setView(firstPopulatedCategory(value.status?.counts, view));
    setNotice(`已导入 ${value.status?.total ?? 0} 条内容到内存；AI 读取授权已撤销，如需让 AI 读取请重新开启授权。`);
  }, [busy, jsonText, run, view]);

  const handleAiToggle = useCallback(async (next) => {
    if (busy) return;
    setNotice('');
    const value = await run('set-ai-access', { enabled: next });
    if (!value) return;
    setNotice(next
      ? '已授权 AI 只读查询本次导入内容（仅本次会话）；重新导入、清空、关闭或退出登录会自动撤销。'
      : '已撤销 AI 读取授权；AI 查询将不会返回任何条目或统计。');
  }, [busy, run]);

  const handleClear = useCallback(async () => {
    if (busy) return;
    setNotice('');
    const value = await run('clear');
    if (!value) return;
    setText('');
    setJsonText('');
    setConfirmClear(false);
    setNotice('已清空内存中的导入内容与 AI 读取授权。');
  }, [busy, run]);

  const handleRetry = useCallback(() => {
    if (busy) return;
    setNotice('');
    void run('snapshot');
  }, [busy, run]);

  const enabled = Boolean(status?.enabled);
  const counts = status?.counts ?? { messages: 0, todos: 0, applications: 0 };
  const total = Number.isFinite(status?.total) ? status.total : 0;
  const hasData = total > 0;
  const aiAuthorized = Boolean(status?.aiAuthorized);
  const badge = badgeForStatus(status);
  const visibleItems = items.filter((item) => item.category === view);
  const snapshotSummary = hasData && status?.importedAt
    ? `已导入 ${counts.messages ?? 0} 条消息、${counts.todos ?? 0} 条待办、${counts.applications ?? 0} 条申请 · ${formatShanghaiTime(status.importedAt)} · 仅内存`
    : '尚未导入内容。粘贴并导入后，这里会显示只读列表。';

  return h('section', { className: 'uc-surface-card ups-root', 'aria-label': '个人门户（只读导入）' },
    h('div', { className: 'ups-head' },
      h('h2', { className: 'ups-title' }, '个人门户（只读导入）'),
      h(StatusBadge, { kit, tone: badge.tone }, badge.text)
    ),
    h('p', { className: 'ups-muted ups-intro' },
      '默认关闭、不联网、不写入磁盘。当前没有可核实的校方个人门户公开接口，本插件只在本机解析你主动粘贴的消息、待办和申请文字。'
    ),
    error ? h(MessageBanner, {
      kit,
      tone: 'error',
      action: h(ActionButton, { kit, variant: 'text', onClick: handleRetry, disabled: busy }, '重试读取')
    }, error) : null,
    h('div', { className: 'ups-notice', role: 'status', 'aria-live': 'polite' }, notice),
    h('div', { className: 'ups-row' },
      h('div', { className: 'ups-enable-copy' },
        h('strong', null, '启用本地导入'),
        h('span', { className: 'ups-muted' }, '仅本次运行有效；关闭、退出/换号或清空后立即清除')
      ),
      h('div', { className: 'ups-switch-label' },
        h(ToggleSwitch, {
          kit,
          checked: enabled,
          disabled: busy || !status,
          onChange: handleToggleEnabled,
          label: '启用本地导入'
        }),
        h('span', { 'aria-hidden': 'true' }, enabled ? '已启用' : '已关闭')
      )
    ),
    !enabled
      ? h('div', { className: 'ups-disabled-note' },
          h('p', { className: 'ups-muted', style: { margin: 0 } },
            '在官方智慧门户的「我的消息」「我的待办」「我的申请」中复制列表文字，启用后粘贴到此处即可只读查看。'
          ),
          h('p', { className: 'ups-links' },
            h(ExternalLink, { kit, href: PORTAL_URL }, '打开智慧门户（官方）')
          )
        )
      : h(React.Fragment, null,
          h('form', { className: 'ups-form', onSubmit: handleImportText, 'aria-labelledby': 'ups-import-title' },
            h('div', { className: 'ups-form-head' },
              h('h3', { id: 'ups-import-title', className: 'ups-subtitle' }, '粘贴个人门户列表文字'),
              h('span', { className: 'ups-muted' }, '每行一条，整行作为标题；自动去掉行首序号和项目符号')
            ),
            h(CategoryPicker, { kit, value: kind, onChange: setKind, label: '导入类别', id: 'ups-kind' }),
            h('div', { className: 'ups-field' },
              h('label', { htmlFor: 'ups-text', className: 'ups-label' }, '列表文字'),
              h('span', { id: 'ups-text-hint', className: 'ups-hint' },
                '从官方智慧门户复制后直接粘贴。不要粘贴密码、验证码或 Cookie。仅保存在内存，不写入磁盘。'
              ),
              h('textarea', {
                id: 'ups-text',
                name: 'portal-text',
                className: 'ups-textarea',
                rows: 5,
                value: text,
                onChange: (event) => {
                  setText(event.target.value);
                  if (error) setError('');
                },
                'aria-describedby': 'ups-text-hint',
                autoComplete: 'off',
                spellCheck: false,
                required: true,
                placeholder: '粘贴示例（请替换为本人复制的门户列表）：\n待办标题一\n待办标题二'
              })
            ),
            h('div', { className: 'ups-actions' },
              h(ActionButton, { kit, variant: 'filled', type: 'submit', disabled: busy },
                busy ? '处理中…' : '导入到内存（替换当前内容）'
              ),
              hasData ? (confirmClear
                ? h(React.Fragment, null,
                    h(ActionButton, { kit, variant: 'danger', disabled: busy, onClick: handleClear }, '确认清空'),
                    h(ActionButton, { kit, variant: 'text', disabled: busy, onClick: () => setConfirmClear(false) }, '取消')
                  )
                : h(ActionButton, { kit, variant: 'outlined', disabled: busy, onClick: () => setConfirmClear(true) }, '清空导入'))
                : null
            )
          ),
          h('details', { className: 'ups-details' },
            h('summary', { className: 'ups-summary' }, '高级：粘贴 JSON 导入'),
            h('form', { className: 'ups-form', onSubmit: handleImportJson, 'aria-labelledby': 'ups-json-title' },
              h('h3', { id: 'ups-json-title', className: 'ups-subtitle' }, 'JSON 导入（可选）'),
              h('p', { id: 'ups-json-hint', className: 'ups-hint' },
                '格式：{ "messages": [{"title":"…","detail":"…","time":"…","status":"…"}], "todos": [...], "applications": [...] }；每条必须有 title，其他字段可选。'
              ),
              h('textarea', {
                id: 'ups-json',
                name: 'portal-json',
                className: 'ups-textarea',
                rows: 4,
                value: jsonText,
                onChange: (event) => {
                  setJsonText(event.target.value);
                  if (error) setError('');
                },
                'aria-describedby': 'ups-json-hint',
                autoComplete: 'off',
                spellCheck: false,
                placeholder: JSON_FORMAT_HINT
              }),
              h('div', { className: 'ups-actions' },
                h(ActionButton, { kit, variant: 'tonal', type: 'submit', disabled: busy }, '导入 JSON 到内存')
              )
            )
          ),
          h('div', { className: 'ups-ai-box' },
            h('div', { className: 'ups-row' },
              h('div', { className: 'ups-enable-copy' },
                h('strong', null, '允许 AI 读取本次导入内容'),
                h('span', { className: 'ups-muted' }, '仅本次会话；默认关闭。关闭时 AI 查询不会返回任何条目或统计，AI 无法自行开启。')
              ),
              h('div', { className: 'ups-switch-label' },
                h(ToggleSwitch, {
                  kit,
                  checked: aiAuthorized,
                  disabled: busy || !hasData,
                  onChange: handleAiToggle,
                  label: '允许 AI 读取本次导入内容（仅本次会话）'
                }),
                h('span', { 'aria-hidden': 'true' }, aiAuthorized ? '已授权' : '未授权')
              )
            ),
            h('span', { className: 'ups-muted' },
              '重新导入、清空、关闭导入、退出或换号会自动撤销授权。授权后 AI 工具只返回本次导入的只读条目。'
            )
          ),
          h('div', { className: 'ups-snapshot-head' },
            h('p', { className: 'ups-muted' }, snapshotSummary)
          ),
          hasData ? h('div', { className: 'ups-view' },
            h('div', { className: 'ups-filters', role: 'group', 'aria-label': '查看类别' },
              CATEGORY_KEYS.map((key) => h('button', {
                key,
                type: 'button',
                className: 'ups-filter',
                'aria-pressed': view === key,
                onClick: () => setView(key)
              }, `${CATEGORY_LABELS[key]}（${counts[key] ?? 0}）`))
            ),
            visibleItems.length
              ? h('ul', { className: 'ups-list', role: 'list' },
                  visibleItems.map((item) => h('li', { key: item.id, className: 'ups-item' },
                    h('div', { className: 'ups-item-head' },
                      h('strong', { className: 'ups-item-title' }, item.title),
                      item.status ? h(StatusBadge, { kit, tone: 'neutral' }, item.status) : null
                    ),
                    item.time ? h('span', { className: 'ups-muted' }, item.time) : null,
                    item.detail ? h('p', { className: 'ups-item-detail' }, item.detail) : null
                  )))
                : h('p', { className: 'ups-muted ups-empty' }, `暂无导入的${CATEGORY_LABELS[view]}内容。`)
          ) : null,
          h('p', { className: 'ups-links' },
            h(ExternalLink, { kit, href: PORTAL_URL }, '打开智慧门户（官方）'),
            h('span', { 'aria-hidden': 'true' }, '·'),
            h('span', { className: 'ups-muted' }, '本插件不读取登录凭据、不调用学校接口、不写入磁盘')
          )
        )
  );
}

function StandaloneSection() {
  return h('div', { className: 'ups-standalone' },
    h(PersonalPortalCard, { active: true })
  );
}

export const inject = ['slots'];

export function apply(ctx) {
  ctx.effect(() => {
    const removeStyles = ensureStyles();
    let disposeCard = null;
    let disposeFallback = null;
    let timer = null;
    let attempts = 0;

    const clearTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const mountCampus = () => {
      const ui = globalThis[UI_REGISTRY_SYMBOL];
      if (!ui || typeof ui.registerServiceCard !== 'function') return false;
      if (disposeCard) return true;
      if (disposeFallback) {
        try {
          disposeFallback();
        } catch {
          /* ignore fallback cleanup errors */
        }
        disposeFallback = null;
      }
      const dispose = ui.registerServiceCard({
        id: 'ustc-personal-services',
        pluginId: 'dsh-ustc-personal-services',
        title: '个人门户（只读导入）',
        area: 'main',
        order: 58,
        Component: PersonalPortalCard
      });
      disposeCard = typeof dispose === 'function' ? dispose : () => {};
      clearTimer();
      return true;
    };

    const mountStandalone = () => {
      if (disposeCard || disposeFallback) return;
      if (typeof ctx?.slots?.inject !== 'function' || typeof ctx.slots.register !== 'function') return;
      try {
        const dispose = ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'ustc-personal-services',
          label: '个人门户（只读导入）',
          order: 80
        }, StandaloneSection));
        disposeFallback = typeof dispose === 'function' ? dispose : () => {};
      } catch {
        disposeFallback = null;
      }
    };

    if (!mountCampus()) {
      timer = setInterval(() => {
        attempts += 1;
        if (mountCampus()) return;
        if (attempts === 15) mountStandalone();
        if (attempts >= 100) clearTimer();
      }, 100);
      timer?.unref?.();
    }

    return () => {
      clearTimer();
      try {
        disposeCard?.();
      } catch {
        /* ignore card cleanup errors */
      }
      try {
        disposeFallback?.();
      } catch {
        /* ignore fallback cleanup errors */
      }
      disposeCard = null;
      disposeFallback = null;
      removeStyles();
    };
  });
}
