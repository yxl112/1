# Chat CLI

一个使用 TypeScript、Node.js 和 OpenAI 兼容 API 编写的命令行聊天工具。

这个项目用于理解 LLM API 的消息列表、多轮上下文、环境变量、API client 封装、聊天历史持久化、运行时数据校验和错误处理。

## 功能

- 支持通过环境变量配置 system prompt
- 支持多轮对话
- 支持 OpenAI Chat Completions 兼容 API 和自定义 base URL
- 将聊天记录保存到 `chat-history.json`
- 程序重启后恢复最近一次会话
- 显示实际模型名称、请求耗时和 token 用量
- 使用 `/new` 创建并保存新会话
- 使用 `/exit` 或 `/quit` 退出
- API 请求失败时保留上一次成功的会话状态
- 使用 Zod 校验配置、会话、消息和标准化后的模型结果

## 技术栈

- TypeScript
- Node.js
- OpenAI Node.js SDK
- Zod
- dotenv
- Vitest
- tsx
- 本地 `json-db` 模块

## 环境要求

- Node.js 18 或更高版本
- npm
- 项目二 `json-db` 位于 `chat-cli` 的同级目录

项目使用本地依赖：

```json
"json-db": "file:../json-db"
```

因此目录关系应为：

```text
claw/
  chat-cli/
  json-db/
```

## 安装

进入项目目录并安装依赖：

```powershell
cd chat-cli
npm.cmd install
```

## 配置

复制环境变量模板：

```powershell
Copy-Item .env.example .env
```

编辑 `.env`：

```dotenv
OPENAI_API_KEY=你的API密钥
OPENAI_BASE_URL=OpenAI兼容API的基础地址
OPENAI_MODEL=服务商支持的模型名称
SYSTEM_PROMPT=你是一名耐心的 TypeScript 老师。
```

如果服务商提供的完整接口是：

```text
https://example.com/v1/chat/completions
```

则基础地址通常应配置为：

```dotenv
OPENAI_BASE_URL=https://example.com/v1
```

SDK 会自动追加 `/chat/completions`。具体地址和模型名称必须以服务商文档为准。

真实 `.env` 已被 `.gitignore` 排除，不应提交到 Git，也不应把 API key 写入源码或聊天记录。

## 运行

```powershell
npm.cmd run dev
```

示例：

```text
已创建新会话。
你：请只回答：连接成功
AI：连接成功
[模型: example-model | 耗时: 1200ms | tokens: 30]
你：/exit
聊天已结束。
```

支持的命令：

| 命令 | 作用 |
| --- | --- |
| `/new` | 创建并保存一个新会话 |
| `/exit` | 退出程序 |
| `/quit` | 退出程序 |

除这些命令外，其他非空输入都会作为 user 消息发送给模型。

## 开发命令

类型检查：

```powershell
npm.cmd run typecheck
```

运行测试：

```powershell
npm.cmd test
```

格式化代码：

```powershell
npm.cmd run format
```

检查格式：

```powershell
npm.cmd run format:check
```

## 项目结构

```text
chat-cli/
  src/
    index.ts
    chat.ts
    config.ts
    errors.ts
    history.ts
    llm.ts
    schema.ts
    session.ts
  tests/
    config.test.ts
    llm.test.ts
    session.test.ts
  .env.example
  .gitignore
  package.json
  tsconfig.json
```

## 关键文件

- `src/index.ts`：程序入口，加载配置、创建 API client、确定历史文件路径并启动 CLI。
- `src/chat.ts`：终端输入循环，处理命令、多轮状态、模型请求、输出和历史保存。
- `src/config.ts`：读取 `.env`，使用 Zod 校验并转换成 `AppConfig`。
- `src/llm.ts`：封装 OpenAI SDK，将内部消息转换为 SDK 参数，并把 SDK 响应转换成 `ChatResult`。
- `src/session.ts`：创建会话和追加消息，不直接修改旧会话对象。
- `src/history.ts`：使用 `JsonStore<ChatSession>` 读取、新增和更新历史会话。
- `src/schema.ts`：定义 Zod schema，并从 schema 推导 TypeScript 类型。
- `src/errors.ts`：把 `unknown` 错误转换成可显示的字符串。

## 核心类型

### ChatMessage

```ts
type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};
```

- `system`：定义模型身份和全局行为。
- `user`：用户输入。
- `assistant`：模型回答。

消息使用数组保存，因为多轮对话必须保留发生顺序。

### ChatSession

```ts
type ChatSession = {
  id: string;
  model: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
};
```

`ChatSession` 是历史存储的基本记录。它包含 `id`，因此满足项目二 `JsonStore<T extends Identifiable>` 的泛型约束。

### ChatResult

```ts
type ChatResult = {
  message: {
    role: "assistant";
    content: string;
  };
  model: string;
  usage: TokenUsage | null;
  elapsedMs: number;
};
```

`ChatResult` 是项目内部的统一模型结果。CLI 不需要直接读取 SDK 庞大的原始响应对象。

## Schema、类型和数据

项目同时区分三个概念：

```text
ChatSessionSchema -> 运行时校验规则
ChatSession       -> TypeScript 编译时类型
session           -> 程序运行时的实际数据
```

TypeScript 类型在运行时会消失，因此来自环境变量、JSON 文件和 API 的数据仍然需要 Zod 校验。

## 核心数据流

### 启动

```text
.env
-> dotenv 加载 process.env
-> EnvironmentSchema 校验
-> AppConfig
-> 创建 OpenAI client
-> 读取 chat-history.json
-> 恢复最近会话或创建新会话
-> 进入终端循环
```

### 一轮成功对话

```text
终端输入
-> 创建 pendingSession，追加 user 消息
-> 转换为 SDK message list
-> POST /chat/completions
-> 读取第一个 assistant 文本
-> 转换为 ChatResult
-> 追加 assistant 消息
-> 保存 ChatSession
-> 显示回答、模型、耗时和 token
```

模型请求失败时，正式的 `session` 不会被替换为 `pendingSession`，因此失败轮次不会污染下一次请求的上下文。

### 历史保存

```text
saveSession(session)
-> 根据 session.id 查找
-> 不存在：insert
-> 已存在：update
-> 写回 chat-history.json
```

## 确定性代码与 LLM

确定性代码负责：

- 校验配置和 JSON 数据
- 解析退出和新会话命令
- 维护消息顺序
- 查找、新增和更新会话
- 计算请求耗时
- 转换 SDK 响应字段
- 决定何时保存历史

LLM 只负责：

- 根据 system、user 和 assistant 消息列表生成下一条 assistant 文本

能够由普通代码可靠完成的逻辑不交给模型决定。

## 错误处理

- 环境变量缺失或格式错误：启动失败并显示校验详情。
- 历史文件不存在：视为空会话列表。
- 历史 JSON 损坏或结构错误：拒绝读取，避免把损坏数据当作空历史。
- API 请求失败：显示请求错误并继续等待输入。
- API 没有返回文本：抛出明确错误。
- 历史保存失败：显示保存错误，但保留当前内存会话。
- 捕获到的值使用 `unknown` 处理，不直接假设它一定是 `Error`。

## 测试范围

当前测试覆盖：

- 创建会话和默认 system 消息
- 追加消息且不修改旧会话
- 拒绝空模型名和空消息
- 历史文件不存在时返回空数组
- 首次保存会话和相同 ID 更新
- 配置加载、默认 base URL 和缺少 API key
- mock OpenAI SDK 请求
- SDK 响应到 `ChatResult` 的字段转换

LLM 测试使用 mock，不发送网络请求、不使用真实密钥，也不消耗 token。

仍可补充：

- API 返回空 choices 或空文本
- API 请求拒绝或超时
- 不返回 usage 时转换为 `null`
- CLI 的 `/new`、`/exit` 和空输入
- 历史 JSON 损坏时的用户提示

## 当前限制

- 每次请求都会发送当前会话的完整消息历史，长对话会增加 token、延迟并可能超过上下文限制。
- 目前只恢复最后一个会话，没有历史列表和按 ID 选择会话的命令。
- 没有 streaming，模型完整返回后才显示回答。
- JSON 存储适合单进程和小数据量，不支持事务与并发写入。
- 如果 `.env` 中的模型发生变化，恢复的旧会话仍使用历史中保存的模型。
- 中转站可以看到请求内容，不应发送隐私、密钥或其他敏感信息。

## 项目复盘

1. 最核心的类型是 `ChatMessage` 和 `ChatSession`，前者表达一条上下文消息，后者表达一段可持久化会话。
2. 程序入口在 `src/index.ts`。
3. 用户输入经过 CLI、消息追加、SDK 请求、结果转换、历史保存，最终变成终端输出。
4. 配置、状态、存储和错误处理属于确定性代码；自然语言回答交给 LLM。
5. 新增命令主要修改 `src/chat.ts`；新增数据字段需要修改 `src/schema.ts`、存储数据和相关测试；更换 API 适配逻辑主要修改 `src/llm.ts`。
6. 最容易出 bug 的位置是消息顺序、失败轮次状态、SDK 响应为空、历史文件损坏和兼容 API 字段差异。
7. 当前测试覆盖核心会话、配置、存储和 LLM 转换，但 CLI 交互与更多 API 失败分支仍需补充。

## 后续改进

- 增加 `/history` 和 `/resume <id>`
- 限制发送给模型的历史长度或实现对话摘要
- 支持 streaming 输出
- 增加请求超时和有限重试
- 记录每轮请求的独立耗时和 token
- 为 CLI 输入循环注入可测试的输入输出接口
