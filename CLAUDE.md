# CLAUDE.md

This repository implements **CANDO-TEST**, a structured architecture for UI test automation. This file enforces the architecture at the working level. The canonical specification is [CANDO-TEST.md](./CANDO-TEST.md); the visual implementation guide is in [README.md](./README.md).

When working in this repo, you must:
1. Treat CANDO-TEST.md as the source of truth for any rule question.
2. Follow the file and naming conventions in this document.
3. Refuse to violate the boundaries listed under **Hard Boundaries** below; if a user request implies a violation, surface it before proceeding.

---

## Vocabulary

- **Assessment** — the architectural unit (a `test()` in Playwright terms). One assessment verifies one observable outcome under one set of conditions.
- **Domain** — a cohesive user-facing feature area whose Assessments, Page Objects, Network Mocks, and Data Variants evolve together. Feature-oriented, **not** route-oriented.
- **Layer** — Components (locators + element-level interaction), Page Objects (page-level orchestration), Assessments (intent), plus support layers (Network Mocks, Data Variant Creators) and the composition root (Fixtures).

---

## Hard Boundaries (refuse violations)

These cannot be relaxed for convenience. If a request would breach one, surface it explicitly.

1. **No imports from any target application repository.** This test repository defines its own types and asserts the *observed contract* — never the application's internals. Drift is intentional. (Test Repository Autonomy)
2. **No raw automation primitive destructuring in Assessments.** Never `async ({ page, request, context, ... }) => {}` in a `*.spec.ts` file; only the named domain collaborators the fixture exposes. (Rule 6)
3. **No imports of `test` or `expect` directly from `@playwright/test` in Assessments.** Always import from the domain fixture. (Rule 3)
4. **No hardcoded test data (strings, dates, numbers, object literals) in Assessments.** Use a Data Variant Creator — optionally with a scoped-override argument. (Rule 10)
5. **No assertions inside Data Variant Creators.** Creators are pure data factories. Language-level guarantees (throws, type system) only. (Assertion Ownership, State and Isolation)
6. **No locator or test-framework API references in Page Objects.** Page Objects coordinate Components; element-level interaction lives in Components. (Rule 7)
7. **No Page Object composing another Page Object.** Reusable page regions are Components; cross-page navigation triggers a transition without returning the next Page Object. The fixture constructs every Page independently. (Rule 7)
8. **No `beforeEach` for dependency construction.** All dependencies are wired in the domain fixture. (Rule 2)
9. **No mandatory Builder or Component interface** unless the trigger fires (interfaces: 2+ implementations of the same slot; builders: 2+ optional sub-Components, 3+ structural knobs, or conditional construction). (Rules 11, 12)

---

## File and Naming Conventions

| What | Location | Naming |
|---|---|---|
| Assessment | `src/<domain>/assessments/` | `*.spec.ts` |
| Domain Component | `src/<domain>/components/` | `*.component.ts`, class `Pascal<Name>Component` |
| Page Object | `src/<domain>/objects/pages/` | `*.page.ts`, class `Pascal<Name>Page` |
| Domain Fixture | `src/<domain>/fixtures/` | `<domain>.fixtures.ts`, exports `test` and `expect` |
| Network Mock | `src/<domain>/networkMocks/` | `*.network-mock.ts`, class `Pascal<Name>ApiNetworkMock` |
| Data Variant Creator | `src/<domain>/dataVariants/` | `*-data-variant.creator.ts`, class `Pascal<Name>DataVariantCreator` |
| Shared base Component | `src/shared/components/` | `base-*.component.ts` |
| Shared Page base | `src/shared/objects/pages/` | `base.page.ts` |
| Shared session fixture | `src/shared/fixtures/` | `session.fixture.ts` |
| Shared network-mock base | `src/shared/networkMocks/` | `base.network-mock.ts` |

Only files inside `assessments/` are discovered as tests (`testMatch: '**/assessments/**/*.spec.ts'` — Rule 14).

---

## Common Operations

### Add a new test to an existing domain

1. Open `src/<domain>/assessments/<existing>.spec.ts` (or create a new file matching `*.spec.ts`).
2. Import `test` from `../fixtures/<domain>.fixtures` — never from `@playwright/test`.
3. Use the four-level describe grammar: `feature → action → condition → outcome`.
4. Phase 1 (Configuration): call a Data Variant Creator method; queue Network Mock responses.
5. Phase 2 (Execution): call Page Object methods; assert via Page Object / Network Mock methods.
6. **Do not** introduce a Builder or interface to support this test. Pass scenario data at execution time as a method argument.

### Add a field to an existing Component

1. Locate `src/<domain>/components/<name>.component.ts`.
2. Add the locator definition in the constructor (using the same locator strategy as siblings — see Locator Philosophy in the spec).
3. Update the `fill(data)` method to handle the new field.
4. If a new assertion is needed and it is element-scoped, add it on the Component. If it is page-scoped, add it on the Page Object.
5. Update the Data Variant Creator's type and `createBaseData` to include the new field.
6. Update assessments only if they need to exercise the new field.

### Add a new feature domain

1. Create the folder skeleton mirroring `src/todo/` or `src/todos-list/`.
2. **Component** — extend the appropriate shared base (`BaseFormComponent`, `BaseTableComponent`); supply locator wiring only.
3. **Page Object** — extend `BasePage`; accept Component(s) via constructor; methods take scenario data at execution time.
4. **Network Mock** — extend `BaseNetworkMock`; add semantic helper methods (`withSuccessFetchResponse`, `withExpiredSession`, etc.).
5. **Data Variant Creator** — named methods per scenario; `createBaseItem(overrides?)` internally; variants accept scoped overrides.
6. **Fixtures** — `import { test as session } from "../../shared/fixtures/session.fixture"; export const test = session.extend<…>({ … }); export { expect } from "@playwright/test";`.
7. **Assessments** — import `test` from the domain fixture only.
8. Confirm the runner's discovery covers the new domain (no config change needed if `testMatch` is `**/assessments/**/*.spec.ts`).

Full checklist: see [CANDO-TEST.md New Domain Checklist](./CANDO-TEST.md#new-domain-checklist).

### Add a shared base Component

Only when a second domain would otherwise duplicate the same interaction protocol. The shared layer grows by **extraction**, not speculation. Keep new bases shallow and protocol-oriented; do not extend a base to create deeper variants (Rule 5).

### Add a Network Mock helper

Helpers may be domain-named (`withExpiredSession`, `withNoTodos`). They specify HTTP response shape for a named outcome; they must not drive Page Objects or coordinate user workflows. The Network Mock layer answers *"what does the network do?"* — never *"what does the user do?"*.

---

## Common Mistakes (do not produce these)

**Don't:** `test("…", async ({ page }) => { await page.click("button") })` inside an Assessment.
**Do:** call a Page Object method that calls a Component method that uses the locator.

**Don't:** `import { test } from "@playwright/test";` inside an Assessment.
**Do:** `import { test } from "../fixtures/<domain>.fixtures";`.

**Don't:** `await todoPage.createTodo({ text: "x", dueDate: new Date(…) })` (inline literal).
**Do:** `const data = todoDataVariantCreator.createValidData(); await todoPage.createTodo(data);` — optionally with scoped overrides `createValidData({ priority: "high" })`.

**Don't:** Introduce a `TodoPageBuilder` with a `withFormData(data).build()` chain.
**Do:** Construct the Page in the fixture; pass data as a method argument at execution time.

**Don't:** Create `ITodoFormComponent` when there is only one `TodoFormComponent` implementation.
**Do:** Accept the concrete class directly in the Page Object constructor.

**Don't:** Make a Page Object method return another Page Object (`openSettings(): SettingsPage`).
**Do:** Trigger the navigation; let the next Assessment construct the next Page via its own fixture.

**Don't:** Put `expect(...)` inside a Data Variant Creator method.
**Do:** If construction can fail, throw. If you need an assertion, do it in the Assessment via Page Object or Network Mock methods.

**Don't:** Reuse a Component across domains by importing it from one domain into another.
**Do:** Move shared interaction protocol into a `src/shared/components/base-*.component.ts`; each domain extends it.

**Don't:** Use `beforeEach` to construct a Page Object.
**Do:** Add the Page Object as a fixture in `<domain>.fixtures.ts`; destructure it from the test function.

---

## Verification Commands

After making changes, the user may ask you to run:

- `npx playwright test --list` — confirms all assessments are discovered and parseable.
- `npx playwright test --project=chromium` — runs the suite (only if a real application is configured; the reference example does not point at a live app).
- `grep -rn "import.*@playwright/test" src/<domain>/assessments/` — should return zero matches.
- `grep -rn "@playwright/test" src/<domain>/` — should match only the domain fixture file.

---

## When in Doubt

If a request is ambiguous or might violate the framework, ask before proceeding. Don't introduce a Builder, interface, or opt-out (Rule 13) on speculation — these have explicit triggers; if the trigger isn't documented as fired, don't add the layer. When the user asks for something the framework would forbid, surface the rule by name (e.g. "this would violate Rule 7 because Pages coordinate Components, not other Pages") and propose the framework-aligned alternative.
