import { Route, type Page } from "@playwright/test";
import { NetworkMockOptions } from "../types/network-mock-options.type";

export abstract class BaseNetworkMock {
  private readonly mockQueues: Map<string, NetworkMockOptions[]> = new Map();

  constructor(
    private readonly page: Page,
    private readonly url: string | RegExp
  ) {}

  protected addMock(mockOption: NetworkMockOptions): void {
    const method = mockOption.method.toLowerCase();
    if (!this.mockQueues.has(method)) {
      this.mockQueues.set(method, []);
    }
    this.mockQueues.get(method)!.push(mockOption);
  }

  protected withCustomResponse(mockOption: NetworkMockOptions): void {
    this.addMock(mockOption);
  }

  private async applyMocks(): Promise<void> {
    if (this.mockQueues.size === 0) {
      throw new Error("Network mock options are not defined");
    }

    await this.page.route(this.url, async (route: Route) => {
      const method = route.request().method().toLowerCase();
      const queue = this.mockQueues.get(method);

      if (!queue || queue.length === 0) {
        await route.fallback();
        return;
      }

      // Consume queued responses in order; last response becomes sticky
      const mockOption = queue.length > 1 ? queue.shift()! : queue[0];
      const { status, body, delay, headers } = mockOption;

      if (delay) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      await route.fulfill({
        status,
        headers: headers || { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    });
  }

  async mock(): Promise<void> {
    await this.applyMocks();
  }
}
