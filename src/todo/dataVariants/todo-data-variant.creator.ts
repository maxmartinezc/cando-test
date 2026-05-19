import { faker } from "@faker-js/faker";
import { TodoForm } from "../components/todo-form.component";

export class TodoDataVariantCreator {
  createValidData(): TodoForm {
    return this.createBaseData();
  }

  createInvalidData(): TodoForm {
    return this.createBaseData({ text: "" });
  }

  createWithPastDueDate(): TodoForm {
    return this.createBaseData({ dueDate: faker.date.past() });
  }

  createWithMaxLengthText(): TodoForm {
    return this.createBaseData({ text: faker.word.words(50) });
  }

  createWithSpecialCharacters(): TodoForm {
    return this.createBaseData({ text: `<script>alert('xss')</script>` });
  }

  createWithFutureDueDate(daysFromNow: number): TodoForm {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + daysFromNow);
    return this.createBaseData({ dueDate });
  }

  private createBaseData(overrides?: Partial<TodoForm>): TodoForm {
    return {
      text: faker.word.words(3),
      dueDate: faker.date.future(),
      ...overrides,
    };
  }
}
