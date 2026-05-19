import { expect, type Locator, type Page } from "@playwright/test";
import { BaseFormComponent } from "../../shared/components/base-form.component";

export type TodoForm = {
  text: string;
  dueDate: Date;
};

export class TodoFormComponent extends BaseFormComponent<TodoForm> {
  private readonly form: Locator;
  private readonly todoTextField: Locator;
  private readonly todoDueDateField: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.form = this.page.getByRole("form");
    this.todoTextField = this.form.getByRole("textbox", { name: /text/i });
    this.todoDueDateField = this.form.getByRole("textbox", { name: /due date/i });
    this.submitButton = this.form.getByRole("button", { name: /Save todo/i });
  }

  async fill(data: TodoForm): Promise<void> {
    await this.todoTextField.fill(data.text);
    await this.todoDueDateField.fill(data.dueDate.toDateString());
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async assertCreatedSuccessfully(): Promise<void> {
    await expect(this.page.getByRole("alert")).toHaveText("Todo created");
  }

  async assertCreationFailed(): Promise<void> {
    await expect(this.page.getByRole("alert")).toHaveText("Failed to create todo");
  }
}
