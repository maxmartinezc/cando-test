# UI Test Integration

Playwright-based UI automation suite built on **[CANDO-TEST](./CANDO-TEST.md)** — a structured approach to test automation that enforces dependency direction, layer ownership, test repository autonomy, and long-term maintainability.

For the full framework specification (rules, ownership semantics, and rationale), see **[CANDO-TEST.md](./CANDO-TEST.md)**.

## Stack

- [Playwright](https://playwright.dev/) — browser automation and test runner (one possible reference implementation; the framework itself is portable across tools)
- [Faker.js](https://fakerjs.dev/) — test data generation
- TypeScript

---

## Project Structure

```
src/
  shared/                             # Cross-domain infrastructure
    components/                       # Shared base Components (own interaction protocols)
      base-form.component.ts
      base-table.component.ts
    fixtures/
      session.fixture.ts              # Shared session fixture (auth, base URL, cross-cutting setup)
    networkMocks/
      base.network-mock.ts            # Abstract HTTP interception base
    objects/
      pages/
        base.page.ts                  # Abstract Page base class
    types/
      network-mock-options.type.ts    # NetworkMockOptions type

  <domain>/                           # One folder per feature
    assessments/                      # A — Test cases
    components/                       # C — Domain Components (extend shared bases)
    dataVariants/                     # D — Test data factories
    fixtures/                         # IoC composition root (extends session fixture)
    networkMocks/                     # N — HTTP mock definitions
    objects/
      pages/                          # O — Page Object actions (Builders are opt-in; not used here)
```

Two reference domains are included:

- **`src/todo/`** — single-form CRUD-style page using `BaseFormComponent`.
- **`src/todos-list/`** — list page using `BaseTableComponent`. The two domains share the same shared bases and session fixture, demonstrating reuse.

---

## How Components Interact

Three views of the same architecture: a static composition map, a runtime sequence, and a "where do I edit?" table.

### Composition map

How the files in a single domain connect, and how a domain reaches into `src/shared/`:

```mermaid
flowchart LR
    subgraph Domain["src/&lt;domain&gt;/"]
        Spec["Assessment<br/>*.spec.ts"]
        Fix["Domain Fixture<br/>*.fixtures.ts"]
        Page["Page Object<br/>*.page.ts"]
        Comp["Domain Component<br/>*.component.ts"]
        Mock["Network Mock<br/>*.network-mock.ts"]
        Data["Variant Creator<br/>*-data-variant.creator.ts"]
    end

    subgraph Shared["src/shared/"]
        Session["Session Fixture<br/>session.fixture.ts"]
        Bases["BaseFormComponent /<br/>BaseTableComponent"]
        BasePage["BasePage"]
        BaseMock["BaseNetworkMock"]
    end

    Spec -- "imports test" --> Fix
    Fix -- "extends" --> Session
    Fix -- "injects" --> Page
    Fix -- "injects" --> Mock
    Fix -- "injects" --> Data
    Page -- "extends" --> BasePage
    Page -- "composes" --> Comp
    Comp -- "extends" --> Bases
    Mock -- "extends" --> BaseMock
```

### Runtime flow — what happens when one Assessment runs

```mermaid
sequenceDiagram
    autonumber
    participant Spec as Assessment
    participant Fix as Domain Fixture
    participant Sess as Session Fixture
    participant Page as Page Object
    participant Comp as Component
    participant Mock as Network Mock
    participant Browser

    Spec->>Fix: import test from domain fixture
    Fix->>Sess: extend(session)
    Sess->>Browser: seed auth state (init script)
    Fix->>Page: construct(page, Component)
    Fix->>Mock: construct(page)

    Note over Spec: Phase 1 — Configuration
    Spec->>Spec: data = variantCreator.createValidData()
    Spec->>Mock: withSuccessResponse().mock()
    Mock->>Browser: page.route(...)

    Note over Spec: Phase 2 — Execution
    Spec->>Page: open()
    Page->>Browser: page.goto(url)
    Spec->>Page: createTodo(data)
    Page->>Comp: fill(data) then submit()
    Comp->>Browser: locator.fill / button.click
    Browser->>Mock: HTTP request intercepted
    Mock-->>Browser: queued response
    Spec->>Page: assertCreatedSuccessfully()
    Page->>Comp: assertCreatedSuccessfully()
    Comp->>Browser: expect(alert).toHaveText(...)
```

### Where do I edit?

| If you want to… | Edit this |
|---|---|
| Add a new test scenario | `src/<domain>/assessments/*.spec.ts` |
| Add or change a form field / table column | `src/<domain>/components/*.component.ts` |
| Add a user-language Page method (`createTodo`, `assertCreatedSuccessfully`, etc.) | `src/<domain>/objects/pages/*.page.ts` |
| Add a named test-data scenario | `src/<domain>/dataVariants/*-data-variant.creator.ts` |
| Add a semantic HTTP-mock helper (`withExpiredSession`, `withNoTodos`, etc.) | `src/<domain>/networkMocks/*.network-mock.ts` |
| Wire a new domain-level dependency or fixture | `src/<domain>/fixtures/*.fixtures.ts` |
| Add cross-cutting auth / base URL / cache setup | `src/shared/fixtures/session.fixture.ts` |
| Add a new reusable interaction protocol (e.g. `BaseDialogComponent`) | `src/shared/components/*.component.ts` |
| Add a Page-level primitive shared by every domain Page | `src/shared/objects/pages/base.page.ts` |
| Change the HTTP-mock queue/response mechanism | `src/shared/networkMocks/base.network-mock.ts` |

If your change touches multiple rows of this table for a single feature, you are likely making one Assessment-level change that the framework structurally splits across layers — that's the framework working as intended, not friction.

---

## How an Assessment Works

An Assessment has two distinct phases:

```typescript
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
  });
});
```

**Phase 1 (Configuration)** declares preconditions: select the data variant, queue network responses.
**Phase 2 (Execution)** performs the scenario and asserts the observable outcome. Scenario data is passed at execution time as method arguments (`createTodo(data)`), not stitched into Page construction.

Assessments import `test` from the domain fixture — never directly from `@playwright/test` (Rule 3).

---

## Dependency Composition

```
todo.spec.ts
  └── imports test from todo.fixtures.ts
        └── extends src/shared/fixtures/session.fixture.ts   # auth, base URL, cross-cutting
              ├── injects TodoPage
              │     └── composes TodoFormComponent (extends BaseFormComponent<TodoForm>)
              ├── injects TodoApiNetworkMock (extends BaseNetworkMock)
              └── injects TodoDataVariantCreator
```

- Domain fixtures **extend** the shared session fixture (Rule 4).
- Domain Components **extend** shared base Components (Rule 5).
- Page Objects accept Components via constructor injection — wired by the fixture (Rule 2).
- Component interfaces and Builders are **opt-in**: neither appears in the reference example because neither qualifies (single implementation, single Component per Page).

---

## Network Mock Sequencing

Responses are queued per HTTP method and consumed in order. The last response is sticky.

```typescript
await todoApiNetworkMock
  .withSuccessFetchResponse()   // GET call 1 → 200
  .withErrorResponse("POST")    // POST → 500
  .mock();
```

---

## Running Tests

> **Note** — this repository is a structural reference for the CANDO-TEST framework, not a runnable end-to-end suite. There is no `baseURL`, no `webServer`, and no application behind the Page Objects, so `npx playwright test` will report every Assessment as failed out of the box. That is expected. To exercise the suite, point [playwright.config.ts](./playwright.config.ts) at a real Todo application (set `use.baseURL`, optionally add a `webServer` block) and ensure the routes mocked under each domain's `networkMocks/` match what that application calls.

```bash
# All browsers
npx playwright test

# Chromium only
npx playwright test --project=chromium

# A specific domain
npx playwright test src/todo
npx playwright test src/todos-list

# List all discovered tests without running
npx playwright test --list

# Open the HTML report after a run
npx playwright show-report
```

Only files inside `assessments/` directories are treated as tests (`testMatch: '**/assessments/**/*.spec.ts'`) — see Rule 14.

---

## Adding a New Feature Domain

Mirror one of the existing domain folders. The default path requires **no** Builder and **no** Component interface — both are added later only if the triggers in Rules 11 and 12 fire.

```
src/<feature>/
  assessments/
  components/                          # extend shared bases when applicable
  dataVariants/
  fixtures/                            # extends session.fixture
  networkMocks/
  objects/
    pages/                             # builders/ added only if Rule 12 triggers
```

1. **Component** — extend the appropriate shared base (`BaseFormComponent`, `BaseTableComponent`, etc.); supply only locator wiring.
2. **Page Object** — extend `BasePage`, accept the Component(s) via constructor; expose user-language methods that take scenario data at execution time.
3. **Network Mock** — extend `BaseNetworkMock`; add semantic helper methods (`withNoTodos`, `withFetchError`, etc.).
4. **Data Variant Creator** — named methods per scenario; `createBaseItem(overrides?)` internally; variants accept scoped overrides.
5. **Fixtures** — `extend` the shared session fixture, wire dependencies via `test.extend()`, export `test` and re-export `expect`.
6. **Assessments** — import `test` from the domain fixture only; nested describes: feature → action → condition → outcome.

Follow the [New Domain Checklist in CANDO-TEST.md](./CANDO-TEST.md#new-domain-checklist) for the full step list.
