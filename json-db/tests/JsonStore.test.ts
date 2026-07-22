import {
    mkdtemp,
    rm,
    writeFile,
  } from "node:fs/promises";
  import { tmpdir } from "node:os";
  import { join } from "node:path";
  import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
  } from "vitest";
  import { z, ZodError } from "zod";
  
  import {
    DuplicateIdError,
    RecordNotFoundError,
  } from "../src/errors.js";
  import { JsonStore } from "../src/JsonStore.js";
  
  const TodoSchema = z.object({
    id: z.string(),
    title: z.string(),
    done: z.boolean(),
  });
  
  type Todo = z.infer<typeof TodoSchema>;
  
  const firstTodo: Todo = {
    id: "todo-1",
    title: "Learn generics",
    done: false,
  };
  
  describe("JsonStore", () => {
    let directory: string;
    let filePath: string;
    let store: JsonStore<Todo>;
  
    beforeEach(async () => {
      directory = await mkdtemp(
        join(tmpdir(), "json-store-"),
      );
  
      filePath = join(directory, "todos.json");
  
      store = new JsonStore({
        filePath,
        schema: TodoSchema,
      });
    });
  
    afterEach(async () => {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    });
  
    it("returns an empty array when the file does not exist", async () => {
      await expect(store.readAll()).resolves.toEqual([]);
    });
  
    it("writes and reads a collection", async () => {
      await store.writeAll([firstTodo]);
  
      await expect(store.readAll()).resolves.toEqual([
        firstTodo,
      ]);
    });
  
    it("rejects invalid data when reading", async () => {
      await writeFile(
        filePath,
        JSON.stringify([
          {
            id: "todo-1",
            title: "Invalid todo",
            done: "no",
          },
        ]),
        "utf8",
      );
  
      await expect(store.readAll()).rejects.toBeInstanceOf(
        ZodError,
      );
    });
  
    it("rejects invalid data when writing", async () => {
      const invalidTodo = {
        id: "todo-1",
        title: "Invalid todo",
        done: "no",
      } as unknown as Todo;
  
      await expect(
        store.writeAll([invalidTodo]),
      ).rejects.toBeInstanceOf(ZodError);
    });
  
    it("finds a record by id", async () => {
      await store.writeAll([firstTodo]);
  
      await expect(
        store.findById(firstTodo.id),
      ).resolves.toEqual(firstTodo);
    });
  
    it("returns null when an id does not exist", async () => {
      await expect(
        store.findById("missing"),
      ).resolves.toBeNull();
    });
  
    it("inserts a record", async () => {
      await store.insert(firstTodo);
  
      await expect(store.readAll()).resolves.toEqual([
        firstTodo,
      ]);
    });
  
    it("rejects a duplicate id", async () => {
      await store.insert(firstTodo);
  
      await expect(
        store.insert(firstTodo),
      ).rejects.toBeInstanceOf(DuplicateIdError);
    });
  
    it("updates a record", async () => {
      await store.insert(firstTodo);
  
      const updatedTodo = await store.update(
        firstTodo.id,
        {
          title: "Understand generics",
          done: true,
        },
      );
  
      expect(updatedTodo).toEqual({
        ...firstTodo,
        title: "Understand generics",
        done: true,
      });
  
      await expect(
        store.findById(firstTodo.id),
      ).resolves.toEqual(updatedTodo);
    });
  
    it("throws when updating a missing record", async () => {
      await expect(
        store.update("missing", { done: true }),
      ).rejects.toBeInstanceOf(RecordNotFoundError);
    });
  
    it("deletes and returns a record", async () => {
      await store.insert(firstTodo);
  
      await expect(
        store.delete(firstTodo.id),
      ).resolves.toEqual(firstTodo);
  
      await expect(store.readAll()).resolves.toEqual([]);
    });
  
    it("throws when deleting a missing record", async () => {
      await expect(
        store.delete("missing"),
      ).rejects.toBeInstanceOf(RecordNotFoundError);
    });
  });