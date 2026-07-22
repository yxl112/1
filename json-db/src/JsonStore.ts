import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import {
    DuplicateIdError,
    RecordNotFoundError,
  } from "./errors.js";
  import type {
    Identifiable,
    UpdateData,
  } from "./types.js";

export type JsonStoreOptions<T extends Identifiable> = {
  filePath: string;
  schema: z.ZodType<T>;
};

export class JsonStore<T extends Identifiable> {
  private readonly filePath: string;
  private readonly schema: z.ZodType<T>;
  private readonly collectionSchema: z.ZodType<T[]>;

  constructor(options: JsonStoreOptions<T>) {
    this.filePath = options.filePath;
    this.schema = options.schema;
    this.collectionSchema = z.array(options.schema);
  }

  async readAll(): Promise<T[]> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      const data: unknown = JSON.parse(raw);

      return this.collectionSchema.parse(data);
    } catch (error) {
      const fileError = error as NodeJS.ErrnoException;

      if (fileError.code === "ENOENT") {
        return [];
      }

      throw error;
    }
  }

  async writeAll(records: T[]): Promise<void> {
    const validRecords = this.collectionSchema.parse(records);
    const json = JSON.stringify(validRecords, null, 2);
  
    await writeFile(this.filePath, json, "utf8");
  }

  async findById(id: string): Promise<T | null> {
    const records = await this.readAll();
    const record = records.find((item) => item.id === id);
  
    return record ?? null;
  }

  async insert(record: T): Promise<T> {
    const records = await this.readAll();
  
    const idAlreadyExists = records.some(
      (item) => item.id === record.id,
    );
  
    if (idAlreadyExists) {
      throw new DuplicateIdError(record.id);
    }
  
    await this.writeAll([...records, record]);
  
    return record;
  }
  
  async update(id: string, changes: UpdateData<T>): Promise<T> {
    const records = await this.readAll();
    const index = this.requireRecordIndex(records, id);
  
    const updatedRecord = this.schema.parse({
      ...records[index],
      ...changes,
      id,
    });
  
    const updatedRecords = [...records];
    updatedRecords[index] = updatedRecord;
  
    await this.writeAll(updatedRecords);
  
    return updatedRecord;
  }
  
  async delete(id: string): Promise<T> {
    const records = await this.readAll();
    const index = this.requireRecordIndex(records, id);
  
    const deletedRecord = records[index];
    const remainingRecords = records.filter(
      (_, currentIndex) => currentIndex !== index,
    );
  
    await this.writeAll(remainingRecords);
  
    return deletedRecord;
  }
  
  private requireRecordIndex(records: T[], id: string): number {
    const index = records.findIndex((item) => item.id === id);
  
    if (index === -1) {
      throw new RecordNotFoundError(id);
    }
  
    return index;
  }
}