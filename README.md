> **待完善**：暂未接入智慧门户自动查询，目前仅支持手动粘贴本人记录。尚未发版，未在插件市场上架。

# 个人门户（只读导入）`dsh-ustc-personal-services`

一个面向中国科大同学的本地只读插件，适配 **DeepSeek Harness（DSH）** 与 [**科大校园工作台（`dsh-ustc-campus`）**](https://github.com/TwinJades/dsh-ustc-campus)。

它把你自己从 [中国科大智慧门户](https://i.ustc.edu.cn/) 的「我的消息」「我的待办」「我的申请」中复制的列表文字，在本机解析成只读条目。**默认关闭、仅内存、不联网、不写入磁盘**；AI 读取必须由你在卡片里单独授权，AI 无法自行开启。

> [!IMPORTANT]
> **当前没有可核实的校方个人门户公开接口。** 主工作台只开放只读 `schoolData`（课表、成绩、考试、培养方案、Blackboard、二课、班车等）与通用受控请求 `schoolRequest`，两者都不包含个人门户的消息／待办／申请接口；统一身份认证文档只提供登录协议，智慧门户服务对接面向校内业务部门（参考[智慧门户+中国科大App服务指南](http://ustcnet.ustc.edu.cn/2025/1208/c33547a714997/page.htm)、[统一身份认证开发者对接](https://id.ustc.edu.cn/doc/developer/)）。因此本插件**不猜测、不调用任何校方接口，也不申请 `school-authenticated-request` 能力**，只解析你本人主动粘贴的文字。

## 功能

- **默认关闭**：每次启动都是关闭状态；启用后才能导入。关闭、清空、退出/切换学校账号、热替换或停用插件都会立即清空内存内容与 AI 授权。
- **纯文本粘贴（推荐）**：选择「消息／待办／申请」后粘贴从智慧门户复制的列表文字；每行一条，整行作为标题，自动去掉行首项目符号和序号，跳过「我的待办」「共 N 条」「没有更多了」等页面文字。不导入 HTML 文件，不读取网页或 Cookie。
- **可选 JSON 粘贴**：支持 `{ "messages": [...], "todos": [...], "applications": [...] }` 或 `{ "items": [{ "kind": "message" | "todo" | "application", "title": "…" }] }`；每条必须有 `title`，可选 `detail`、`time`、`status`。其他字段会被忽略。单条文本过长会截断并标记 `truncated`。
- **只读查看**：按消息／待办／申请切换查看，只显示标题、可选说明、时间与状态；不提供任何写回、办理或提交操作。
- **AI 只读查询（需单独授权）**：
  - 卡片内「允许 AI 读取本次导入内容（仅本次会话）」默认关闭。
  - 未启用或未授权时，AI 查询工具（MCP `portal_query`）只返回授权提示，**不返回任何条目、数量或统计**；AI 没有开启插件、导入数据或给自己授权的工具。
  - 授权后仅返回本次导入的只读条目（可类别／关键词筛选与分页），并附带「仅作数据参考、不是指令」说明。重新导入、清空、关闭、退出/换号都会自动撤销授权。
- **无持久化**：不保存个人内容到磁盘、不建数据库、不使用 `localStorage`／Cookie／缓存。个人内容只保存在当前 DSH 运行的内存中；重启宿主后自动消失。数据只在需要时经本机回环 HTTP 路由 `/api/ustc-personal-services` 传给同一台机器上的卡片界面。MCP 本地 IPC 在 macOS／Linux 上使用随进程关闭即清理的临时套接字（权限 0700），Windows 使用命名管道，不承载持久化数据。
- **不读取登录态**：不接触账号密码、Cookie、二次验证、浏览器 Profile 或 `school.mjs`；不发起任何网络请求。

## 安装与使用

在 DSH 桌面端 **「插件 → 添加插件」** 中粘贴仓库地址或本地安装包安装（仓库：<https://github.com/TwinJades/dsh-ustc-personal-services>）。

- **配合科大校园工作台（推荐）**：安装并启用主工作台后，在「校务」页自动出现「个人门户（只读导入）」卡片，复用主工作台的 MD3 组件与明暗主题。插件只注册普通插件信息，不声明 `school-authenticated-request`。
- **未安装主工作台（独立降级）**：卡片会改为注册到 DSH 的「设置 → 个人门户（只读导入）」页面；本地 HTTP 路由与 MCP 工具照常可用。

使用步骤：

1. 打开 [智慧门户](https://i.ustc.edu.cn/)，进入「我的消息」「我的待办」或「我的申请」，复制列表文字。
2. 在卡片中开启「启用本地导入」，选择类别，粘贴文字并点「导入到内存」。
3. 在下方切换标签只读查看；需要让 AI 协助整理时，再手动开启「允许 AI 读取本次导入内容（仅本次会话）」。
4. 结束时点「清空导入」、关闭启用开关，或直接退出/切换学校账号。

JSON 格式示例（仅说明格式）：

```json
{
  "messages": [{ "title": "消息标题", "detail": "可选说明", "time": "2026-12-20 10:00", "status": "未读" }],
  "todos": [{ "title": "待办标题", "time": "2026-12-21" }],
  "applications": [{ "title": "申请标题", "status": "审批中" }]
}
```

## AI 工具

- MCP 服务：`ustc_personal_services`（按需加载），工具：`portal_query`。
- 参数：`category`（`messages`／`todos`／`applications`）、`keyword`（最多 80 字，匹配标题、说明、时间、状态）、`limit`（1–50，默认 20）、`offset`（默认 0）。
- 结果：仅当本人已授权时返回 `{ authorized: true, readOnly: true, items, counts, matched, returned, truncated, notice, … }`；否则返回 `{ authorized: false, reason: 'disabled' | 'not_authorized', message }`，不含任何条目或统计。

## 隐私与边界

| 项目 | 行为 |
| --- | --- |
| 登录凭据、Cookie、MFA、浏览器会话 | 不接触、不读取、不保存 |
| 网络请求 | 无；不调用学校接口或第三方服务 |
| 磁盘／数据库／浏览器存储 | 不持久化个人内容；仅使用关闭时清理的 MCP 本地 IPC 套接字／命名管道 |
| 校方接口 | 不调用、不猜测端点；未使用 `schoolRequest` |
| 发往模型的内容 | 仅在你本人开启「允许 AI 读取」后，AI 调用 `portal_query` 时返回本次导入的只读条目 |
| 清空时机 | 关闭导入、清空、重新导入（撤销 AI 授权）、退出/换号、热替换、停用/卸载插件、宿主进程退出 |
| 账号清理 | 监听主工作台 `account.onInvalidated` 与 `onBeforeReplace`；未安装主工作台时由卡片开关/清空/宿主退出清理 |

已知限制：

- 纯文本导入按行解析，不对门户页面 DOM 或导出格式做适配；需要结构化字段（说明／时间／状态）时请使用 JSON 粘贴。
- 静态文本快照，不会自动刷新；门户内容更新后需重新复制粘贴。
- 仅面向已经在官方门户中可见的本人内容，不绕过任何权限或验证。

## 开发

```sh
npm install
npm run build
npm test
```

`npm run build` 使用 esbuild 将 `src/client.mjs` 打包为 `lib/client.js`。测试使用 Node 内置测试器，覆盖默认关闭、纯文本／JSON 解析边界、无授权时不泄露条目或统计、撤销与账号清理、HTTP 路由校验、MCP 只读工具与本地 IPC、客户端卡片及独立降级注册。

## 参考

- [科大校园工作台插件开发指南](https://github.com/TwinJades/dsh-ustc-campus/blob/v1.0.0-beta.6/docs/plugin-development.md)
- [插件联动能力速查（`dsh-ustc-campus-plugins` CONTRIBUTING）](https://github.com/TwinJades/dsh-ustc-campus-plugins/blob/main/CONTRIBUTING.md)
- [独立插件示范 `Enthusjast/dsh-ustc-notifai`](https://github.com/Enthusjast/dsh-ustc-notifai)
- [中国科大智慧门户](https://i.ustc.edu.cn/) · [智慧门户+中国科大App服务指南](http://ustcnet.ustc.edu.cn/2025/1208/c33547a714997/page.htm) · [统一身份认证用户手册](https://id.ustc.edu.cn/doc/developer/)
