import { faker } from "@faker-js/faker";

export type TodoListItem = {
  id: number;
  text: string;
  status: "open" | "done";
  dueDate: Date;
};

export class TodosListDataVariantCreator {
  createOneTodo(overrides?: Partial<TodoListItem>): TodoListItem {
    return this.createBaseItem(overrides);
  }

  createManyTodos(count: number, overrides?: Partial<TodoListItem>): TodoListItem[] {
    return Array.from({ length: count }, () => this.createBaseItem(overrides));
  }

  createOpenTodo(overrides?: Partial<TodoListItem>): TodoListItem {
    return this.createBaseItem({ ...overrides, status: "open" });
  }

  createDoneTodo(overrides?: Partial<TodoListItem>): TodoListItem {
    return this.createBaseItem({ ...overrides, status: "done" });
  }

  private createBaseItem(overrides?: Partial<TodoListItem>): TodoListItem {
    return {
      id: faker.number.int({ min: 1, max: 100_000 }),
      text: faker.word.words(3),
      status: "open",
      dueDate: faker.date.future(),
      ...overrides,
    };
  }
}
