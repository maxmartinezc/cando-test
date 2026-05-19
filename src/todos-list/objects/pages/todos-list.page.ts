import { type Page } from "@playwright/test";
import { BasePage } from "../../../shared/objects/pages/base.page";
import { TodosListTableComponent } from "../../components/todos-list-table.component";

export class TodosListPage extends BasePage {
  constructor(
    page: Page,
    private readonly table: TodosListTableComponent
  ) {
    super(page, "./todos");
  }

  async assertShowsTodos(expectedCount: number): Promise<void> {
    await this.table.assertRowCount(expectedCount);
  }

  async assertRowDisplays(index: number, text: string | RegExp): Promise<void> {
    await this.table.assertRowContains(index, text);
  }

  async assertEmptyState(): Promise<void> {
    await this.table.assertEmpty();
    await this.table.assertEmptyStateVisible();
  }
}
