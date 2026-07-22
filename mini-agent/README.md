# Mini Agent

一个使用 TypeScript、OpenAI Chat Completions 兼容 API、Zod 和 Node.js 从零实现的命令行 Agent。

项目不使用 Agent 框架，重点是理解模型决策、工具调用、参数校验、结果回传、循环停止和执行日志之间的关系。

## 功能

- 持续读取命令行任务，支持 `/exit` 和 `/quit`。
- 模型可以直接回答，也可以选择调用一个或多个工具。
- 使用 Zod 校验模型生成的工具参数。
- 将工具成功或失败结果交回模型，使模型可以继续决策和修正参数。
- 最多执行 8 次模型决策，防止无限循环。
- 记录用户目标、模型决策、工具调用、工具结果、最终回答和停止原因。
- 每个任务生成独立的 JSON 日志文件。

## 内置工具

| 工具 | 能力 | 主要限制 |
| --- | --- | --- |
| `calculator` | 加、减、乘、除 | 不允许除数为零 |
| `current_time` | 返回 ISO 时间、本地时间和系统时区 | 不接收参数 |
| `search_files` | 在固定根目录下递归搜索文件名 | 最多返回 20 条，跳过 `.git`、`node_modules`、`dist` 和 `coverage` |
| `mock_web_summary` | 返回预设网页的本地摘要 | 不访问真实网络，只支持 schema 中列出的 URL |

## 技术栈

- TypeScript
- Node.js
- OpenAI Node SDK
- OpenAI Chat Completions 兼容 API
- Zod
- tsx
- Vitest（已配置，测试用例尚未编写）

## 环境要求

- Node.js 18 或更高版本
- npm
- 支持 Chat Completions tool calling 的 OpenAI API 或兼容服务商

## 安装

```powershell
cd "D:\auto\agent learning\claw\mini-agent"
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
OPENAI_BASE_URL=兼容接口的基础地址
OPENAI_MODEL=支持工具调用的模型名称
SYSTEM_PROMPT=You are a helpful agent. Use tools when necessary.
```

如果服务商提供的完整接口是：

```text
https://example.com/v1/chat/completions
```

基础地址通常填写到 `/v1`：

```dotenv
OPENAI_BASE_URL=https://example.com/v1
```

真实 `.env` 已被 `.gitignore` 排除。不要把 API Key 写进源码、README 或日志。

## 运行

类型检查：

```powershell
npm.cmd run typecheck
```

启动 CLI：

```powershell
npm.cmd run dev
```

示例：

```text
Goal: Calculate 17 multiplied by 23, then tell me the current time. Use tools for both.
User goal: Calculate 17 multiplied by 23, then tell me the current time. Use tools for both.
Agent step: 1/8
Model requested 2 tool call(s).
Executing tool: calculator
Executing tool: current_time
Agent step: 2/8
Model produced a final answer.
Final answer: ...
Goal: /exit
Mini Agent stopped.
```

## 项目结构

```text
mini-agent/
  src/
    tools/
      calculator.ts
      currentTime.ts
      fileSearch.ts
      mockWebSummary.ts
      index.ts
    agent.ts
    cli.ts
    config.ts
    errors.ts
    index.ts
    llm.ts
    logStorage.ts
    memory.ts
    toolRegistry.ts
    toolRunner.ts
    types.ts
  logs/
  tests/
  .env.example
  .gitignore
  package.json
  tsconfig.json
```

## 核心类型

### ToolDefinition

```ts
type ToolDefinition<TInput, TOutput> = {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  execute: (input: TInput) => Promise<TOutput>;
};
```

泛型 `TInput` 和 `TOutput` 让不同工具共享统一结构，同时保留各自准确的输入输出类型。

### ModelDecision

```ts
type ModelDecision =
  | {
      kind: "final_answer";
      content: string;
    }
  | {
      kind: "tool_calls";
      calls: ToolCallRequest[];
    };
```

这是可辨识联合类型。Agent 根据 `kind` 决定停止并返回文本，或继续执行工具。

### ToolExecutionResult

```ts
type ToolExecutionResult<TOutput> =
  | {
      success: true;
      output: TOutput;
    }
  | {
      success: false;
      error: string;
    };
```

工具参数错误和执行错误被转换成普通失败结果，可以交回模型，而不是直接让整个 Agent 崩溃。

### AgentEvent

结构化事件包括：

- `run_started`
- `model_decision`
- `tool_completed`
- `run_finished`
- `run_stopped`

`AgentLogEntry` 在事件基础上增加 ISO 时间戳。

## Agent Loop

```text
用户目标
-> 初始化 system/user messages
-> 将 messages 和工具 JSON Schema 发给模型
-> 模型返回最终回答或 tool_calls

最终回答
-> 记录 run_finished
-> 返回 CLI

tool_calls
-> 记录 assistant 工具调用消息
-> JSON.parse 工具参数
-> ToolRegistry 按名称查找工具
-> Zod 校验参数
-> 执行工具
-> 记录 tool_completed
-> 将 tool 结果消息加入 messages
-> 进入下一轮模型决策

达到 maxSteps
-> 记录 run_stopped
-> 抛出明确错误
```

一次 `step` 表示一次模型决策。一次决策可以包含多个工具调用。

## 工具调用数据流

```text
ToolDefinition.inputSchema
-> z.toJSONSchema()
-> ChatCompletionTool[]
-> 模型生成 tool_calls
-> arguments JSON 字符串
-> JSON.parse() 得到 unknown
-> Zod safeParse()
-> 已验证的具体输入类型
-> tool.execute()
-> ToolExecutionResult
-> JSON.stringify()
-> role: "tool" 消息
-> 下一次模型请求
```

JSON Schema 用于向模型描述参数；本地 Zod 校验才是真正的运行时信任边界。

## 模块职责

- `src/index.ts`：composition root，创建配置、client、注册表、工具和每轮日志容器。
- `src/cli.ts`：持续读取目标，处理退出命令，并隔离单轮任务错误。
- `src/agent.ts`：维护消息状态、执行 Agent loop、处理停止条件。
- `src/llm.ts`：封装 SDK 请求，将原始响应转换成内部 `ModelDecision`。
- `src/toolRegistry.ts`：注册工具、生成模型工具定义、按名称分发执行。
- `src/toolRunner.ts`：统一执行 Zod 校验、工具调用和错误转换。
- `src/memory.ts`：在内存中按顺序保存结构化事件。
- `src/logStorage.ts`：将日志快照写入 JSON 文件。
- `src/tools/`：保存具体工具实现。

## 确定性代码与 LLM

确定性代码负责：

- 配置和工具参数校验
- 工具注册与权限范围
- 文件系统访问根目录
- 工具执行和错误转换
- 消息顺序与 `tool_call_id` 对应
- 最大循环次数
- 日志记录和文件保存
- CLI 退出命令

LLM 负责：

- 理解用户自然语言目标
- 决定是否调用工具
- 选择工具并生成候选参数
- 根据工具结果继续决策
- 生成最终自然语言回答

能够可靠用普通代码完成的逻辑，不交给模型决定。

## 错误处理

- 环境变量缺失或格式错误：启动失败并显示字段错误。
- 模型返回非法 JSON 参数：转换成失败工具结果并交回模型。
- 工具参数不符合 schema：Zod 返回具体 issue，Agent 可以下一轮修正。
- 模型调用不存在的工具：注册表返回 `Unknown tool`。
- 工具执行失败：转换成 `{ success: false, error }`。
- API 或其他意外错误：记录 `run_stopped` 后向外抛出。
- 达到最大循环次数：以 `max_steps` 原因停止。
- 日志保存失败：单独显示错误，不覆盖原始 Agent 结果。

## 日志

每个用户目标创建独立的 `AgentMemory`，完成后保存到：

```text
logs/agent-<timestamp>.json
```

日志可能包含用户目标、工具参数和工具结果，因此不应提交到版本控制或用于记录密钥与敏感内容。

## 手动验收任务

```text
Use the calculator tool to divide 144 by 12.
```

```text
Use the current_time tool to tell me the current date, time, and timezone.
```

```text
Use search_files to find file names containing "agent". Return at most 10 results.
```

```text
Use mock_web_summary to read https://example.com/tool-safety and explain its main recommendation.
```

```text
Calculate 17 multiplied by 23, then tell me the current time. Use tools for both.
```

## 当前测试状态

项目已配置 Vitest，但按照当前学习安排尚未编写自动化测试。当前验证方式是：

```powershell
npm.cmd run typecheck
npm.cmd run dev
```

在补齐核心测试前，不应把手动运行等同于完整回归测试。

优先补充的测试：

- 工具参数成功与失败校验
- 计算器除零错误
- 未知工具名称
- Agent 达到 `maxSteps`
- 模型先生成错误参数、下一轮修正参数
- API 异常时记录 `run_stopped`

## 当前限制

- 使用 Chat Completions 消息历史，每次请求会重新发送完整上下文。
- 工具调用按顺序执行，没有并行执行。
- 文件搜索只匹配文件名，不搜索文件内容。
- 文件搜索没有扫描条目总数和超时限制，大目录可能耗时较长。
- mock 网页摘要不访问真实网页。
- 日志在任务结束时整体写入；进程被强制终止时可能丢失本轮日志。
- 没有 token、费用和单步耗时统计。
- 内部 `ModelDecision` 与 SDK 工具调用格式之间存在一次转换和重建。
- 尚未实现自动化测试。

## 项目复盘

1. 最核心的类型是 `ToolDefinition<TInput, TOutput>` 和 `ModelDecision`。前者统一工具契约，后者表达模型下一步是回答还是调用工具。
2. 程序入口在 `src/index.ts`，Agent loop 在 `src/agent.ts`。
3. 用户输入经过 CLI、模型决策、工具注册表、Zod 校验、工具执行和结果回传，最终变成模型回答。
4. 参数校验、权限、执行、循环上限和日志属于确定性代码；自然语言理解、工具选择和最终表达交给 LLM。
5. 新增工具时创建工具模块，在 `src/tools/index.ts` 导出，并在 `src/index.ts` 显式注册。
6. 最容易出错的位置是工具漏注册、模型参数不合法、`tool_call_id` 对应错误、消息顺序错误和循环无法停止。
7. 当前依靠类型检查和手动任务验证，自动化测试仍是必须补齐的质量缺口。

## 下一步改进

- 补充 Vitest 测试。
- 为每个 Agent step 记录耗时和 token 用量。
- 给文件搜索增加扫描上限、超时和内容搜索。
- 将日志改为逐事件追加，降低意外退出时的数据丢失。
- 为不同兼容服务商增加能力检查。
- 减少内部类型与 SDK 消息格式之间的重复转换。
