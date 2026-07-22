export class DuplicateIdError extends Error {
    constructor(id: string) {
      super(`A record with id "${id}" already exists.`);
      this.name = "DuplicateIdError";
    }
  }
  
  export class RecordNotFoundError extends Error {
    constructor(id: string) {
      super(`Record not found: ${id}`);
      this.name = "RecordNotFoundError";
    }
  }