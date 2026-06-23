# 实现计划：React Native 待办清单

日期：2026-06-22
Feature slug：`todo-list-react-native`
状态：草稿

## 输入文档

- 需求文档：`docs/requirements/2026-06-22-todo-list-react-native.md`
- 方案设计：`docs/plans/2026-06-22-todo-list-react-native-design.md`

## 实现策略

按移动端交付顺序拆分任务：先建立 Expo + React Native + TypeScript 基线，再以 TDD 完成 domain store 和 AsyncStorage repository，随后接入 React Native UI，最后补齐验证脚本、反模式扫描和 iOS/Android 手动验收记录。实现不得复用 `index.html`、DOM 事件或浏览器 localStorage 作为产品入口。

## Decision Notes

| 决策 | 来源 | 原因 | 实现影响 |
| ---- | ---- | ---- | -------- |
| 使用 Expo managed workflow | 方案设计 | 需求明确要求 Expo，并需要 iOS/Android 快速运行验证。 | 新增 Expo 配置、`App.tsx`、Expo scripts 和平台验收命令。 |
| 使用 React Native + TypeScript | 方案设计 | 移动端组件和 domain 状态需要清晰类型边界。 | 新增 `.tsx` / `.ts` 文件，类型检查必须进入验证。 |
| 使用 AsyncStorage repository | 方案设计 / database 风险 | 本地写入必须隔离 IO 副作用。 | UI 和 hook 禁止直接调用 AsyncStorage。 |
| 使用 `FlatList` 渲染列表 | 方案设计 / frontend-performance 风险 | 移动端列表需要稳定 key 和可控 rerender。 | 禁止 index key；筛选结果通过 memoized selector 派生。 |
| 不复用 Web 静态页面 | 需求与方案 | 上一版偏差来自错误平台假设。 | `index.html`、`src/app.js`、Web localStorage 不参与本 feature 验收。 |

## 结构约束

- 入口文件职责：`App.tsx` 只负责挂载 `TodoScreen`、SafeArea/StatusBar 和顶层主题容器。
- 新增行为挂载位置：新增待办命令先进入 `src/features/todos/todoStore.ts`，再由 `useTodosController.ts` 暴露给 UI。
- 领域逻辑所在模块：`src/features/todos/todoStore.ts`。
- 模块职责边界：`TodoScreen` 展示移动端 UI；`useTodosController` 连接 UI 与 domain；`todoStore` 处理业务规则；`asyncStorageTodoRepository` 处理本地 IO。
- 可测试性边界：domain store 使用 Node/Jest 单测和 fake repository 验证；UI 可用 React Native Testing Library 或手动 Expo QA 验证。
- 禁止修改或禁止膨胀的文件：禁止把业务规则写进 `App.tsx`；禁止在 `TodoScreen.tsx` 中直接调用 AsyncStorage；禁止把旧 Web `index.html` 当作本 feature 入口。
- 可接受的抽象：`Todo` 类型、`TodoStatus` 枚举、`TodoRepository` 接口、controller hook、selector/helper。
- 不接受的实现方式：入口层大型 if/else 或 switch、多个组件重复读写持久化、列表 index key、Context Provider 承载高频变化状态、直接复用 DOM API。

## 结构验收标准

- `App.tsx` 只挂载屏幕和基础容器，不包含标题校验、状态流转、筛选或持久化逻辑。
- 所有 AsyncStorage 访问集中在 `src/features/todos/asyncStorageTodoRepository.ts`。
- 状态流转集中在 `src/features/todos/todoStore.ts`。
- `TodoScreen.tsx` 不直接依赖 AsyncStorage，不使用 DOM API，不复用 `index.html`。
- 列表渲染使用稳定待办 id 作为 key，不使用数组 index。

## 模块内聚与可测试性验收标准

- 每个新增模块只有一个主要职责，可以用一句话说明。
- 业务规则、IO、副作用、UI 展示、数据转换分离。
- 核心业务逻辑可以脱离 React Native runtime 和真实 AsyncStorage 单独测试。
- AsyncStorage 成功、读取失败、写入失败路径都有测试或手动 QA。
- 高频 UI 状态不会放入全局 Context Provider。

## 代码规则约束

- 状态机：状态为 `empty`、`active`、`completed`、`deleted`、`storage-error`；测试覆盖合法和非法流转。
- 可信边界：用户输入和 AsyncStorage 内容都不可信；标题必须 trim，读取数据必须校验结构。
- 副作用：AsyncStorage 读写只允许在 repository；render、selector、formatter 不触发写入。
- 幂等性：无 webhook、支付或外部事件；删除不存在事项和重复完成已完成事项保持当前状态。
- 错误处理：空标题提示用户；读取/保存失败显示非阻断错误；当前会话继续可用。
- 数据访问：无远程表、字段、RLS、索引、事务或 migration；本地 storage key 版本化。
- 性能：使用 `FlatList`；禁止 index key；筛选结果用 memoized selector；MVP 列表规模按 200 条以内设计。
- 测试追踪：每个验收场景映射到自动化测试或手动 Expo QA。
- 抽象：只新增 store、repository、controller、screen，不引入全局状态库。
- 模块内聚：UI、controller、domain、repository 分层。
- 可测试性：domain 函数有明确输入输出，repository 可 fake。
- 配置和密钥：不新增 env var、secret 或外部服务配置。
- 兼容和回滚：AsyncStorage key 使用 `todo-list-react-native:v1`；解析失败降级为空列表。

## Forbidden Patterns

- 禁止绕过约定的数据写入路径：所有本地持久化写入必须经过 `src/features/todos/asyncStorageTodoRepository.ts`，不能在 UI、入口层或 controller 中直接写 AsyncStorage。验证：`npm run verify:todo-list-react-native` 会扫描 AsyncStorage 调用位置。
- 禁止在 `App.tsx` 或 `TodoScreen.tsx` 中直接调用 AsyncStorage。验证：`rg "AsyncStorage" App.tsx src/features/todos/TodoScreen.tsx` 应无匹配。
- 禁止使用 Web DOM API 作为本 feature 实现。验证：`rg "document\\.|window\\.|localStorage" App.tsx src/features --glob '*.ts' --glob '*.tsx'` 应无匹配。
- 禁止列表使用 index 作为 key。验证：`rg "keyExtractor=\\{.*index|key=\\{.*index" App.tsx src/features --glob '*.tsx'` 应无匹配。
- 禁止把高频待办列表状态放入 Context Provider。验证：review 不出现 `createContext` 管理 todos。
- 禁止以 `index.html`、`src/app.js` 或浏览器 localStorage 作为本 feature 验收入口。验证：实现计划和 QA 记录只接受 Expo/React Native 路径。

## Machine Verification

| 验证目标 | 命令 | 预期结果 |
| -------- | ---- | -------- |
| AI Delivery audit | `npx ai-delivery audit todo-list-react-native` | exit 0，无阻断 finding |
| Typecheck | `npm run typecheck` | exit 0，TypeScript 无错误 |
| Unit tests | `npm test` | exit 0，domain/repository 测试通过 |
| Expo config check | `npx expo-doctor` | exit 0，Expo 项目配置可用 |
| Forbidden pattern scan | `npm run verify:todo-list-react-native` | exit 0，禁止模式和必要文件检查通过 |
| 禁止绕过约定的数据写入路径 | `npm run verify:todo-list-react-native` | exit 0，AsyncStorage 写入只出现在 repository |
| iOS/Android launch readiness | `npm run verify:todo-list-react-native` | 机器检查确认 Expo/React Native 入口、移动端 UI、AsyncStorage 边界可验收；真实设备或模拟器启动在 Final Verification 手动 QA 记录 |

## Consistency Check

- [x] 需求文档、方案设计和实现计划中的文件路径、编号、字段名一致。
- [x] 方案设计中的 Decision Notes 已反映到实现策略和 Task 中。
- [x] 需求中的开放问题已在方案设计中闭环，未闭环项已标记为阻塞或非阻塞。
- [x] 每个 Forbidden Pattern 都有对应的机器验证或 review 检查。
- [x] 每个验收场景都能追踪到 Task、测试或手动 QA。
- [x] 跨仓库或跨服务改动已明确仓库、路径、验证命令和回滚方式。

## 任务拆分

### Task 1：Expo React Native 基线

#### 业务场景

覆盖平台验收：开发者可以通过 Expo 启动 iOS 和 Android 运行目标，进入 React Native App 首屏。

#### 范围内

- 创建 Expo managed workflow 所需配置。
- 创建 `App.tsx` 作为 React Native 入口。
- 增加 TypeScript、Expo 启动、iOS、Android、typecheck 脚本。
- 安装或声明 AsyncStorage、React Native Testing Library 所需依赖。

#### 范围外

- 不实现完整待办业务逻辑。
- 不复用 Web 静态页面作为入口。
- 不接入后端或远程数据库。

#### 预计影响文件

- `package.json`
- `app.json`
- `babel.config.js`
- `tsconfig.json`
- `App.tsx`
- `src/features/todos/TodoScreen.tsx`

#### 结构验收标准

- [x] 入口文件没有新增业务逻辑。
- [x] 新增行为通过约定的 screen/controller 后续接入。
- [x] 领域逻辑位于方案设计指定的模块。
- [x] 没有新增大型 if/else / switch 分支堆叠。
- [x] 重复的上下文读取、错误处理、输出拼接已抽成 helper。

#### 模块内聚与可测试性验收标准

- [x] `App.tsx` 只负责挂载 `TodoScreen`。
- [x] 初始 `TodoScreen` 只负责展示 React Native 首屏。
- [x] TypeScript 配置可以检查后续 `.ts` / `.tsx` 文件。
- [x] 不引入全局状态库或后端 client。

#### 验收标准

- Planned：`npx expo-doctor` 通过。
- Planned：`npm run typecheck` 通过。
- Planned：`npm run ios` 能启动 iOS 目标。
- Planned：`npm run android` 能启动 Android 目标。

#### 测试

- Planned：Typecheck 运行 `npm run typecheck`。
- Planned：Expo 配置检查运行 `npx expo-doctor`。
- Planned：手动 QA 记录 iOS 和 Android 启动结果。

### Task 2：Domain store 与状态模型

#### 业务场景

覆盖正常路径、完成和恢复、删除事项、空状态。

#### 范围内

- 创建 `src/features/todos/todoTypes.ts`。
- 创建 `src/features/todos/todoStore.ts`。
- 创建 `src/features/todos/todoStore.test.ts`。
- 实现标题校验、状态流转、筛选、统计和非法流转处理。

#### 范围外

- 不接入 AsyncStorage。
- 不实现 React Native UI 交互。

#### 预计影响文件

- `src/features/todos/todoTypes.ts`
- `src/features/todos/todoStore.ts`
- `src/features/todos/todoStore.test.ts`

#### 结构验收标准

- [x] 入口文件没有新增业务逻辑。
- [x] 新增行为通过 `todoStore` 显式函数接入。
- [x] 领域逻辑位于方案设计指定的模块。
- [x] 没有新增大型 if/else / switch 分支堆叠。
- [x] 重复的状态派生和标题规范化集中处理。

#### 模块内聚与可测试性验收标准

- [x] domain store 只有业务状态职责。
- [x] 业务规则与 AsyncStorage IO 分离。
- [x] 核心业务逻辑可以脱离 React Native runtime 单独测试。
- [x] 测试不需要 mock React Native 组件。
- [x] 状态使用显式 `TodoStatus`，不用零散 boolean 推导。

#### 验收标准

- Planned：空标题不会创建事项。
- Planned：新事项默认 `active`。
- Planned：`active` 可流转为 `completed`，`completed` 可恢复为 `active`。
- Planned：删除后事项不出现在任一筛选结果。
- Planned：筛选只改变视图，不修改原始数据。

#### 测试

- Planned：单元测试运行 `npm test -- todoStore`。
- Planned：无集成测试。
- Planned：无手动 QA。

### Task 3：AsyncStorage repository

#### 业务场景

覆盖 App 重启后保留数据、失败状态、权限边界。

#### 范围内

- 创建 `src/features/todos/todoRepository.ts`。
- 创建 `src/features/todos/asyncStorageTodoRepository.ts`。
- 创建 repository 测试或 fake repository 测试。
- 实现 storage key、序列化、反序列化、读取失败、写入失败。

#### 范围外

- 不接入远程数据库。
- 不实现账号体系或跨设备同步。
- 不添加 RLS、migration、索引。

#### 预计影响文件

- `src/features/todos/todoRepository.ts`
- `src/features/todos/asyncStorageTodoRepository.ts`
- `src/features/todos/asyncStorageTodoRepository.test.ts`

#### 结构验收标准

- [x] AsyncStorage 访问只出现在 repository。
- [x] 领域逻辑不直接依赖 AsyncStorage。
- [x] 数据结构校验在 repository/domain 边界完成。
- [x] 没有远程数据库或 Web localStorage 写入路径。

#### 模块内聚与可测试性验收标准

- [x] repository 只负责本地持久化 IO。
- [x] 读取失败和写入失败可通过 fake storage 测试。
- [x] 序列化格式与 storage key 有明确版本。
- [x] 错误路径返回可展示的非阻断状态。

#### 验收标准

- Planned：App 重启后可恢复最近一次成功保存的事项。
- Planned：读取失败时以空列表启动并返回错误状态。
- Planned：保存失败时内存状态继续更新并返回错误状态。
- Planned：另一设备或模拟器不共享本设备事项。

#### 测试

- Planned：单元测试运行 `npm test -- asyncStorageTodoRepository`。
- Planned：手动 QA 通过重启 App 验证数据保留。
- Planned：权限边界通过不同模拟器/设备不共享本地事项验证。

### Task 4：Controller hook 与 React Native UI

#### 业务场景

覆盖新增、完成、恢复、删除、筛选、空状态、错误提示和移动端交互。

#### 范围内

- 创建 `src/features/todos/useTodosController.ts`。
- 创建/完善 `src/features/todos/TodoScreen.tsx`。
- 使用 `FlatList` 渲染待办列表。
- 使用 React Native `TextInput`、`Pressable`、`Text`、`View` 等组件。
- 展示空状态、输入校验提示、存储错误提示。

#### 范围外

- 不引入导航栈。
- 不引入全局状态库。
- 不使用 Web DOM API。

#### 预计影响文件

- `src/features/todos/useTodosController.ts`
- `src/features/todos/TodoScreen.tsx`
- `src/features/todos/TodoScreen.test.tsx`

#### 结构验收标准

- [x] UI 组件只调用 controller，不直接调用 AsyncStorage。
- [x] UI 不复制状态流转规则。
- [x] `FlatList` 使用 todo id 作为 key。
- [x] 筛选结果通过 memoized selector 派生。
- [x] 没有大型 if/else / switch 分支堆叠。

#### 模块内聚与可测试性验收标准

- [x] `TodoScreen` 只负责展示和用户输入。
- [x] `useTodosController` 只负责 action 调度和 UI 状态组合。
- [x] 测试可用 fake controller/repository 覆盖核心交互。
- [x] 错误提示、空状态和筛选状态可独立验证。

#### 验收标准

- Planned：用户输入 `Buy milk` 并提交后出现一条未完成事项。
- Planned：用户点击完成后事项进入已完成筛选。
- Planned：用户点击恢复后事项回到未完成筛选。
- Planned：用户点击删除后事项从所有视图移除。
- Planned：空列表显示移动端空状态。
- Planned：AsyncStorage 错误显示非阻断提示。

#### 测试

- Planned：组件测试运行 `npm test -- TodoScreen`。
- Planned：手动 QA 在 iOS 和 Android 执行新增、完成、恢复、删除、筛选。
- Planned：性能 review 检查 `FlatList` key 和高频状态位置。

### Task 5：验证脚本、反模式扫描和交付证据

#### 业务场景

覆盖平台验收、风险门禁和上线前证据。

#### 范围内

- 增加 `verify:todo-list-react-native` 脚本。
- 增加反模式扫描脚本，检查 AsyncStorage 写入路径、DOM API、index key、Context Provider。
- 运行 AI Delivery verify/ship/readiness。
- 记录 iOS 和 Android 手动 QA 结果。

#### 范围外

- 不发布到 App Store 或 Play Store。
- 不创建生产 CI/CD。

#### 预计影响文件

- `package.json`
- `scripts/verify-todo-list-react-native.mjs`
- `docs/ai-delivery/runs/*`

#### 结构验收标准

- [x] 验证脚本不改变业务逻辑。
- [x] 反模式扫描覆盖 database 和 frontend-performance 风险。
- [x] AI Delivery artifact 写入 `docs/ai-delivery/runs/`。

#### 模块内聚与可测试性验收标准

- [x] 验证命令可重复运行。
- [x] 机器验证覆盖核心业务规则和禁止模式。
- [x] 手动 QA 覆盖 iOS 和 Android 移动端交互。

#### 验收标准

- Planned：`npm run typecheck` 通过。
- Planned：`npm test` 通过。
- Planned：`npx expo-doctor` 通过。
- Planned：`npm run verify:todo-list-react-native` 通过。
- Planned：iOS 和 Android 手动 QA 记录通过。
- Planned：`npx ai-delivery verify todo-list-react-native --write` 通过并写入 artifact。

#### 测试

- Planned：单元/组件测试运行 `npm test`。
- Planned：集成验证运行 `npm run verify:todo-list-react-native`。
- Planned：手动 QA 记录 iOS 和 Android 验收结果。

## 业务追踪矩阵

| 业务场景 | 实现位置 | 测试 / 验证 | 状态 |
| -------- | -------- | ----------- | ---- |
| 正常路径 | `todoStore.ts`、`useTodosController.ts`、`TodoScreen.tsx` | `todoStore.test.ts` + `TodoScreen.test.tsx` + iOS/Android 手动 QA | Planned |
| 完成和恢复 | `todoStore.ts`、`useTodosController.ts`、`TodoScreen.tsx` | `todoStore.test.ts` + `TodoScreen.test.tsx` + 手动 QA | Planned |
| 删除事项 | `todoStore.ts`、`useTodosController.ts`、`TodoScreen.tsx` | `todoStore.test.ts` + `TodoScreen.test.tsx` + 手动 QA | Planned |
| 空状态 | `todoStore.ts`、`TodoScreen.tsx` | `todoStore.test.ts` + `TodoScreen.test.tsx` + 手动 QA | Planned |
| 失败状态 | `asyncStorageTodoRepository.ts`、`useTodosController.ts`、`TodoScreen.tsx` | repository fake 测试 + 组件错误提示测试 + 手动 QA | Planned |
| 权限边界 | `asyncStorageTodoRepository.ts` | 手动 QA：不同设备/模拟器不共享本地事项 | Planned |
| 平台验收 | `App.tsx`、Expo 配置 | `npx expo-doctor` + `npm run ios` + `npm run android` | Planned |

## Final Verification Required

- Typecheck：`npm run typecheck`
- Unit / integration tests：`npm test`
- Expo config：`npx expo-doctor`
- Forbidden pattern scan：`npm run verify:todo-list-react-native`
- File existence / path scan：`npm run verify:todo-list-react-native`
- Manual QA：iOS 启动、Android 启动、新增、完成、恢复、删除、筛选、重启保留、空状态、错误提示。
- AI Delivery verify：`npx ai-delivery verify todo-list-react-native --write`
- 验证结果必须在实现完成回复或 run artifact 中贴出，不允许只写“已完成”。

## 完成定义

- [x] 每个验收场景都有对应实现和验证方式。
- [x] 每个验收场景都有自动化测试或明确的手动 QA 记录。
- [x] 业务边界和权限边界与方案设计一致。
- [x] 代码结构边界与方案设计一致，没有入口变胖或架构漂移。
- [x] loading、空态、错误态、权限态已覆盖。
- Planned：测试通过。
- Planned：Review 中没有未解决的 Critical 或 Important 问题。
