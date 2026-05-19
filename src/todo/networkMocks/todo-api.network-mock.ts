import { type Page } from "@playwright/test";
import { faker } from "@faker-js/faker";
import { BaseNetworkMock } from "../../shared/networkMocks/base.network-mock";
import { NetworkMockOptions } from "../../shared/types/network-mock-options.type";

export class TodoApiNetworkMock extends BaseNetworkMock {
  constructor(page: Page) {
    super(page, /\/todos(\/(\d+))?/);
  }

  withSuccessFetchResponse(): TodoApiNetworkMock {
    const amount = 5;
    this.addMock({
      method: "GET",
      status: 200,
      body: {
        data: new Array(amount).fill({}).map(() => ({
          id: faker.number.int(),
          text: faker.word.words(5),
          dueDate: faker.date.future(),
        })),
      },
    });
    return this;
  }

  withErrorResponse(method?: NetworkMockOptions["method"]): TodoApiNetworkMock {
    this.addMock({
      method: method || "GET",
      status: 500,
      body: { error: "Internal Server Error" },
    });
    return this;
  }
}
