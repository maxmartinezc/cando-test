import { test } from "../fixtures/todos-list.fixtures";

test.describe("Todos List Page", () => {
  test.describe("when the list has items", () => {
    test.describe("with three todos", () => {
      test("renders one row per todo", async ({
        todosListPage,
        todosListApiNetworkMock,
        todosListDataVariantCreator,
      }) => {
        // ── Phase 1: Configuration ──────────────────────────────────
        const items = todosListDataVariantCreator.createManyTodos(3);
        await todosListApiNetworkMock.withTodos(items).mock();

        // ── Phase 2: Execution ──────────────────────────────────────
        await todosListPage.open();
        await todosListPage.assertShowsTodos(3);
        await todosListPage.assertRowDisplays(0, items[0].text);
      });
    });

    test.describe("with a single done todo", () => {
      test("renders the row with the todo's text", async ({
        todosListPage,
        todosListApiNetworkMock,
        todosListDataVariantCreator,
      }) => {
        // ── Phase 1: Configuration ──────────────────────────────────
        const item = todosListDataVariantCreator.createDoneTodo({ text: "Ship release notes" });
        await todosListApiNetworkMock.withTodos([item]).mock();

        // ── Phase 2: Execution ──────────────────────────────────────
        await todosListPage.open();
        await todosListPage.assertShowsTodos(1);
        await todosListPage.assertRowDisplays(0, "Ship release notes");
      });
    });
  });

  test.describe("when the list is empty", () => {
    test("shows the empty state", async ({
      todosListPage,
      todosListApiNetworkMock,
    }) => {
      // ── Phase 1: Configuration ──────────────────────────────────
      await todosListApiNetworkMock.withNoTodos().mock();

      // ── Phase 2: Execution ──────────────────────────────────────
      await todosListPage.open();
      await todosListPage.assertEmptyState();
    });
  });
});
