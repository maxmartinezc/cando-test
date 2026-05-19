import { test } from "../fixtures/todo.fixtures";

test.describe("Todo Page", () => {
  test.describe("when creating a new todo", () => {
    test.describe("with valid data", () => {
      test("shows a success confirmation", async ({
        todoPage,
        todoApiNetworkMock,
        todoDataVariantCreator,
      }) => {
        // ── Phase 1: Configuration ──────────────────────────────────
        const data = todoDataVariantCreator.createValidData();
        await todoApiNetworkMock.withSuccessFetchResponse().mock();

        // ── Phase 2: Execution ──────────────────────────────────────
        await todoPage.open();
        await todoPage.createTodo(data);
        await todoPage.assertCreatedSuccessfully();
      });
    });

    test.describe("when the API returns a server error", () => {
      test("shows an error message", async ({
        todoPage,
        todoApiNetworkMock,
        todoDataVariantCreator,
      }) => {
        // ── Phase 1: Configuration ──────────────────────────────────
        const data = todoDataVariantCreator.createValidData();
        await todoApiNetworkMock
          .withSuccessFetchResponse()
          .withErrorResponse("POST")
          .mock();

        // ── Phase 2: Execution ──────────────────────────────────────
        await todoPage.open();
        await todoPage.createTodo(data);
        await todoPage.assertCreationFailed();
      });
    });
  });
});
