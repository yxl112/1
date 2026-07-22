export type Identifiable = {
    id: string;
  };

export type UpdateData<T extends Identifiable> = Partial<Omit<T, "id">>;