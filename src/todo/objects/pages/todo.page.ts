import { type Page } from "@playwright/test";
import { BasePage } from "../../../shared/objects/pages/base.page";
import { TodoForm, TodoFormComponent } from "../../components/todo-form.component";

export class TodoPage extends BasePage {
  constructor(
    page: Page,
    private readonly todoForm: TodoFormComponent
  ) {
    super(page, "./todo");
  }

  async createTodo(data: TodoForm): Promise<void> {
    await this.todoForm.fill(data);
    await this.todoForm.submit();
  }

  async assertCreatedSuccessfully(): Promise<void> {
    await this.todoForm.assertCreatedSuccessfully();
  }

  async assertCreationFailed(): Promise<void> {
    await this.todoForm.assertCreationFailed();
  }
}
