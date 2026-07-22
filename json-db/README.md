# JSON DB

一个使用 TypeScript 和 Zod 编写的小型 JSON 集合存储模块。本项目从 Todo CLI 的文件读写逻辑中提取公共能力，用来练习泛型、class、运行时数据校验、自定义错误和模块复用。

## 项目目标

Todo、Note 等项目都可能需要下面这套流程：

```text
读取 JSON 文件
-> 解析 JSON
-> 校验数据
-> 查找或修改记录
-> 写回 JSON 文件
```

`JsonStore<T>` 将这些重复逻辑封装起来。使用者只需要提供文件路径和对应的 Zod schema。

## 功能

- 读取和覆盖写入 JSON 集合
- 文件不存在时返回空集合
- 根据 ID 查找记录
- 新增记录并拒绝重复 ID
- 更新指定记录
- 删除指定记录
- 读取和写入时使用 Zod 校验数据
- 使用专用错误区分重复 ID 和记录不存在
- 可以被 Todo CLI 等其他项目作为本地模块复用

## 安装与运行

安装依赖：

```bash
npm install
```

检查 TypeScript 类型：

```bash
npm run typecheck
```

运行测试：

```bash
npm test
```

## 基本用法

```ts
import { z } from "zod";
import { JsonStore } from "json-db";

const TodoSchema = z.object({
  id: z.string(),
  title: z.string(),
  done: z.boolean(),
});

type Todo = z.infer<typeof TodoSchema>;

const store = new JsonStore<Todo>({
  filePath: "todos.json",
  schema: TodoSchema,
});

await store.insert({
  id: "todo-1",
  title: "理解泛型",
  done: false,
});

const todos = await store.readAll();
const todo = await store.findById("todo-1");

await store.update("todo-1", {
  done: true,
});

await store.delete("todo-1");
```

## 核心类型

### `Identifiable`

```ts
export type Identifiable = {
  id: string;
};
```

`JsonStore` 要求每条记录都拥有字符串 ID，因为查找、更新和删除操作都需要用 ID 准确定位记录。

### `JsonStore<T>`

```ts
export class JsonStore<T extends Identifiable>
```

泛型 `T` 表示集合中的一条记录。

```text
JsonStore<Todo> -> 管理 Todo[]
JsonStore<Note> -> 管理 Note[]
```

`T extends Identifiable` 表示传入的类型至少必须包含：

```ts
{
  id: string;
}
```

### `JsonStoreOptions<T>`

```ts
export type JsonStoreOptions<T extends Identifiable> = {
  filePath: string;
  schema: z.ZodType<T>;
};
```

- `filePath` 告诉 `JsonStore` 数据保存在哪里。
- `schema` 告诉 `JsonStore` 如何在运行时校验一条 `T` 数据。

文件路径和 schema 由外部传入，因此 `JsonStore` 不需要写死 `todos.json` 或 `TodoSchema`。这是依赖注入的基础形式。

### `UpdateData<T>`

```ts
export type UpdateData<T extends Identifiable> =
  Partial<Omit<T, "id">>;
```

- `Omit<T, "id">` 从类型中排除 ID。
- `Partial` 让其他字段变成可选字段。

这样更新操作可以只传需要修改的字段，同时不允许通过类型系统修改 ID。

## Zod 的作用

TypeScript 只能在开发和编译阶段检查类型，不能保证 JSON 文件中的运行时数据正确。

```ts
const data: unknown = JSON.parse(raw);
```

此时程序只知道 `data` 是未知数据。通过 Zod 校验后，才能将它作为可信的 `T[]` 使用：

```ts
const records = this.collectionSchema.parse(data);
```

完整过程是：

```text
JSON 文件
-> readFile 得到 string
-> JSON.parse 得到 unknown
-> Zod 检查数组和每条记录
-> 得到可信的 T[]
```

`schema` 校验一条记录：

```ts
schema: z.ZodType<T>
```

集合 schema 校验整个数组：

```ts
z.array(schema) // z.ZodType<T[]>
```

## 核心数据流

### 读取集合

```text
readAll()
-> readFile(filePath)
-> JSON.parse(raw)
-> collectionSchema.parse(data)
-> 返回 T[]
```

文件不存在属于第一次使用时的正常情况，因此返回空数组。文件存在但 JSON 或数据结构错误时，错误会继续抛出，避免把损坏的数据误认为空集合。

### 写入集合

```text
writeAll(records)
-> collectionSchema.parse(records)
-> JSON.stringify(records)
-> writeFile(filePath)
```

写入前仍然执行 Zod 校验，因为 TypeScript 类型在程序运行时会消失，调用者仍可能通过类型断言或 JavaScript 传入错误数据。

### 查找记录

```text
findById(id)
-> readAll()
-> Array.find()
-> 找到返回 T
-> 找不到返回 null
```

查询没有结果属于正常情况，因此 `findById()` 返回 `null`，而不是抛出错误。

### 新增记录

```text
insert(record)
-> readAll()
-> 检查 ID 是否重复
-> 将记录加入集合
-> writeAll()
```

重复 ID 会导致查找、更新和删除结果不明确，因此抛出 `DuplicateIdError`。

### 更新记录

```text
update(id, changes)
-> readAll()
-> 根据 ID 找到记录
-> 合并旧记录和 changes
-> schema.parse() 校验新记录
-> writeAll()
```

找不到目标记录时，更新操作没有完成，因此抛出 `RecordNotFoundError`。

### 删除记录

```text
delete(id)
-> readAll()
-> 根据 ID 找到记录
-> 从集合中排除该记录
-> writeAll()
-> 返回被删除的记录
```

找不到目标记录时同样抛出 `RecordNotFoundError`。

## 错误处理

| 情况 | 处理方式 | 原因 |
|---|---|---|
| JSON 文件不存在 | 返回 `[]` | 第一次运行时属于正常情况 |
| 查询不到 ID | 返回 `null` | 没有查询结果是正常结果 |
| 更新或删除不到 ID | `RecordNotFoundError` | 用户要求的操作没有完成 |
| 插入重复 ID | `DuplicateIdError` | 必须保持 ID 唯一 |
| JSON 语法错误 | 抛出解析错误 | 文件内容已经损坏 |
| 数据结构不符合 schema | `ZodError` | 运行时数据不可信 |

## 项目结构

```text
json-db/
  src/
    JsonStore.ts
    errors.ts
    index.ts
    types.ts
  tests/
    JsonStore.test.ts
  package.json
  tsconfig.json
  README.md
```

关键文件：

- `src/JsonStore.ts`：实现文件读写和 CRUD 方法。
- `src/types.ts`：定义公共泛型类型。
- `src/errors.ts`：定义可以区分的错误类。
- `src/index.ts`：统一导出模块的公共 API。
- `tests/JsonStore.test.ts`：测试正常流程和异常情况。

## 测试范围

当前测试覆盖：

- 文件不存在时返回空集合
- 集合写入和读取
- 读取时拒绝错误数据
- 写入时拒绝错误数据
- 根据 ID 查找以及查询不到的情况
- 新增记录
- 拒绝重复 ID
- 更新记录以及更新目标不存在的情况
- 删除记录以及删除目标不存在的情况
- 通过公共入口导入模块

## Todo CLI 复用

Todo CLI 保留原来的存储函数：

```ts
loadTodos(filePath)
saveTodos(filePath, todos)
```

这些函数内部改为调用：

```ts
JsonStore<Todo>.readAll()
JsonStore<Todo>.writeAll()
```

因此 CLI 和 Todo 业务逻辑不需要了解底层文件读写已经被替换。

## 当前限制

这个项目适合学习和单进程、小数据量场景，目前存在以下限制：

- 每次修改都会读取并重写整个 JSON 文件。
- 没有事务机制。
- 没有处理多个进程同时写入造成的竞争。
- 程序写入过程中意外退出可能留下不完整文件。
- 数据量增大后，读取和写入效率会明显下降。

如果需要大量数据、并发写入、事务或复杂查询，应使用 SQLite、PostgreSQL 等真正的数据库。
