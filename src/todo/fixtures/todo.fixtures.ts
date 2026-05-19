import { test as session } from "../../shared/fixtures/session.fixture";
import { TodoFormComponent } from "../components/todo-form.component";
import { TodoPage } from "../objects/pages/todo.page";
import { TodoApiNetworkMock } from "../networkMocks/todo-api.network-mock";
import { TodoDataVariantCreator } from "../dataVariants/todo-data-variant.creator";

type TodoFixtures = {
  todoPage: TodoPage;
  todoApiNetworkMock: TodoApiNetworkMock;
  todoDataVariantCreator: TodoDataVariantCreator;
};

export const test = session.extend<TodoFixtures>({
  todoPage: async ({ page }, use) => {
    const form = new TodoFormComponent(page);
    await use(new TodoPage(page, form));
  },
  todoApiNetworkMock: async ({ page }, use) => {
    await use(new TodoApiNetworkMock(page));
  },
  todoDataVariantCreator: async ({}, use) => {
    await use(new TodoDataVariantCreator());
  },
});

export { expect } from "@playwright/test";
