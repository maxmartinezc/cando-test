import { type Page } from "@playwright/test";
import { BaseNetworkMock } from "../../shared/networkMocks/base.network-mock";
import { NetworkMockOptions } from "../../shared/types/network-mock-options.type";
import { TodoListItem } from "../dataVariants/todos-list-data-variant.creator";

export class TodosListApiNetworkMock extends BaseNetworkMock {
  constructor(page: Page) {
    super(page, /\/todos(\/(\d+))?/);
  }

  withTodos(items: TodoListItem[]): TodosListApiNetworkMock {
    this.addMock({
      method: "GET",
      status: 200,
      body: { data: items },
    });
    return this;
  }

  withNoTodos(): TodosListApiNetworkMock {
    this.addMock({
      method: "GET",
      status: 200,
      body: { data: [] },
    });
    return this;
  }

  withFetchError(): TodosListApiNetworkMock {
    this.addMock({
      method: "GET",
      status: 500,
      body: { error: "Internal Server Error" },
    });
    return this;
  }

  withCustomResponse(option: NetworkMockOptions): TodosListApiNetworkMock {
    this.addMock(option);
    return this;
  }
}
