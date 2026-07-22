# Todo CLI

一个使用 TypeScript 和 Node.js 编写的命令行任务管理工具。项目用于练习 TypeScript 类型设计、模块拆分、文件读写、运行时数据校验、错误处理和自动化测试。

## 功能

- `add`：添加任务
- `list`：查看所有任务及其状态
- `done`：根据任务 ID 将任务标记为已完成
- `delete`：根据任务 ID 删除任务
- `clear`：清理所有已完成任务
- 使用 `todos.json` 持久化保存数据
- 使用 Zod 校验从 JSON 文件读取的数据

## 技术栈

- TypeScript
- Node.js
- tsx
- Commander
- Zod
- Vitest
- `fs/promises`

## 安装

```bash
npm install
```

## 使用方法

添加任务：

```bash
npm run dev -- add "学习 TypeScript"
```

查看所有任务：

```bash
npm run dev -- list
```

`list` 会显示任务状态、标题和 ID：

```text
[ ] 学习 TypeScript (任务 ID)
[x] 学习 Vitest (任务 ID)
```

完成任务：

```bash
npm run dev -- done <任务ID>
```

删除任务：

```bash
npm run dev -- delete <任务ID>
```

清理所有已完成任务：

```bash
npm run dev -- clear
```

执行 `done` 或 `delete` 前，可以先运行 `list` 获取任务 ID。

## 开发命令

运行程序：

```bash
npm run dev -- <命令>
```

检查 TypeScript 类型：

```bash
npm run typecheck
```

运行全部测试：

```bash
npm test
```

## 核心类型

项目最重要的类型是 `Todo`。它由 Zod Schema 自动推导，保证 TypeScript 类型和运行时校验规则来自同一份定义。

```ts
type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
};
```

- `id`：任务的唯一标识，用于准确完成或删除任务。
- `title`：任务标题。
- `done`：任务是否已经完成。
- `createdAt`：任务创建时间，使用 ISO 格式字符串保存。

使用 ID 而不是标题定位任务，是因为不同任务可能具有相同标题，而 ID 保持唯一。

## 核心流程

添加任务的数据流如下：

```text
用户输入 add 命令
→ Commander 解析命令和标题
→ loadTodos 读取 todos.json
→ Zod 校验文件数据
→ createTodo 创建并校验任务标题
→ 将新任务加入数组
→ saveTodos 写回 todos.json
→ 终端输出操作结果
```

其他命令沿用相同结构：CLI 负责接收参数和输出结果，业务函数负责修改 Todo 数据，存储模块负责读取和保存文件。

## 项目结构

```text
todo-cli/
  src/
    index.ts
    cli.ts
    todo.ts
    storage.ts
    schema.ts
  tests/
    todo.test.ts
    cli.test.ts
  package.json
  tsconfig.json
  todos.json
```

## 关键文件

- `src/index.ts`：程序入口，创建 Commander 程序并解析命令行参数。
- `src/cli.ts`：定义 `add`、`list`、`done`、`delete` 和 `clear` 命令，连接业务逻辑与文件存储。
- `src/todo.ts`：实现创建、完成、删除和清理任务的核心业务函数。
- `src/storage.ts`：使用 `fs/promises` 异步读取和写入 JSON 文件。
- `src/schema.ts`：定义 Zod Schema，并由 Schema 推导 `Todo` 类型。
- `tests/todo.test.ts`：测试 Todo 核心业务函数及错误情况。
- `tests/cli.test.ts`：使用临时目录测试命令执行和文件持久化结果。

## 数据与错误处理

- 第一次运行时如果 `todos.json` 不存在，程序会将任务列表视为空数组。
- 读取已有文件时，Zod 会检查它是否为合法的 Todo 数组。
- 空白标题会被拒绝。
- `done` 或 `delete` 找不到指定 ID 时会抛出错误。
- 测试使用系统临时目录，不会修改项目中的真实 `todos.json`。

## 测试范围

当前测试覆盖：

- 创建任务时生成默认字段
- 清理标题前后的空格
- 拒绝空标题
- 完成任务及任务不存在的情况
- 删除任务及任务不存在的情况
- 清理已完成任务
- `add`、`list`、`done` 和 `delete` 命令的文件读写流程

后续可以继续补充：

- `clear` 命令的集成测试
- `todos.json` 不存在时的读取测试
- JSON 格式损坏或数据结构错误时的测试
- 更友好的命令行错误提示

## 后续改进

- 为任务增加 `low`、`medium`、`high` 优先级
- 支持按状态或优先级筛选任务
- 改善无效 ID 和损坏 JSON 的错误输出
- 减少 CLI 集成测试中的重复准备代码
