# 方案设计：React Native 待办清单

日期：2026-06-22
Feature slug：`todo-list-react-native`
状态：草稿

## 背景

已完成的 `todo-list` feature 被实现为 Web 静态页面，但真实产品目标是 React Native 移动端 App。本方案将交付目标明确修正为 React Native + Expo + AsyncStorage，避免继续沿用 `index.html`、DOM 事件和浏览器 localStorage 的 Web 方案。

## 推荐方案

创建一个 Expo 管理的 React Native App。入口使用 `App.tsx`，UI 由 React Native 组件组成；业务状态和状态流转放在 `src/features/todos/todoStore.ts`；持久化通过 `src/features/todos/asyncStorageTodoRepository.ts` 封装 AsyncStorage；组件通过 `useTodosController` hook 读取状态和触发命令。

数据写入路径固定为：UI 事件 -> controller hook -> todo store/service -> AsyncStorage repository。UI 组件不得直接调用 AsyncStorage，也不得复制标题校验、状态流转、筛选和错误处理规则。

## Open Questions Resolution

| 需求中的开放问题 | 处理结论 | 是否阻塞开发 |
| ---------------- | -------- | ------------ |
| 本需求明确排除 Web 静态页面；现有 `index.html` 交付不能作为本 feature 的验收结果。 | Resolved：本方案以 Expo React Native App 为唯一产品入口；Web 文件只作为历史交付保留，不计入本 feature 验收。 | No |
| `database / 数据写入` 风险标签在本 feature 中指 AsyncStorage 本地持久化写入，不涉及远程数据库、RLS 或 migration。 | Resolved：数据访问层为 AsyncStorage repository，无表、字段、RLS、索引、事务或 migration。 | No |
| `frontend-performance` 风险标签用于约束移动端列表渲染和状态更新；MVP 不要求虚拟列表，但方案阶段必须说明列表规模假设。 | Resolved：MVP 假设单设备本地列表在 200 条以内，使用 `FlatList` 和稳定 `keyExtractor`；不使用 index 作为 key。 | No |
| Expo 是本 feature 的默认运行方式；如果后续要求 bare React Native，需要作为新约束重新评估。 | Resolved：本方案采用 Expo managed workflow；bare React Native 不在范围内。 | No |
| 若后续要求跨设备同步，需要新增后端 API、身份系统、权限模型和远程数据一致性设计，不能沿用本本地 MVP 可信边界。 | Deferred：跨设备同步是后续新 feature，不阻塞本地 MVP。 | No |

## Decision Notes

| 决策 | 原因 | 影响 |
| ---- | ---- | ---- |
| 使用 Expo managed workflow | 需求明确要求 Expo，且它能最快验证 iOS/Android 本地运行。 | 实现计划需要包含 Expo 启动和 iOS/Android 验收命令。 |
| 使用 React Native + TypeScript | 移动端状态和组件边界需要明确类型。 | 新增 `.tsx` / `.ts` 文件，测试覆盖 domain 层。 |
| 使用 AsyncStorage repository | 本地持久化是需求核心，必须隔离 IO 副作用。 | UI 和 hook 不直接调用 AsyncStorage。 |
| 使用 `FlatList` 渲染待办列表 | 移动端列表渲染需要稳定 key 和可控 rerender 范围。 | 禁止使用数组 index 作为 key；筛选结果由 selector 派生。 |
| 不复用 Web DOM 代码 | 旧实现的平台假设错误。 | `index.html`、`src/app.js`、浏览器 localStorage 不作为本 feature 实现来源。 |

## 分层边界

- UI：`App.tsx` 和 `src/features/todos/TodoScreen.tsx`，只负责 React Native 组件、样式、输入框、按钮、列表和错误提示。
- Hooks：`src/features/todos/useTodosController.ts`，负责连接 UI 与 domain/service，暴露命令和派生状态。
- Services / clients：`src/features/todos/todoStore.ts` 管理标题校验、状态流转、筛选和统计；`asyncStorageTodoRepository.ts` 管理 AsyncStorage 读写。
- Edge functions / API：不适用，本 feature 不接入后端。
- Database / RLS：不适用远程数据库；本地数据写入仅通过 AsyncStorage repository。

## 代码结构边界

- 入口层：`App.tsx`，只负责挂载 `TodoScreen` 和基础 SafeArea/StatusBar 容器。
- 分发 / handler 层：`useTodosController.ts`，只负责把 UI action 映射为 store/service 调用。
- 领域逻辑层：`todoStore.ts`，只负责待办事项状态、标题校验、筛选、统计和错误状态建模。
- 数据访问层：`asyncStorageTodoRepository.ts`，只负责序列化、反序列化和 AsyncStorage 读写。
- 禁止放入入口层的逻辑：标题校验、状态流转、筛选规则、统计计算、AsyncStorage 调用、错误恢复策略。
- 新增行为的注册方式：当前不需要 registry；新增命令时先扩展 domain store 的显式函数，再由 controller 暴露。
- 需要避免的结构漂移：入口变胖、组件内分支堆叠、多个组件重复读取持久化、UI 直接写 AsyncStorage、列表 key 使用 index。

## 模块内聚与可测试性

- 主要模块及职责：`TodoScreen` 展示移动端界面；`useTodosController` 管理 UI action；`todoStore` 管理业务规则；`asyncStorageTodoRepository` 管理本地 IO。
- 核心业务逻辑测试方式：直接测试 `todoStore` 的纯函数和 service 行为，使用 fake repository 模拟 AsyncStorage 成功和失败。
- 纯函数 / service / adapter 切分：标题规范化、状态流转、筛选和统计保持纯计算；AsyncStorage repository 允许 IO。
- 隐式依赖：domain 层不依赖全局时间、网络、环境变量或 AsyncStorage；ID 和 repository 在测试中可注入。
- 不拆分的理由：MVP 只有单屏待办清单，不引入全局状态库、导航栈或后端 client；上述模块足够表达边界。

## 数据流

1. App 启动，`App.tsx` 挂载 `TodoScreen`。
2. `useTodosController` 调用 repository 读取 AsyncStorage 中的待办列表。
3. repository 解析数据并交给 `todoStore` 校验；非法记录被丢弃或触发非阻断错误状态。
4. 用户新增、完成、恢复、删除待办时，UI 调用 controller 暴露的命令。
5. controller 调用 `todoStore` 生成下一状态，再调用 repository 保存。
6. 保存成功后 UI 渲染最新列表；保存失败时保留内存状态并显示非阻断错误。
7. 筛选状态保存在 controller/UI 层，筛选结果由 selector 派生，不修改原始数据。

## 状态与实时行为

- 可信来源：App 内存中的 domain 状态；AsyncStorage 只作为启动恢复和持久化来源，不作为跨设备可信来源。
- 缓存行为：App 运行期间以内存状态为准，每次变更后尝试写入 AsyncStorage。
- Realtime / webhook 行为：不适用。
- 刷新或失效策略：App 重启时重新从 AsyncStorage 加载；没有远程失效机制。
- 状态模型：`empty`、`active`、`completed`、`deleted`、`storage-error`。
- 合法流转：`empty -> active`；`active -> completed/deleted`；`completed -> active/deleted`；任意读写失败可附加 `storage-error`。
- 非法流转：空标题不可创建 `active`；`deleted` 不可恢复；筛选不可改变待办状态。
- 高频状态影响：无实时订阅和轮询；用户操作触发局部列表 rerender。使用 `FlatList`、稳定 `keyExtractor` 和必要的 `useMemo` 派生筛选结果。

## 代码规则适用性

| 规则 | 适用 / 不适用 | 原因 | 约束或决策 |
| ---- | ------------- | ---- | ---------- |
| 状态机规则 | 适用 | 待办存在多个业务状态。 | domain 层集中定义状态枚举和合法流转。 |
| 可信边界规则 | 适用 | 用户输入和 AsyncStorage 内容都不可信。 | 输入 trim；读取时校验数据结构。 |
| 副作用规则 | 适用 | AsyncStorage 读写是副作用。 | 只允许 repository 访问 AsyncStorage。 |
| 幂等性规则 | 不适用 | 无 webhook、支付、外部事件。 | 删除不存在事项返回当前状态，不阻断 UI。 |
| 错误处理规则 | 适用 | AsyncStorage 可能失败。 | UI 展示非阻断错误，当前会话继续可用。 |
| 数据访问规则 | 适用 | 有本地持久化写入。 | 写入路径固定为 repository；无 RLS/migration。 |
| 性能规则 | 适用 | 移动端列表渲染和状态更新需可控。 | 使用 `FlatList`，禁止 index key，避免 Context 承载高频状态。 |
| 测试追踪规则 | 适用 | 每个验收场景需映射测试或手动 QA。 | 实现计划必须包含业务追踪矩阵。 |
| 抽象规则 | 适用 | 需要隔离 domain 与 IO。 | 只抽 store、controller、repository，不引入过度架构。 |
| 模块内聚规则 | 适用 | 防止 UI 组件承担业务规则。 | UI、controller、domain、repository 分层。 |
| 可测试性规则 | 适用 | 核心逻辑应脱离 React Native 运行时测试。 | domain 测试使用 fake repository。 |
| 配置和密钥规则 | 不适用 | 无 env var、密钥或外部服务。 | 不新增配置。 |
| 兼容和回滚规则 | 适用 | 本地存储格式可能变化。 | 使用版本化 storage key；解析失败降级为空列表。 |

## 失败模式

| 失败情况 | 用户影响 | 处理方式 |
| -------- | -------- | -------- |
| AsyncStorage 读取失败 | App 无法恢复历史待办 | 以空列表启动，显示非阻断错误提示。 |
| AsyncStorage 写入失败 | 当前变更可能无法在重启后保留 | 内存状态继续更新，显示非阻断错误提示。 |
| 用户提交空标题 | 不应创建无意义事项 | 阻止新增，提示标题不能为空，输入框保持可编辑。 |
| 持久化数据格式非法 | 历史数据不可用 | 丢弃非法记录或降级为空列表，提示本地数据读取异常。 |
| iOS 或 Android Expo 启动失败 | 无法完成平台验收 | 实现计划必须包含 Expo doctor/start 验证和阻塞处理。 |

## 权限与安全

- 本 feature 不提供账号隔离、角色权限或服务端鉴权。
- AsyncStorage 内容不视为安全存储，不保存敏感信息。
- 用户输入作为文本渲染，不进入 HTML/DOM。
- 设备隔离由移动操作系统和 App 沙盒提供；需求不承诺跨设备同步或共享。

## 备选方案

| 方案 | 决策 | 原因 |
| ---- | ---- | ---- |
| Expo managed React Native + AsyncStorage | Accepted | 满足需求约束，最适合快速验证 iOS/Android。 |
| bare React Native CLI | Rejected | 超出当前需求，增加原生工程维护成本。 |
| 继续 Web 静态页面 | Rejected | 与真实目标冲突，不能作为本 feature 验收。 |
| 后端 API + 远程数据库 | Rejected | 需求排除后端账号体系和跨设备同步。 |

## 评审决策记录

| 日期 | 决策 | 原因 | 影响 |
| ---- | ---- | ---- | ---- |
| 2026-06-22 | 以 Expo React Native App 作为唯一交付目标 | 修正上一版 Web 静态页面偏差。 | 后续实现计划不得以 `index.html` 或 DOM 入口作为验收。 |

## Consistency Check

- [x] 需求文档中的文件路径、编号、字段名和方案设计一致。
- [x] 需求中的开放问题已在 Open Questions Resolution 中闭环。
- [x] 如方案修正了需求假设，已在 Decision Notes 中记录原因和影响。
- [x] 权限、可信边界、数据读写路径与风险标签一致。
- [x] 方案没有引入范围外功能。

## 方案评审清单

- [x] 业务规则放在正确的层。
- [x] 前端没有成为敏感决策的可信来源。
- [x] 数据流有清晰的唯一可信来源。
- [x] 权限检查是明确的。
- [x] 失败模式已处理。
- [x] 复用了现有项目模式。
- [x] 入口层、handler 层和领域逻辑层边界已明确。
- [x] 没有计划在入口文件中继续堆业务逻辑或大型 if/else / switch 分支。
- [x] 如存在多命令、多类型、多策略分发，已明确 registry / handler map / strategy 等扩展方式。
- [x] 每个主要模块只有一个主要职责，可以用一句话说明。
- [x] 业务规则、IO、副作用、UI 展示、数据转换没有揉在同一个函数里。
- [x] 核心业务逻辑可以脱离 UI / CLI / API handler / 真实网络单独测试。
- [x] 复杂流程已拆成可命名、可测试的小函数，而不是一个长函数串到底。
- [x] 新增代码有清晰输入输出，避免依赖隐式全局状态。
- [x] 如存在 3 个以上业务状态，状态模型和合法流转已明确。
- [x] 敏感判断没有依赖前端、URL、localStorage、客户端参数或 webhook payload 原文。
- [x] 副作用边界已明确，render / formatter / parser / selector 不触发写入、请求、导航或全局状态修改。
- [x] 涉及 webhook、支付、KYC、合约事件或数据库写入时，幂等键和重复事件处理已明确。
- [x] 错误处理包含用户反馈、日志或监控、重试或降级策略。
- [x] 每个验收场景都有对应测试或手动 QA 方式。
