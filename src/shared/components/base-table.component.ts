import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Shared base for table/list-shaped Components.
 *
 * Owns row-count and emptiness assertion primitives. Domain Components supply
 * the `rows` locator for their specific table; the base stays shallow and
 * protocol-oriented (Rule 5).
 */
export abstract class BaseTableComponent {
  constructor(protected readonly page: Page) {}

  /** The row locator the base operates on. Subclasses define how to find rows. */
  protected abstract get rows(): Locator;

  async rowCount(): Promise<number> {
    return this.rows.count();
  }

  async assertEmpty(): Promise<void> {
    await expect(this.rows).toHaveCount(0);
  }

  async assertRowCount(expected: number): Promise<void> {
    await expect(this.rows).toHaveCount(expected);
  }

  async assertRowContains(index: number, text: string | RegExp): Promise<void> {
    await expect(this.rows.nth(index)).toContainText(text);
  }
}
