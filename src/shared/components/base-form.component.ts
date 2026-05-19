import { type Page } from "@playwright/test";

/**
 * Shared base for form-shaped Components.
 *
 * Owns the interaction protocol (`fill`, `submit`) every form Component implements.
 * Domain Components supply the locator wiring for their specific widget; the base
 * stays shallow and protocol-oriented (Rule 5).
 */
export abstract class BaseFormComponent<TData> {
  constructor(protected readonly page: Page) {}

  abstract fill(data: TData): Promise<void>;

  abstract submit(): Promise<void>;
}
