import { expect, type Locator, type Page } from "@playwright/test";
import { BaseTableComponent } from "../../shared/components/base-table.component";

export class TodosListTableComponent extends BaseTableComponent {
  private readonly table: Locator;
  private readonly emptyState: Locator;

  constructor(page: Page) {
    super(page);
    this.table = this.page.getByRole("table", { name: /todos/i });
    this.emptyState = this.page.getByRole("status", { name: /empty/i });
  }

  /** Body rows used by the BaseTableComponent assertions. */
  protected get rows(): Locator {
    return this.table.locator("tbody").getByRole("row");
  }

  async assertEmptyStateVisible(): Promise<void> {
    await expect(this.emptyState).toBeVisible();
  }
}
