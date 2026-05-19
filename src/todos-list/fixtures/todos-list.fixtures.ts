import { test as session } from "../../shared/fixtures/session.fixture";
import { TodosListTableComponent } from "../components/todos-list-table.component";
import { TodosListPage } from "../objects/pages/todos-list.page";
import { TodosListApiNetworkMock } from "../networkMocks/todos-list-api.network-mock";
import { TodosListDataVariantCreator } from "../dataVariants/todos-list-data-variant.creator";

type TodosListFixtures = {
  todosListPage: TodosListPage;
  todosListApiNetworkMock: TodosListApiNetworkMock;
  todosListDataVariantCreator: TodosListDataVariantCreator;
};

export const test = session.extend<TodosListFixtures>({
  todosListPage: async ({ page }, use) => {
    const table = new TodosListTableComponent(page);
    await use(new TodosListPage(page, table));
  },
  todosListApiNetworkMock: async ({ page }, use) => {
    await use(new TodosListApiNetworkMock(page));
  },
  todosListDataVariantCreator: async ({}, use) => {
    await use(new TodosListDataVariantCreator());
  },
});

export { expect } from "@playwright/test";
