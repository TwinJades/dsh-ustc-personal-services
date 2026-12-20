window.__ModuleLoader__.load({id:'dsh-ustc-personal-services',factory:require=>{const module={exports:{}};var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.mjs
var client_exports = {};
__export(client_exports, {
  PersonalPortalCard: () => PersonalPortalCard,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var import_react = __toESM(require("react"), 1);

// src/client-api.mjs
var CATEGORY_KEYS = Object.freeze(["messages", "todos", "applications"]);
var CATEGORY_LABELS = Object.freeze({
  messages: "\u6D88\u606F",
  todos: "\u5F85\u529E",
  applications: "\u7533\u8BF7"
});
var CATEGORY_OPTIONS = Object.freeze([
  { value: "messages", label: "\u6D88\u606F" },
  { value: "todos", label: "\u5F85\u529E" },
  { value: "applications", label: "\u7533\u8BF7" }
]);
var PORTAL_URL = "https://i.ustc.edu.cn/";
var JSON_FORMAT_HINT = [
  "{",
  '  "messages": [{ "title": "\u6D88\u606F\u6807\u9898\uFF08\u793A\u4F8B\uFF09", "detail": "\u53EF\u9009\u8BF4\u660E", "time": "2026-12-20 10:00", "status": "\u672A\u8BFB" }],',
  '  "todos": [{ "title": "\u5F85\u529E\u6807\u9898\uFF08\u793A\u4F8B\uFF09", "time": "2026-12-21" }],',
  '  "applications": [{ "title": "\u7533\u8BF7\u6807\u9898\uFF08\u793A\u4F8B\uFF09", "status": "\u5BA1\u6279\u4E2D" }]',
  "}"
].join("\n");
var SH_TIME = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});
function formatShanghaiTime(ms) {
  if (!Number.isFinite(ms)) return "\u2014";
  return SH_TIME.format(new Date(ms));
}
async function portalApi(op, data = {}, signal) {
  const response = await fetch("/api/ustc-personal-services", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op, data }),
    signal
  });
  const payload = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") {
    throw new Error(`\u4E2A\u4EBA\u95E8\u6237\u670D\u52A1\u672A\u8FD4\u56DE\u6709\u6548\u7ED3\u679C\uFF08HTTP ${response.status}\uFF09`);
  }
  if (!response.ok) {
    throw new Error(typeof payload.error === "string" && payload.error ? payload.error : `HTTP ${response.status}`);
  }
  return payload.value;
}
function badgeForStatus(status) {
  if (!status || typeof status !== "object") return { tone: "neutral", text: "\u8BFB\u53D6\u4E2D" };
  if (!status.enabled) return { tone: "neutral", text: "\u5DF2\u5173\u95ED" };
  if (!status.hasData) return { tone: "primary", text: "\u5DF2\u542F\u7528 \xB7 \u672A\u5BFC\u5165" };
  if (status.aiAuthorized) return { tone: "success", text: "\u5DF2\u6388\u6743 AI \u53EA\u8BFB" };
  return { tone: "neutral", text: "\u4EC5\u672C\u673A\u53EA\u8BFB" };
}

// src/client.mjs
var UI_REGISTRY_SYMBOL = Symbol.for("dsh-ustc-campus.ui.v1");
var STYLE_ID = "ustc-personal-services-styles";
var h = import_react.default.createElement;
var PORTAL_CSS = `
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
  if (typeof document === "undefined" || !document?.head) return () => {
  };
  const existing = document.getElementById(STYLE_ID);
  if (existing) return () => {
  };
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = PORTAL_CSS;
  document.head.append(style);
  return () => {
    try {
      style.remove();
    } catch {
    }
  };
}
function ActionButton({ kit, variant = "tonal", size = "sm", type = "button", children, ...props }) {
  const MdButton = kit?.MdButton;
  if (typeof MdButton === "function") {
    return h(MdButton, { variant, size, type, ...props }, children);
  }
  return h("button", { type, className: `ups-btn ups-btn--${variant}`, ...props }, children);
}
function ToggleSwitch({ kit, checked, disabled, onChange, label }) {
  const MdSwitch = kit?.MdSwitch;
  if (typeof MdSwitch === "function") {
    return h(MdSwitch, { checked, disabled, onChange, label });
  }
  return h(
    "label",
    { className: "ups-switch" },
    h("input", {
      type: "checkbox",
      role: "switch",
      switch: "",
      className: "ups-switch-input",
      checked: Boolean(checked),
      disabled: Boolean(disabled),
      "aria-label": label,
      onChange: (event) => onChange?.(event.target.checked)
    }),
    h(
      "span",
      { className: "ups-switch-track", "aria-hidden": "true" },
      h("span", { className: "ups-switch-thumb" })
    )
  );
}
function StatusBadge({ kit, tone = "neutral", children }) {
  const MdBadge = kit?.MdBadge;
  if (typeof MdBadge === "function") return h(MdBadge, { tone }, children);
  return h("span", { className: `ups-badge ups-badge--${tone}` }, children);
}
function MessageBanner({ kit, tone = "info", action = null, children }) {
  const MdStatusBanner = kit?.MdStatusBanner;
  if (typeof MdStatusBanner === "function") {
    return h(MdStatusBanner, { tone, action }, children);
  }
  return h(
    "div",
    { className: `ups-banner ups-banner--${tone}`, role: tone === "error" ? "alert" : "status" },
    h("span", null, children),
    action
  );
}
function ExternalLink({ kit, href, children }) {
  const SafeLink = kit?.SafeLink;
  if (typeof SafeLink === "function") return h(SafeLink, { href }, children);
  return h("a", {
    href,
    target: "_blank",
    rel: "noopener noreferrer",
    className: "ups-link"
  }, children);
}
function CategoryPicker({ kit, value, onChange, label, id }) {
  const MdSegmentedButton = kit?.MdSegmentedButton;
  return h(
    "div",
    { className: "ups-field" },
    h("span", { id: `${id}-label`, className: "ups-label" }, label),
    typeof MdSegmentedButton === "function" ? h(MdSegmentedButton, {
      options: CATEGORY_OPTIONS,
      value,
      onChange,
      ariaLabel: label
    }) : h("select", {
      id,
      name: "kind",
      className: "ups-select",
      value,
      "aria-labelledby": `${id}-label`,
      onChange: (event) => onChange(event.target.value)
    }, CATEGORY_OPTIONS.map((option) => h("option", { key: option.value, value: option.value }, option.label)))
  );
}
function firstPopulatedCategory(counts, preferred) {
  if (preferred && (counts?.[preferred] ?? 0) > 0) return preferred;
  return CATEGORY_KEYS.find((key) => (counts?.[key] ?? 0) > 0) ?? preferred ?? "todos";
}
function PersonalPortalCard({
  active = true,
  accountVersion,
  recoveryVersion,
  kit
} = {}) {
  const [status, setStatus] = (0, import_react.useState)(null);
  const [items, setItems] = (0, import_react.useState)([]);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)("");
  const [notice, setNotice] = (0, import_react.useState)("");
  const [kind, setKind] = (0, import_react.useState)("todos");
  const [text, setText] = (0, import_react.useState)("");
  const [jsonText, setJsonText] = (0, import_react.useState)("");
  const [view, setView] = (0, import_react.useState)("todos");
  const [confirmClear, setConfirmClear] = (0, import_react.useState)(false);
  const seqRef = (0, import_react.useRef)(0);
  const ctrlRef = (0, import_react.useRef)(null);
  const applyView = (0, import_react.useCallback)((value) => {
    if (!value || typeof value !== "object") return;
    if (value.status && typeof value.status === "object") setStatus(value.status);
    else if ("enabled" in value) setStatus(value);
    if (Array.isArray(value.items)) setItems(value.items);
  }, []);
  const run = (0, import_react.useCallback)(async (op, data = {}) => {
    const seq = ++seqRef.current;
    ctrlRef.current?.abort();
    const controller = new AbortController();
    ctrlRef.current = controller;
    setBusy(true);
    setError("");
    try {
      const value = await portalApi(op, data, controller.signal);
      if (controller.signal.aborted || seq !== seqRef.current) return null;
      applyView(value);
      return value;
    } catch (err) {
      if (controller.signal.aborted || seq !== seqRef.current) return null;
      setError(err?.message || "\u4E2A\u4EBA\u95E8\u6237\u64CD\u4F5C\u5931\u8D25");
      return null;
    } finally {
      if (seq === seqRef.current) setBusy(false);
    }
  }, [applyView]);
  (0, import_react.useEffect)(() => {
    if (!active) return void 0;
    seqRef.current += 1;
    ctrlRef.current?.abort();
    setBusy(false);
    setConfirmClear(false);
    setNotice("");
    const controller = new AbortController();
    ctrlRef.current = controller;
    let cancelled = false;
    portalApi("snapshot", {}, controller.signal).then((value) => {
      if (cancelled) return;
      if (value?.status && typeof value.status === "object") setStatus(value.status);
      else if (value && typeof value === "object" && "enabled" in value) setStatus(value);
      setItems(Array.isArray(value?.items) ? value.items : []);
      setError("");
    }).catch((err) => {
      if (cancelled || controller.signal.aborted) return;
      setError(err?.message || "\u8BFB\u53D6\u4E2A\u4EBA\u95E8\u6237\u72B6\u6001\u5931\u8D25");
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [active, accountVersion, recoveryVersion]);
  (0, import_react.useEffect)(() => {
    setText("");
    setJsonText("");
    setConfirmClear(false);
  }, [accountVersion, recoveryVersion]);
  (0, import_react.useEffect)(() => () => {
    seqRef.current += 1;
    ctrlRef.current?.abort();
  }, []);
  const handleToggleEnabled = (0, import_react.useCallback)(async (next) => {
    if (busy) return;
    setNotice("");
    const value = await run("set-enabled", { enabled: next });
    if (!value) return;
    if (!next) {
      setText("");
      setJsonText("");
      setConfirmClear(false);
      setNotice("\u5DF2\u5173\u95ED\u5E76\u6E05\u7A7A\u5185\u5B58\u4E2D\u7684\u5BFC\u5165\u5185\u5BB9\u4E0E AI \u8BFB\u53D6\u6388\u6743\u3002");
    } else {
      setNotice("\u5DF2\u542F\u7528\u3002\u8BF7\u7C98\u8D34\u4E2A\u4EBA\u95E8\u6237\u5217\u8868\u6587\u5B57\u5E76\u5BFC\u5165\uFF1B\u5185\u5BB9\u4EC5\u4FDD\u5B58\u5728\u5185\u5B58\uFF0C\u4E0D\u5199\u5165\u78C1\u76D8\u3002");
    }
  }, [busy, run]);
  const handleImportText = (0, import_react.useCallback)(async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!text.trim()) {
      setError("\u8BF7\u5148\u7C98\u8D34\u4ECE\u667A\u6167\u95E8\u6237\u590D\u5236\u7684\u5217\u8868\u6587\u5B57");
      return;
    }
    setNotice("");
    const value = await run("import-text", { kind, text });
    if (!value) return;
    setText("");
    setConfirmClear(false);
    setView(firstPopulatedCategory(value.status?.counts, kind));
    const count = value.status?.counts?.[kind] ?? 0;
    setNotice(`\u5DF2\u5BFC\u5165 ${count} \u6761${CATEGORY_LABELS[kind]}\u5230\u5185\u5B58\uFF1BAI \u8BFB\u53D6\u6388\u6743\u5DF2\u64A4\u9500\uFF0C\u5982\u9700\u8BA9 AI \u8BFB\u53D6\u8BF7\u91CD\u65B0\u5F00\u542F\u6388\u6743\u3002`);
  }, [busy, kind, run, text]);
  const handleImportJson = (0, import_react.useCallback)(async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!jsonText.trim()) {
      setError("\u8BF7\u5148\u7C98\u8D34\u8981\u5BFC\u5165\u7684 JSON");
      return;
    }
    setNotice("");
    const value = await run("import-json", { text: jsonText });
    if (!value) return;
    setJsonText("");
    setConfirmClear(false);
    setView(firstPopulatedCategory(value.status?.counts, view));
    setNotice(`\u5DF2\u5BFC\u5165 ${value.status?.total ?? 0} \u6761\u5185\u5BB9\u5230\u5185\u5B58\uFF1BAI \u8BFB\u53D6\u6388\u6743\u5DF2\u64A4\u9500\uFF0C\u5982\u9700\u8BA9 AI \u8BFB\u53D6\u8BF7\u91CD\u65B0\u5F00\u542F\u6388\u6743\u3002`);
  }, [busy, jsonText, run, view]);
  const handleAiToggle = (0, import_react.useCallback)(async (next) => {
    if (busy) return;
    setNotice("");
    const value = await run("set-ai-access", { enabled: next });
    if (!value) return;
    setNotice(next ? "\u5DF2\u6388\u6743 AI \u53EA\u8BFB\u67E5\u8BE2\u672C\u6B21\u5BFC\u5165\u5185\u5BB9\uFF08\u4EC5\u672C\u6B21\u4F1A\u8BDD\uFF09\uFF1B\u91CD\u65B0\u5BFC\u5165\u3001\u6E05\u7A7A\u3001\u5173\u95ED\u6216\u9000\u51FA\u767B\u5F55\u4F1A\u81EA\u52A8\u64A4\u9500\u3002" : "\u5DF2\u64A4\u9500 AI \u8BFB\u53D6\u6388\u6743\uFF1BAI \u67E5\u8BE2\u5C06\u4E0D\u4F1A\u8FD4\u56DE\u4EFB\u4F55\u6761\u76EE\u6216\u7EDF\u8BA1\u3002");
  }, [busy, run]);
  const handleClear = (0, import_react.useCallback)(async () => {
    if (busy) return;
    setNotice("");
    const value = await run("clear");
    if (!value) return;
    setText("");
    setJsonText("");
    setConfirmClear(false);
    setNotice("\u5DF2\u6E05\u7A7A\u5185\u5B58\u4E2D\u7684\u5BFC\u5165\u5185\u5BB9\u4E0E AI \u8BFB\u53D6\u6388\u6743\u3002");
  }, [busy, run]);
  const handleRetry = (0, import_react.useCallback)(() => {
    if (busy) return;
    setNotice("");
    void run("snapshot");
  }, [busy, run]);
  const enabled = Boolean(status?.enabled);
  const counts = status?.counts ?? { messages: 0, todos: 0, applications: 0 };
  const total = Number.isFinite(status?.total) ? status.total : 0;
  const hasData = total > 0;
  const aiAuthorized = Boolean(status?.aiAuthorized);
  const badge = badgeForStatus(status);
  const visibleItems = items.filter((item) => item.category === view);
  const snapshotSummary = hasData && status?.importedAt ? `\u5DF2\u5BFC\u5165 ${counts.messages ?? 0} \u6761\u6D88\u606F\u3001${counts.todos ?? 0} \u6761\u5F85\u529E\u3001${counts.applications ?? 0} \u6761\u7533\u8BF7 \xB7 ${formatShanghaiTime(status.importedAt)} \xB7 \u4EC5\u5185\u5B58` : "\u5C1A\u672A\u5BFC\u5165\u5185\u5BB9\u3002\u7C98\u8D34\u5E76\u5BFC\u5165\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u53EA\u8BFB\u5217\u8868\u3002";
  return h(
    "section",
    { className: "uc-surface-card ups-root", "aria-label": "\u4E2A\u4EBA\u95E8\u6237\uFF08\u53EA\u8BFB\u5BFC\u5165\uFF09" },
    h(
      "div",
      { className: "ups-head" },
      h("h2", { className: "ups-title" }, "\u4E2A\u4EBA\u95E8\u6237\uFF08\u53EA\u8BFB\u5BFC\u5165\uFF09"),
      h(StatusBadge, { kit, tone: badge.tone }, badge.text)
    ),
    h(
      "p",
      { className: "ups-muted ups-intro" },
      "\u9ED8\u8BA4\u5173\u95ED\u3001\u4E0D\u8054\u7F51\u3001\u4E0D\u5199\u5165\u78C1\u76D8\u3002\u5F53\u524D\u6CA1\u6709\u53EF\u6838\u5B9E\u7684\u6821\u65B9\u4E2A\u4EBA\u95E8\u6237\u516C\u5F00\u63A5\u53E3\uFF0C\u672C\u63D2\u4EF6\u53EA\u5728\u672C\u673A\u89E3\u6790\u4F60\u4E3B\u52A8\u7C98\u8D34\u7684\u6D88\u606F\u3001\u5F85\u529E\u548C\u7533\u8BF7\u6587\u5B57\u3002"
    ),
    error ? h(MessageBanner, {
      kit,
      tone: "error",
      action: h(ActionButton, { kit, variant: "text", onClick: handleRetry, disabled: busy }, "\u91CD\u8BD5\u8BFB\u53D6")
    }, error) : null,
    h("div", { className: "ups-notice", role: "status", "aria-live": "polite" }, notice),
    h(
      "div",
      { className: "ups-row" },
      h(
        "div",
        { className: "ups-enable-copy" },
        h("strong", null, "\u542F\u7528\u672C\u5730\u5BFC\u5165"),
        h("span", { className: "ups-muted" }, "\u4EC5\u672C\u6B21\u8FD0\u884C\u6709\u6548\uFF1B\u5173\u95ED\u3001\u9000\u51FA/\u6362\u53F7\u6216\u6E05\u7A7A\u540E\u7ACB\u5373\u6E05\u9664")
      ),
      h(
        "div",
        { className: "ups-switch-label" },
        h(ToggleSwitch, {
          kit,
          checked: enabled,
          disabled: busy || !status,
          onChange: handleToggleEnabled,
          label: "\u542F\u7528\u672C\u5730\u5BFC\u5165"
        }),
        h("span", { "aria-hidden": "true" }, enabled ? "\u5DF2\u542F\u7528" : "\u5DF2\u5173\u95ED")
      )
    ),
    !enabled ? h(
      "div",
      { className: "ups-disabled-note" },
      h(
        "p",
        { className: "ups-muted", style: { margin: 0 } },
        "\u5728\u5B98\u65B9\u667A\u6167\u95E8\u6237\u7684\u300C\u6211\u7684\u6D88\u606F\u300D\u300C\u6211\u7684\u5F85\u529E\u300D\u300C\u6211\u7684\u7533\u8BF7\u300D\u4E2D\u590D\u5236\u5217\u8868\u6587\u5B57\uFF0C\u542F\u7528\u540E\u7C98\u8D34\u5230\u6B64\u5904\u5373\u53EF\u53EA\u8BFB\u67E5\u770B\u3002"
      ),
      h(
        "p",
        { className: "ups-links" },
        h(ExternalLink, { kit, href: PORTAL_URL }, "\u6253\u5F00\u667A\u6167\u95E8\u6237\uFF08\u5B98\u65B9\uFF09")
      )
    ) : h(
      import_react.default.Fragment,
      null,
      h(
        "form",
        { className: "ups-form", onSubmit: handleImportText, "aria-labelledby": "ups-import-title" },
        h(
          "div",
          { className: "ups-form-head" },
          h("h3", { id: "ups-import-title", className: "ups-subtitle" }, "\u7C98\u8D34\u4E2A\u4EBA\u95E8\u6237\u5217\u8868\u6587\u5B57"),
          h("span", { className: "ups-muted" }, "\u6BCF\u884C\u4E00\u6761\uFF0C\u6574\u884C\u4F5C\u4E3A\u6807\u9898\uFF1B\u81EA\u52A8\u53BB\u6389\u884C\u9996\u5E8F\u53F7\u548C\u9879\u76EE\u7B26\u53F7")
        ),
        h(CategoryPicker, { kit, value: kind, onChange: setKind, label: "\u5BFC\u5165\u7C7B\u522B", id: "ups-kind" }),
        h(
          "div",
          { className: "ups-field" },
          h("label", { htmlFor: "ups-text", className: "ups-label" }, "\u5217\u8868\u6587\u5B57"),
          h(
            "span",
            { id: "ups-text-hint", className: "ups-hint" },
            "\u4ECE\u5B98\u65B9\u667A\u6167\u95E8\u6237\u590D\u5236\u540E\u76F4\u63A5\u7C98\u8D34\u3002\u4E0D\u8981\u7C98\u8D34\u5BC6\u7801\u3001\u9A8C\u8BC1\u7801\u6216 Cookie\u3002\u4EC5\u4FDD\u5B58\u5728\u5185\u5B58\uFF0C\u4E0D\u5199\u5165\u78C1\u76D8\u3002"
          ),
          h("textarea", {
            id: "ups-text",
            name: "portal-text",
            className: "ups-textarea",
            rows: 5,
            value: text,
            onChange: (event) => {
              setText(event.target.value);
              if (error) setError("");
            },
            "aria-describedby": "ups-text-hint",
            autoComplete: "off",
            spellCheck: false,
            required: true,
            placeholder: "\u7C98\u8D34\u793A\u4F8B\uFF08\u8BF7\u66FF\u6362\u4E3A\u672C\u4EBA\u590D\u5236\u7684\u95E8\u6237\u5217\u8868\uFF09\uFF1A\n\u5F85\u529E\u6807\u9898\u4E00\n\u5F85\u529E\u6807\u9898\u4E8C"
          })
        ),
        h(
          "div",
          { className: "ups-actions" },
          h(
            ActionButton,
            { kit, variant: "filled", type: "submit", disabled: busy },
            busy ? "\u5904\u7406\u4E2D\u2026" : "\u5BFC\u5165\u5230\u5185\u5B58\uFF08\u66FF\u6362\u5F53\u524D\u5185\u5BB9\uFF09"
          ),
          hasData ? confirmClear ? h(
            import_react.default.Fragment,
            null,
            h(ActionButton, { kit, variant: "danger", disabled: busy, onClick: handleClear }, "\u786E\u8BA4\u6E05\u7A7A"),
            h(ActionButton, { kit, variant: "text", disabled: busy, onClick: () => setConfirmClear(false) }, "\u53D6\u6D88")
          ) : h(ActionButton, { kit, variant: "outlined", disabled: busy, onClick: () => setConfirmClear(true) }, "\u6E05\u7A7A\u5BFC\u5165") : null
        )
      ),
      h(
        "details",
        { className: "ups-details" },
        h("summary", { className: "ups-summary" }, "\u9AD8\u7EA7\uFF1A\u7C98\u8D34 JSON \u5BFC\u5165"),
        h(
          "form",
          { className: "ups-form", onSubmit: handleImportJson, "aria-labelledby": "ups-json-title" },
          h("h3", { id: "ups-json-title", className: "ups-subtitle" }, "JSON \u5BFC\u5165\uFF08\u53EF\u9009\uFF09"),
          h(
            "p",
            { id: "ups-json-hint", className: "ups-hint" },
            '\u683C\u5F0F\uFF1A{ "messages": [{"title":"\u2026","detail":"\u2026","time":"\u2026","status":"\u2026"}], "todos": [...], "applications": [...] }\uFF1B\u6BCF\u6761\u5FC5\u987B\u6709 title\uFF0C\u5176\u4ED6\u5B57\u6BB5\u53EF\u9009\u3002'
          ),
          h("textarea", {
            id: "ups-json",
            name: "portal-json",
            className: "ups-textarea",
            rows: 4,
            value: jsonText,
            onChange: (event) => {
              setJsonText(event.target.value);
              if (error) setError("");
            },
            "aria-describedby": "ups-json-hint",
            autoComplete: "off",
            spellCheck: false,
            placeholder: JSON_FORMAT_HINT
          }),
          h(
            "div",
            { className: "ups-actions" },
            h(ActionButton, { kit, variant: "tonal", type: "submit", disabled: busy }, "\u5BFC\u5165 JSON \u5230\u5185\u5B58")
          )
        )
      ),
      h(
        "div",
        { className: "ups-ai-box" },
        h(
          "div",
          { className: "ups-row" },
          h(
            "div",
            { className: "ups-enable-copy" },
            h("strong", null, "\u5141\u8BB8 AI \u8BFB\u53D6\u672C\u6B21\u5BFC\u5165\u5185\u5BB9"),
            h("span", { className: "ups-muted" }, "\u4EC5\u672C\u6B21\u4F1A\u8BDD\uFF1B\u9ED8\u8BA4\u5173\u95ED\u3002\u5173\u95ED\u65F6 AI \u67E5\u8BE2\u4E0D\u4F1A\u8FD4\u56DE\u4EFB\u4F55\u6761\u76EE\u6216\u7EDF\u8BA1\uFF0CAI \u65E0\u6CD5\u81EA\u884C\u5F00\u542F\u3002")
          ),
          h(
            "div",
            { className: "ups-switch-label" },
            h(ToggleSwitch, {
              kit,
              checked: aiAuthorized,
              disabled: busy || !hasData,
              onChange: handleAiToggle,
              label: "\u5141\u8BB8 AI \u8BFB\u53D6\u672C\u6B21\u5BFC\u5165\u5185\u5BB9\uFF08\u4EC5\u672C\u6B21\u4F1A\u8BDD\uFF09"
            }),
            h("span", { "aria-hidden": "true" }, aiAuthorized ? "\u5DF2\u6388\u6743" : "\u672A\u6388\u6743")
          )
        ),
        h(
          "span",
          { className: "ups-muted" },
          "\u91CD\u65B0\u5BFC\u5165\u3001\u6E05\u7A7A\u3001\u5173\u95ED\u5BFC\u5165\u3001\u9000\u51FA\u6216\u6362\u53F7\u4F1A\u81EA\u52A8\u64A4\u9500\u6388\u6743\u3002\u6388\u6743\u540E AI \u5DE5\u5177\u53EA\u8FD4\u56DE\u672C\u6B21\u5BFC\u5165\u7684\u53EA\u8BFB\u6761\u76EE\u3002"
        )
      ),
      h(
        "div",
        { className: "ups-snapshot-head" },
        h("p", { className: "ups-muted" }, snapshotSummary)
      ),
      hasData ? h(
        "div",
        { className: "ups-view" },
        h(
          "div",
          { className: "ups-filters", role: "group", "aria-label": "\u67E5\u770B\u7C7B\u522B" },
          CATEGORY_KEYS.map((key) => h("button", {
            key,
            type: "button",
            className: "ups-filter",
            "aria-pressed": view === key,
            onClick: () => setView(key)
          }, `${CATEGORY_LABELS[key]}\uFF08${counts[key] ?? 0}\uFF09`))
        ),
        visibleItems.length ? h(
          "ul",
          { className: "ups-list", role: "list" },
          visibleItems.map((item) => h(
            "li",
            { key: item.id, className: "ups-item" },
            h(
              "div",
              { className: "ups-item-head" },
              h("strong", { className: "ups-item-title" }, item.title),
              item.status ? h(StatusBadge, { kit, tone: "neutral" }, item.status) : null
            ),
            item.time ? h("span", { className: "ups-muted" }, item.time) : null,
            item.detail ? h("p", { className: "ups-item-detail" }, item.detail) : null
          ))
        ) : h("p", { className: "ups-muted ups-empty" }, `\u6682\u65E0\u5BFC\u5165\u7684${CATEGORY_LABELS[view]}\u5185\u5BB9\u3002`)
      ) : null,
      h(
        "p",
        { className: "ups-links" },
        h(ExternalLink, { kit, href: PORTAL_URL }, "\u6253\u5F00\u667A\u6167\u95E8\u6237\uFF08\u5B98\u65B9\uFF09"),
        h("span", { "aria-hidden": "true" }, "\xB7"),
        h("span", { className: "ups-muted" }, "\u672C\u63D2\u4EF6\u4E0D\u8BFB\u53D6\u767B\u5F55\u51ED\u636E\u3001\u4E0D\u8C03\u7528\u5B66\u6821\u63A5\u53E3\u3001\u4E0D\u5199\u5165\u78C1\u76D8")
      )
    )
  );
}
function StandaloneSection() {
  return h(
    "div",
    { className: "ups-standalone" },
    h(PersonalPortalCard, { active: true })
  );
}
var inject = ["slots"];
function apply(ctx) {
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
      if (!ui || typeof ui.registerServiceCard !== "function") return false;
      if (disposeCard) return true;
      if (disposeFallback) {
        try {
          disposeFallback();
        } catch {
        }
        disposeFallback = null;
      }
      const dispose = ui.registerServiceCard({
        id: "ustc-personal-services",
        pluginId: "dsh-ustc-personal-services",
        title: "\u4E2A\u4EBA\u95E8\u6237\uFF08\u53EA\u8BFB\u5BFC\u5165\uFF09",
        area: "main",
        order: 58,
        Component: PersonalPortalCard
      });
      disposeCard = typeof dispose === "function" ? dispose : () => {
      };
      clearTimer();
      return true;
    };
    const mountStandalone = () => {
      if (disposeCard || disposeFallback) return;
      if (typeof ctx?.slots?.inject !== "function" || typeof ctx.slots.register !== "function") return;
      try {
        const dispose = ctx.slots.inject("settings.section", () => ctx.slots.register({
          name: "settings.section",
          id: "ustc-personal-services",
          label: "\u4E2A\u4EBA\u95E8\u6237\uFF08\u53EA\u8BFB\u5BFC\u5165\uFF09",
          order: 80
        }, StandaloneSection));
        disposeFallback = typeof dispose === "function" ? dispose : () => {
        };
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
      }
      try {
        disposeFallback?.();
      } catch {
      }
      disposeCard = null;
      disposeFallback = null;
      removeStyles();
    };
  });
}

return module.exports;}});
