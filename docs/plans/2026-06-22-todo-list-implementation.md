# 实现计划：待办清单

日期：2026-06-22
Feature slug：`todo-list`
状态：草稿

## 输入文档

- 需求文档：`docs/requirements/2026-06-22-todo-list.md`
- 方案设计：`docs/plans/2026-06-22-todo-list-design.md`

## 实现策略

按业务场景拆成三个实现任务：先完成可独立测试的待办状态与本地持久化，再完成静态 UI 和交互，最后补齐验证脚本、反模式扫描和手动 QA 记录。实现遵循 TDD：先写 `tests/todo-store.test.mjs` 的失败用例，再实现 `src/todo-store.js`，最后接入 `src/app.js` 和页面。

## Decision Notes

| 决策 | 来源 | 原因 | 实现影响 |
| ---- | ---- | ---- | -------- |
| 使用静态 HTML、CSS、原生 JavaScript | 方案设计 | 当前项目无框架，目标是快速验证交付流程。 | 创建 `index.html`、`styles.css`、`src/app.js`，不引入 Vite/React。 |
| 业务逻辑集中在 `src/todo-store.js` | 方案设计 | 新增、完成、恢复、删除、筛选和统计需要脱离 DOM 测试。 | `app.js` 只调用 store API，测试直接覆盖 store。 |
| 本地存储统一经过 `storageAdapter` | 方案设计 / database 风险 | 避免 UI 绕过约定写入路径。 | 禁止在 `src/app.js` 中直接调用 `localStorage.setItem`。 |
| 存储失败不阻断当前会话 | 需求文档 | 用户仍应能继续操作。 | store 返回 `storageError`，UI 显示非阻断错误提示。 |

## 结构约束

- 入口文件职责：`src/app.js` 只负责 DOM 查询、事件绑定、调用 store、渲染状态。
- 新增行为挂载位置：新增待办命令必须先加到 `src/todo-store.js`，再由 `src/app.js` 调用。
- 领域逻辑所在模块：`src/todo-store.js`。
- 模块职责边界：`todo-store` 负责状态和持久化；`app` 负责交互和渲染；`styles.css` 负责视觉样式。
- 可测试性边界：核心业务逻辑通过 Node 内置测试直接调用 store，使用 fake storage，不依赖 DOM、网络或真实浏览器。
- 禁止修改或禁止膨胀的文件：禁止把业务规则写进 `index.html` 内联脚本；禁止在 `src/app.js` 中复制状态流转规则。
- 可接受的抽象：`createTodoStore`、`createMemoryStorage`、`createBrowserStorageAdapter`、小型渲染 helper。
- 不接受的实现方式：在入口层追加大型 if/else / switch、多个文件直接读写本地存储、使用零散 boolean 推导事项状态。

## 结构验收标准

- 入口文件只负责 DOM 查询、事件绑定、调用 store 和渲染状态。
- 新增业务行为必须先进入 `src/todo-store.js`，再由入口层调用。
- 领域状态流转、标题校验、筛选、统计和持久化错误处理不得复制到 UI 层。
- 本地存储写入路径必须集中在 storage adapter。
- 不允许出现大型 if/else / switch 分支堆叠或重复状态读取逻辑。

## 模块内聚与可测试性验收标准

- `src/todo-store.js` 可以用一句话说明职责：管理待办事项状态、筛选、统计和本地持久化。
- `src/app.js` 可以用一句话说明职责：把用户操作映射为 store 调用并渲染返回状态。
- 核心业务规则必须通过 Node 测试脱离 DOM 和真实浏览器验证。
- UI 展示、业务规则、数据转换和 IO 副作用必须分离。
- 测试使用 fake storage 覆盖本地存储成功和失败路径。

## 代码规则约束

- 状态机：事项状态为 `active`、`completed`、`deleted`；列表派生状态为 `empty`；存储错误用 `storageError` 表示。测试覆盖合法和非法流转。
- 可信边界：用户输入和本地存储都不可信；标题必须 trim，读取存储时必须校验数组和字段类型。
- 副作用：本地存储读写只允许出现在 `storageAdapter`；render、selector、formatter 不允许写入。
- 幂等性：无 webhook/支付/外部事件；删除不存在事项和重复完成已完成事项应保持当前状态。
- 错误处理：空标题返回 validation error；存储异常返回非阻断 `storageError`；UI 展示错误文本。
- 数据访问：不创建表、字段、RLS、索引或事务；本地持久化 key 为 `todo-list:v1`。
- 性能：MVP 使用整表重渲染；列表规模预期较小，不引入虚拟列表。
- 测试追踪：每个验收场景映射到自动化测试或手动 QA。
- 抽象：只抽出 store 和 storage adapter，不引入状态库或框架。
- 模块内聚：业务规则、IO、副作用、UI 展示、数据转换分别放在对应模块。
- 可测试性：store API 有明确输入输出，测试注入 fake storage。
- 配置和密钥：不新增 env var、密钥或外部配置。
- 兼容和回滚：本地存储 key 版本化；移除新增文件即可回滚功能。

## Forbidden Patterns

- 禁止在 `src/app.js` 中直接调用本地存储写入 API。验证：`npm run verify:todo-list` 会扫描该模式。
- 禁止在 `index.html` 中写内联业务脚本。验证：`npm run verify:todo-list` 会扫描该模式。
- 禁止绕过约定的数据写入路径。验证：`npm run verify:todo-list` 会确认本地持久化写入由 `src/todo-store.js` 持有。
- 禁止引入前端框架或构建工具。验证：review `package.json` 不新增 `react`、`vite`、`vue`、`svelte`。
- 禁止用多个 boolean 表示事项完成/删除状态。验证：测试和 review 确认事项使用单一 `status` 字段。

## Machine Verification

| 验证目标 | 命令 | 预期结果 |
| -------- | ---- | -------- |
| 单元测试 | `npm test` | exit 0，所有 `todo-store` 测试通过 |
| AI Delivery audit | `npx ai-delivery audit todo-list` | exit 0，无阻断 finding |
| 反模式和文件存在性扫描 | `npm run verify:todo-list` | exit 0，测试、禁止模式和必要文件检查通过 |

## Consistency Check

- [x] 需求文档、方案设计和实现计划中的文件路径、编号、字段名一致。
- [x] 方案设计中的 Decision Notes 已反映到实现策略和 Task 中。
- [x] 需求中的开放问题已在方案设计中闭环，未闭环项已标记为阻塞或非阻塞。
- [x] 每个 Forbidden Pattern 都有对应的机器验证或 review 检查。
- [x] 每个验收场景都能追踪到 Task、测试或手动 QA。
- [x] 跨仓库或跨服务改动已明确仓库、路径、验证命令和回滚方式。

## 任务拆分

### Task 1：待办状态与本地持久化

#### 业务场景

覆盖正常路径、完成和恢复、删除事项、空状态、失败状态。

#### 范围内

- 创建 `src/todo-store.js`。
- 创建 `tests/todo-store.test.mjs`。
- 实现新增、完成、恢复、删除、筛选、统计、本地存储读取和写入错误处理。

#### 范围外

- 不创建 UI。
- 不接入真实数据库或后端 API。

#### 预计影响文件

- `src/todo-store.js`
- `tests/todo-store.test.mjs`
- `package.json`

#### 结构验收标准

- [x] 入口文件没有新增业务逻辑。
- [x] 新增行为通过 `todo-store` API 接入。
- [x] 领域逻辑位于方案设计指定的模块。
- [x] 没有新增大型 if/else / switch 分支堆叠。
- [x] 重复的上下文读取、错误处理、输出拼接已抽成 helper。

#### 模块内聚与可测试性验收标准

- [x] 每个新增或修改模块只有一个主要职责，可以用一句话说明。
- [x] 业务规则、IO、副作用、UI 展示、数据转换没有揉在同一个函数里。
- [x] 核心业务逻辑可以脱离 UI / CLI / API handler / 真实网络单独测试。
- [x] 复杂流程被拆成可命名、可测试的小函数，而不是一个长函数串到底。
- [x] 测试不需要大量 mock 框架细节才能覆盖业务规则。
- [x] 新增代码有清晰输入输出，避免依赖隐式全局状态。
- [x] 状态没有用零散 boolean 互相推导，适用时使用显式状态模型。
- [x] 敏感判断没有放在前端或不可信输入上。
- [x] 副作用没有出现在 render / formatter / parser / selector 中。
- [x] 适用时已实现幂等和重复事件处理。
- [x] 错误路径有用户反馈、日志或监控、重试或降级策略。
- [x] 高频更新没有造成不必要的大范围 rerender。

#### 验收标准

- Planned：空标题不会创建事项。
- Planned：新事项默认 `active`。
- Planned：`active` 可变为 `completed`，`completed` 可恢复为 `active`。
- Planned：删除后事项不再出现在任一筛选结果中。
- Planned：存储读取或写入失败时，当前会话状态仍可继续更新并返回 `storageError`。

#### 测试

- Planned：单元测试运行 `node --test tests/todo-store.test.mjs`。
- Planned：集成测试不适用，当前任务无 UI。
- Planned：手动 QA 不适用，当前任务无 UI。

### Task 2：静态页面与交互渲染

#### 业务场景

覆盖正常路径、完成和恢复、删除事项、空状态、权限边界。

#### 范围内

- 创建 `index.html`、`styles.css`、`src/app.js`。
- 接入 `todo-store`，实现新增、筛选、完成、恢复、删除和错误提示。
- 使用文本节点或 `textContent` 渲染用户输入。

#### 范围外

- 不引入前端框架。
- 不做跨设备同步。
- 不做生产部署配置。

#### 预计影响文件

- `index.html`
- `styles.css`
- `src/app.js`
- `src/todo-store.js`

#### 结构验收标准

- [x] 入口文件只做 DOM 事件和渲染。
- [x] 新增行为通过 `todo-store` API 接入。
- [x] 领域逻辑不复制到 `app.js`。
- [x] 没有新增大型 if/else / switch 分支堆叠。
- [x] 错误提示和渲染 helper 集中处理。

#### 模块内聚与可测试性验收标准

- [x] UI、业务规则、存储 IO 分离。
- [x] `app.js` 可以通过手动 QA 验证，核心规则仍由 Task 1 单测覆盖。
- [x] 用户输入不通过 HTML 字符串插入。
- [x] 筛选只改变视图，不改变 store 数据。

#### 验收标准

- Planned：页面首次打开无事项时展示空状态。
- Planned：输入 `Buy milk` 并提交后出现一条未完成事项。
- Planned：点击完成后事项进入已完成筛选，点击恢复后回到未完成筛选。
- Planned：点击删除后刷新页面仍不出现该事项。
- Planned：当前浏览器数据不与另一个浏览器或设备共享。

#### 测试

- Planned：单元测试运行 `npm test`。
- Planned：不新增自动化浏览器测试。
- Planned：手动 QA 通过浏览器打开 `index.html`，执行新增、筛选、完成、恢复、删除、刷新验证。

### Task 3：验证脚本、反模式扫描和交付证据

#### 业务场景

覆盖失败状态、权限边界和上线门禁。

#### 范围内

- 修改 `package.json`，增加 `test` 和 `verify:todo-list`。
- 运行并记录机器验证结果。
- 运行 AI Delivery verify/ship/readiness。

#### 范围外

- 不创建 CI workflow。
- 不发布到远程环境。

#### 预计影响文件

- `package.json`
- `docs/ai-delivery/runs/*`

#### 结构验收标准

- [x] 验证命令不改变应用业务逻辑。
- [x] 反模式扫描覆盖数据写入路径和内联脚本。
- [x] AI Delivery artifact 写入 `docs/ai-delivery/runs/`。

#### 模块内聚与可测试性验收标准

- [x] 验证命令可重复运行。
- [x] 机器验证覆盖核心业务规则和禁止模式。
- [x] 手动 QA 覆盖浏览器交互。

#### 验收标准

- Planned：`npm test` 通过。
- Planned：Forbidden pattern scan 通过。
- Planned：`npx ai-delivery verify todo-list --write` 通过并写入 artifact。
- Planned：`npx ai-delivery ship todo-list` 通过。
- Planned：`npx ai-delivery readiness todo-list` 输出可上线摘要。

#### 测试

- Planned：单元测试运行 `npm test`。
- Planned：集成测试运行 `npm run verify:todo-list`。
- Planned：手动 QA 记录浏览器验证结果。

## 业务追踪矩阵

| 业务场景 | 实现位置 | 测试 / 验证 | 状态 |
| -------- | -------- | ----------- | ---- |
| 正常路径 | `src/todo-store.js`、`src/app.js` | `tests/todo-store.test.mjs` + 手动 QA | Planned |
| 完成和恢复 | `src/todo-store.js`、`src/app.js` | `tests/todo-store.test.mjs` + 手动 QA | Planned |
| 删除事项 | `src/todo-store.js`、`src/app.js` | `tests/todo-store.test.mjs` + 手动 QA | Planned |
| 空状态 | `src/todo-store.js`、`src/app.js` | `tests/todo-store.test.mjs` + 手动 QA | Planned |
| 失败状态 | `src/todo-store.js`、`src/app.js` | fake storage 单测 + 手动 QA | Planned |
| 权限边界 | `docs/requirements/2026-06-22-todo-list.md`、`src/todo-store.js` | 手动 QA：不同浏览器不共享本地事项 | Planned |

## Final Verification Required

- Typecheck：不适用，本项目使用原生 JavaScript，无 TypeScript 配置。
- Unit / integration tests：`npm test`
- Forbidden pattern scan：`npm run verify:todo-list`
- File existence / path scan：`npm run verify:todo-list`
- Manual QA（如涉及 UI）：打开 `index.html`，验证新增、完成、恢复、删除、筛选、刷新保留和空状态。
- AI Delivery verify：`npx ai-delivery verify todo-list --write`
- 验证结果必须在实现完成回复或 run artifact 中贴出，不允许只写“已完成”。

## 完成定义

- [x] 每个验收场景都有对应实现和验证方式。
- [x] 每个验收场景都有自动化测试或明确的手动 QA 记录。
- [x] 业务边界和权限边界与方案设计一致。
- [x] 代码结构边界与方案设计一致，没有入口变胖或架构漂移。
- [x] loading、空态、错误态、权限态已覆盖。
- Planned：测试通过。
- Planned：Review 中没有未解决的 Critical 或 Important 问题。
