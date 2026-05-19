# CANDO-TEST Framework Specification

## What Is CANDO-TEST?

CANDO-TEST is a structured approach to UI test automation. It defines a set of layers, rules, and conventions that keep test code clear, maintainable, and scalable regardless of the UI automation tool used.

It is not a library. It is a **philosophy and a structure** — a set of layered responsibilities, dependency rules, and composition principles that bring clarity and discipline to any UI automation effort.

CANDO-TEST is **portable at the architectural level**: its layers, rules, and dependency direction apply across automation tools. The concrete primitives in any reference implementation (this repository uses Playwright) adapt to whichever tool is in use; the architecture does not change.

CANDO-TEST is **target-agnostic** in a separate sense: the test repository is its own project, with its own lifecycle and ownership, and observes the application under test only through the running browser. The framework never assumes structural mirroring of, or imports from, the application repository.

The name stands for the five core building blocks:

| Letter | Layer | Responsibility |
|---|---|---|
| **C** | Components | Reusable UI building blocks — locators, element-level interactions, element-level assertions. Domain Components extend shared base components that own the interaction protocol. |
| **A** | Assessment | Test cases — what behaviour to verify and under what conditions |
| **N** | Network Emulation | HTTP interception and controlled response simulation |
| **D** | Data Variant Creators | Typed test data generation across all scenarios |
| **O** | Objects | Page Objects (user-language page abstractions) and, when justified, Page Object Builders (structural composition) |

A sixth layer, **Fixtures**, serves as the Inversion of Control (IoC) composition root. Domain fixtures extend a shared session fixture for cross-cutting concerns. It is not part of the acronym but is essential to the architecture at scale.

---

## Philosophy

> "Test code is production code. It deserves the same engineering discipline."

CANDO-TEST is built on four principles:

1. **Single responsibility per layer.** Each layer owns one concern. Components own locators. Assessments own intent. No layer reaches into another's concern.
2. **Dependencies flow downward only.** Assessments depend on Page Objects. Page Objects depend on Components. Nothing below knows about anything above.
3. **Composition over duplication.** Reusable behavior lives in shared bases and inherited fixtures. Domain layers extend those bases to declare only what is unique to the domain.
4. **IoC over manual wiring.** Dependencies are injected via Fixtures. Assessments never instantiate infrastructure.

---

## The Two-Phase Assessment

An Assessment has two distinct phases. Recognising this distinction prevents confusion about why "setup code" appears in a test — it is not noise, it is structured intent.

The two-phase view is a **reading convention** — a sharpened restatement of the classical Arrange / Act+Assert pattern, tuned for the vocabulary of CANDO-TEST. It is not a separate architectural feature.

### Phase 1 — Configuration

The assessment declares **what** it is testing and **under what conditions**:
- Select the data variant from the DataVariantCreator
- Configure scenario data passed to the Page Object actions
- Queue the network responses via the Network Mock

This is the explicit declaration of preconditions. It answers: *"Given these conditions..."*

### Phase 2 — Execution

The assessment performs the scenario and verifies the outcome:
- Open the page
- Perform the user action (passing scenario data as method arguments)
- Assert the observable result

This answers: *"...when the user does X, then Y is visible."*

```typescript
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
```

Both phases belong in the Assessment. Configuration is not setup leak — it is the scenario declaration.

---

## Layered Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Assessment (A)                    │
│       Phase 1: Configuration | Phase 2: Execution    │
├──────────────────────────────────────────────────────┤
│                  Domain Fixtures                     │
│                      extends                         │
│              Shared Session Fixture                  │
│            IoC Composition Root / DI Layer           │
├──────────────────────────────────────────────────────┤
│                    Objects (O)                       │
│         Page Objects · Builders (opt-in)             │
├──────────────────────────────────────────────────────┤
│                  Components (C)                      │
│              Domain Components                       │
│                      extends                         │
│            Shared Base Components                    │
├────────────────────────┬─────────────────────────────┤
│    Network Mocks (N)   │   Data Variants (D)         │
└────────────────────────┴─────────────────────────────┘
```

---

## Dependency Direction

Dependency direction is the framework's primary architectural invariant. Every rule below either follows from it or protects it.

```
Assessment
    ↓
Page Objects
    ↓
Components (Domain → Shared Base)
```

**Downward only.** Lower layers never import from higher layers:

- Assessments depend on Page Objects.
- Page Objects depend on Components.
- Domain Components extend (depend on) Shared Base Components.

**Orthogonal support layers.** Network Mocks (N) and Data Variant Creators (D) are not vertical layers. They are consumed by Assessments — and Network Mocks may also be wired through Fixtures — but they do not participate in the Assessment → Page Object → Component chain. Page Objects and Components have no knowledge of them.

**Fixtures are the composition root.** Fixtures reach into every layer to wire dependencies for an Assessment, but they are not depended upon by Page Objects, Components, Network Mocks, or Data Variant Creators. Only Assessments depend on their domain fixture.

**Forbidden imports:**

- Components importing Page Objects, Assessments, Network Mocks, or Data Variant Creators
- Page Objects importing Assessments or Network Mocks
- Data Variant Creators importing anything beyond their own domain types and standard data libraries (purity)
- Network Mocks importing Page Objects, Components, or Data Variant Creators
- Any Assessment importing the test framework's `test` or `expect` directly (Rule 3)

**Why this matters:** A layered system's durability depends on its dependency direction. When the invariant breaks, every other rule erodes — Components grow knowledge of the Pages that use them, abstractions stop being substitutable, and the framework collapses into a graph of mutual coupling. Naming the direction explicitly makes the invariant inspectable.

---

## Test Repository Autonomy

The test repository observes the application under test only through the running browser. It does not import runtime code, schemas, components, utilities, or types from the application repository.

**Duplication at the boundary is intentional.** The test repository defines its own types for the data it produces and the surfaces it interacts with. When the application's internals diverge from the test repository's types, the test fails — and that failure is exactly the observable contract being asserted. A test repository that imports the application's schemas asserts only that the application is consistent with itself, not that the application is correct.

**Practical consequence across layers:**

- **Data Variant Creators** own their own types (Rule 10). They never import application DTOs or Zod schemas.
- **Page Objects** describe pages in terms of user-facing concepts, not the application's internal models.
- **Network Mocks** describe the HTTP shapes the test repository chooses to assert, not the application's serialization classes.
- **Components** locate elements through the rendered DOM, not through application component types or props.

**Why this matters:** UI test suites most commonly fail when they become coupled to implementation internals — when refactoring a server-side schema breaks tests that never touched the UI. Autonomy at the test-repository boundary keeps the test suite asserting the *contract* of the application, not its *internal shape*.

---

## The 14 Rules

### Rule 1 — One Domain, One Folder

All CANDO-TEST layers for a single application feature live in one domain folder. Assessments, Components, Network Mocks, Data Variants, Fixtures, and Objects for a feature are co-located — not scattered across top-level layer directories.

**A domain** is a cohesive user-facing feature area whose Assessments, Page Objects, Network Mocks, and Data Variants evolve together. **Domains are feature-oriented, not route-oriented.** A domain may span multiple routes (e.g. `cases` covering list, new, and edit pages), or a single route may span multiple domains (e.g. a dashboard composed of feature widgets). Cohesion of change — what is added, modified, and removed together — defines the boundary. Technical-layer grouping (`src/pages/`, `src/components/`) and route mirroring are anti-patterns: they place files together by what they *are* rather than by what they *belong to*.

**Why it matters:** Domain locality means understanding, modifying, or deleting a feature requires touching one folder, not six. New engineers find everything they need without a map.

✅ Do: `src/auth/assessments/`, `src/auth/components/`, `src/auth/fixtures/`
❌ Don't: `src/assessments/auth-login.spec.ts`, `src/components/login-form.component.ts`

---

### Rule 2 — Fixtures Are the Composition Root

All CANDO-TEST dependencies (Page Objects, Network Mocks, Data Variant Creators) are provided via framework fixtures. `beforeEach` is never used to construct or inject test dependencies. The domain fixture file is the single composition root for that domain.

**Why it matters:** Fixtures provide correct per-test lifecycle, automatic cleanup, and a single place to understand what a domain's tests depend on. `beforeEach` wiring scattered across spec files does not.

✅ Do: Destructure the domain collaborators (`todoPage`, `todoApiNetworkMock`, etc.) from the test function
❌ Don't: Construct Page Objects manually inside a `beforeEach` hook

---

### Rule 3 — Assessments Import from Domain Fixtures Only

An Assessment file never imports `test` or `expect` directly from the test framework package. It always imports from its domain's fixture file. The fixture re-exports `expect` for convenience.

**Why it matters:** This single constraint enforces Rules 1 and 2 simultaneously. If an Assessment imports `test` or `expect` directly from the test framework package, it is bypassing the IoC layer and the domain boundary.

✅ Do: `import { test } from "../fixtures/<domain>.fixtures";`
❌ Don't: Import `test` or `expect` from the test framework package inside an Assessment

---

### Rule 4 — Session Is a Shared Fixture

Cross-cutting test infrastructure — authentication state, API base URL, common headers, framework-level cache resets, global setup that every domain needs — lives in a shared session fixture at `src/shared/fixtures/session.fixture.ts`. Domain fixtures extend the session fixture; they do not reimplement its concerns.

**Why it matters:** Without a shared session fixture, every domain duplicates the same cross-cutting setup. The duplication is hard to keep consistent and grows with every new domain. A single shared fixture means cross-cutting concerns are defined once and inherited by every Assessment in the suite.

✅ Do:
```typescript
// src/shared/fixtures/session.fixture.ts
export const test = base.extend<{...}>({ /* auth, base url, cache reset */ });

// src/todo/fixtures/todo.fixtures.ts
import { test as session } from "../../shared/fixtures/session.fixture";
export const test = session.extend<{...}>({ /* domain-specific only */ });
```

❌ Don't: Re-wire authentication, base URL, or cache state inside every domain fixture file.

---

### Rule 5 — Components Are Composable from Shared Bases

A Component declares **what** the locators are; a shared base Component owns **how** the interaction is performed. Domain Components extend shared bases that own the interaction protocol for a class of UI widget; the domain Component supplies the locator wiring for its specific widget.

**Shared bases stay shallow and protocol-oriented.** When a base needs richer behaviour, prefer composition over deeper inheritance chains. A shared base may compose other shared bases, sibling protocols, or shared helpers — provided the dependency direction remains downward and acyclic. Deep inheritance chains (a base extended by a variant, extended by another variant, extended again) recreate the OOP-hierarchy coupling problems the layered architecture is meant to avoid: behaviour spread across multiple levels lives in places no one can find.

**Domain Components may compose other domain Components** when the composed Components represent stable subregions of the same page surface — for example, a `CheckoutFormComponent` composing `AddressSectionComponent` and `PaymentSectionComponent`. Composition stays downward and acyclic. Composed Components remain at the element-interaction layer; they never take on page-level orchestration responsibilities, which belong to Page Objects (see Rule 7).

**Why it matters:** The Component layer earns its keep through reuse. Without shared bases, every domain Component reimplements the same fill/submit/assert protocol, and bug fixes to one protocol implementation don't propagate. Shared bases concentrate the protocol logic; domain Components stay thin and easy to write. Keeping the bases shallow keeps the protocol legible — deep hierarchies put behaviour in places no one can find. Allowing Component-on-Component composition recognises that real UI subregions are themselves composable; blocking it would push that composition either into Pages (orchestration leak) or into copy-paste.

✅ Do:
```typescript
class CaseFormComponent extends BaseFormComponent<CaseFormData> {
  async fill(data: CaseFormData) { /* domain-specific field wiring */ }
}
```

❌ Don't: Re-implement field-fill, submit, or error-assertion logic in every domain Component.

---

### Rule 6 — Assessments Drive Behavior, Not Structure

Assessments interact only with the domain-level collaborators the fixture exposes — Page Objects, Data Variant Creators, and Network Mocks. They never destructure the underlying automation tool's runtime primitives (page or browser handles, request clients, contexts, and equivalents) from the test function, never reference Components or locators, and never call test-framework assertion APIs directly. The Configuration phase declares preconditions. The Execution phase expresses user intent.

**Why it matters:** Keeps Assessments readable as specifications. When a UI element changes, only the Component needs updating — Assessments are unaffected. Reaching past the Object layer for the automation tool's primitives is the most common erosion path: once a single Assessment does it for "just this one thing," the framework's structure stops being load-bearing for that test, and the pattern spreads.

✅ Do: Call domain-level methods on the collaborators the fixture exposes (Page Object actions, Network Mock helpers, Data Variant Creator methods).
❌ Don't: Use the automation tool's locator or DOM-query API directly inside an Assessment — locators belong in Components.
❌ Don't: Destructure the automation tool's runtime primitives from the test function. Interact only through the named domain collaborators the fixture exposes. Rule 13 is the only legitimate exception, and the opt-out is documented at the file header.

---

### Rule 7 — Page Objects Speak User Language

Page Objects expose meaningful user actions and own **page-level orchestration**: navigation, URL state, modal and toast coordination, cross-component sequencing, and full-page transitions. Page Objects do **not** own element-level interaction primitives — filling inputs, clicking buttons, reading text from individual locators — which belong in Components. Method names describe what a user does, not how the UI is built.

**Page Objects coordinate Components, not other Page Objects.** A Page Object may inject and orchestrate multiple Components within its own page surface, but does not compose other Page Objects as reusable subtrees. Reusable page regions belong in Components (which may themselves compose smaller Components per Rule 5). Cross-page navigation triggers a transition but does not return or own the next Page Object — each Page is constructed independently by its domain fixture. Nested Page Object graphs recreate the structural coupling the Component/Page split is designed to avoid.

**Why it matters:** The split prevents two opposite failure modes. Without it, Components grow bloated with orchestration that has no element-level scope, or Pages leak locator knowledge that should be encapsulated. Without the Page-composition restriction, navigation graphs replace user-intent vocabulary with structural plumbing. With both, each layer changes for one reason: Components change when an element changes; Pages change when a user-level workflow changes.

✅ Do: `createTodo(data)`, `assertCreatedSuccessfully()`, `navigateToSettings()`, `waitForCreationToast()`
❌ Don't: `clickSubmitButton()`, `fillTextField("alias", "...")` — methods that name element-level interactions instead of user intent.
❌ Don't: `dashboardPage.openSettings(): SettingsPage` — composing Page Objects through return values. Trigger the transition; let the fixture construct the next Page.

---

### Rule 8 — Reuse Before Rewrite

Components, Data Variant Creators, shared base Components, and Network Mocks are designed for reuse. If something already exists, extend or configure it — do not duplicate it.

**Why it matters:** Minimises the blast radius of change. When a selector, protocol, or data shape changes, one update propagates everywhere.

✅ Do: Add a named variant to the existing `DataVariantCreator`
❌ Don't: Hardcode data inline when a creator already exists

---

### Rule 9 — Don't Overbuild UI Pieces

Create a domain Component when a UI region has interaction logic worth encapsulating and reusing, and the shared bases don't already cover it. Not every UI element needs its own class. A Component earns its existence through (a) reuse, (b) non-trivial interaction logic, or (c) being a natural domain seam.

**Why it matters:** Over-granular Components create more surface area to maintain than they save.

✅ Do: Create a `CheckoutFormComponent` for a multi-step form with validation
❌ Don't: Create a `PageTitleComponent` that wraps a single `h1` locator

---

### Rule 10 — Test Data Lives in Variant Creators

All test data is generated by Data Variant Creators. Each named method represents one input **scenario** — `createValidData()`, `createInvalidData()`, `createWithSpecialCharacters()`, `createWithPastDueDate()`, and so on. The name carries the scenario's intent.

**Variants accept scoped overrides.** A variant method may take a partial-override argument so an assessment can pin a specific value within the scenario: `createValidData({ priority: "high" })` reads as *"the valid scenario, with priority pinned to high."* The override is a dimension within the scenario, not a replacement for it. Assessments never construct test data wholesale via inline object literals — the scenario must come from a named variant.

**DataVariantCreators own their types** (see Test Repository Autonomy). Types are defined inside the test repository; never imported from the application under test.

**Why it matters:** Centralised, named data makes scenarios explicit and reusable. Scoped overrides prevent creator explosion (one named method per cell of a combinatorial matrix) without sacrificing scenario clarity.

✅ Do: `createValidData()`, `createValidData({ priority: "high" })`, `createWithSpecialCharacters()`
❌ Don't: `{ text: "my todo", dueDate: new Date("2024-01-01"), priority: "high" }` inline in a test (no scenario reference), or `import type { CaseFormInput } from "<some-target-app>/schemas"`.

---

### Rule 11 — Component Interfaces Are Opt-In

When multiple Component implementations exist for the same Page slot — for example, an accessible variant of the same form — declare an interface and have the Page Object accept the interface. When there is only one implementation, accept the concrete class.

**Why it matters:** Interfaces decouple Page logic from Component implementation, which has value when alternative implementations actually exist. Mandating interfaces for every single-implementation Component creates ceremony without payoff.

**When to use:** Two or more implementations of the same Component slot.
**When not to use:** A single implementation. Add the interface later if a second implementation appears.

✅ Do (multiple implementations): Page Object constructor accepts the Component slot as an interface — `constructor(..., private readonly form: ITodoFormComponent)`
✅ Do (single implementation): Page Object constructor accepts the concrete Component class — `constructor(..., private readonly form: TodoFormComponent)`

---

### Rule 12 — Builders Are Opt-In for Structural Composition

A Page Object Builder is introduced only when a Page composes 2 or more optional sub-Components, OR has 3 or more structural construction knobs, OR requires conditional construction logic. For Pages with a single Component or fixed structure, the fixture constructs the Page directly.

**Builders compose structure, not data.** Scenario data is passed to Page Object methods at execution time as method arguments — never as builder configuration. `withFormData()` and similar data-injection builder methods are out of scope for CANDO-TEST.

**Why it matters:** A Builder that wraps a single constructor call is `new` with extra steps. Mixing structural composition with data injection in the same fluent chain makes both concerns harder to reason about. Builders earn their existence through real composition complexity.

**When to use:** 2+ optional Components, 3+ structural knobs, or conditional construction.
**When not to use:** Single Component, fixed structure, or to inject scenario data.

✅ Do (justified Builder):
```typescript
const page = checkoutPageBuilder
  .withPaymentComponent(stripePayment)
  .withShippingComponent(domesticShipping)
  .withGuestCheckout()
  .build();
await page.placeOrder(orderData); // data passed at execution time
```

❌ Don't (unjustified Builder):
```typescript
const page = todoPageBuilder.withFormData(data).build();
await page.createTodo();
```

When unjustified, prefer:
```typescript
// fixture constructs the page directly
await todoPage.createTodo(data); // data passed at execution time
```

---

### Rule 13 — Opt Out When the POM Metaphor Breaks

Some pages cannot be expressed as a sequence of discrete user-intent calls — graph editors, canvases, complex drag-and-drop interactions, custom-rendered surfaces. For these, the Page Object metaphor produces awkward abstractions that hide more than they reveal. Such pages are explicitly opted out of the standard Object layer.

**Rule 13 is exceptional architecture, not alternative architecture.** It exists for interaction models that fundamentally resist user-intent abstraction. It is not a convenience mechanism for bypassing the Object layer when work is hard, time is short, or a Page is unfamiliar. A domain that finds itself with more opted-out Assessments than standard ones has stopped using CANDO-TEST; the framework is no longer providing structure, it is being routed around.

**An opted-out test** lives in the same domain folder, still uses the domain fixture, still mocks via the domain Network Mock, still draws data from the Data Variant Creator — but performs its interactions with bespoke helpers documented in a header comment on the Assessment file.

**Why it matters:** Forcing the framework onto interactions it doesn't fit produces Page Objects whose method names lie. An honest opt-out, with documented rationale, is more maintainable than a strained abstraction. Protecting the rule from misuse keeps the exception from becoming the rule.

✅ Do: Mark the Assessment with a header comment explaining the opt-out reason, and use bespoke helpers for the unsupported interactions.
❌ Don't: Invent contorted Page Object methods (`dragNodeFromPaletteToCanvasAtPosition(x, y)`) just to keep the framework's surface area uniform.
❌ Don't: Treat Rule 13 as a fast path for any difficult Page. The trigger is *the interaction model resists user-intent abstraction*, not *the work is inconvenient*.

---

### Rule 14 — Enforce Layer Conventions in Configuration

Test runner configuration must enforce the CANDO-TEST folder convention — not merely document it. The runner's test-discovery configuration must restrict discovery to `assessments/` directories only.

**Why it matters:** Conventions enforced in configuration cannot be accidentally violated. Without this, any test file anywhere in the project would run as an Assessment, undermining the structure entirely.

✅ Do: Restrict the runner's test-discovery pattern to `**/assessments/**` only.
❌ Don't: Use the runner's default broad discovery without a pattern filter.

---

## Folder Structure

```
src/
  shared/                             # Cross-domain infrastructure
    components/                       # Shared base Components
      base-form.component.ts          # Form interaction protocol
      base-table.component.ts         # Table interaction protocol
    fixtures/
      session.fixture.ts              # Shared session fixture (auth, base URL, cache)
    networkMocks/
      base.network-mock.ts            # Abstract HTTP interception base
    objects/
      pages/
        base.page.ts                  # Abstract page base class
    types/
      network-mock-options.type.ts    # Shared type definitions

  <domain>/                           # One folder per application feature
    assessments/                      # A — Test cases
    components/                       # C — Domain Components (extend shared bases)
    dataVariants/                     # D — Test data factories
    fixtures/                         # IoC composition root (extends session)
    networkMocks/                     # N — HTTP mock definitions
    objects/
      builders/                       # O — Page Object Builders (opt-in, see Rule 12)
      pages/                          # O — Page Object actions
```

---

## Assessment Structure Convention

Assessments are nested `describe` blocks that read as a specification:

```typescript
test.describe("<Page or Feature>", () => {
  test.describe("<Action being performed>", () => {
    test.describe("<Condition>", () => {
      test("<Observable outcome>", async ({ ... }) => {
        // ── Phase 1: Configuration ────────────────────────────
        // ...
        // ── Phase 2: Execution ────────────────────────────────
        // ...
      });
    });
  });
});
```

| Level | Answers |
|---|---|
| First `describe` | What page or feature is under test? |
| Second `describe` | What action is the user performing? |
| Third `describe` | Under what condition? |
| `test()` | What is the observable result? |

Reading the full test title produces a complete sentence:
> **"Todo Page → when creating a new todo → with valid data → shows a success confirmation."**

**Terminology.** Within this specification the architectural unit is the *Assessment*. Underlying test runners may call the same construct `test`, `it`, or `spec`; the framework keeps a single name to emphasise that an Assessment is a verification of observable behaviour under stated conditions — not just a wrapper around an assertion API.

---

## Shared Composition Primitives

Shared base Components own the interaction protocol for a class of UI widget. They live in `src/shared/components/` and are extended by domain Components.

### `BaseFormComponent<TData>`

Owns the protocol for form-shaped interactions:

```typescript
abstract class BaseFormComponent<TData> {
  constructor(protected readonly page: Page, protected readonly rootTestId: string) {}
  protected field(testId: string): Locator { /* ... */ }
  abstract fill(data: TData): Promise<void>;
  async submit(submitTestId: string): Promise<void> { /* ... */ }
  async assertFieldError(fieldTestId: string, message: string | RegExp): Promise<void> { /* ... */ }
}
```

A domain Component supplies only the `fill` implementation and any domain-specific assertions; the base owns submit and error-assertion behaviour.

### `BaseTableComponent`

Owns the protocol for list/table-shaped interactions: row count, row lookup, cell access, empty-state assertion, row-content assertion. Domain Components supply the test-ID conventions for the specific table.

### `BasePage`

The shared Page base owns **cross-page primitives** — concerns shared by every domain Page Object: URL handling, page-level open/close lifecycle, references to the underlying automation primitive. It does **not** own domain locators (Components do), does **not** centralise assertions (the layer that owns the surface does, per Assertion Ownership), and does **not** become an orchestration dumping ground. A `BasePage` that grows beyond a handful of cross-page primitives is no longer a base — it has become an implicit coordinator, and the work has landed in the wrong layer.

### When to add a new shared base

A new shared base is justified when **two or more domains** would otherwise reimplement the same interaction protocol. Until then, the logic stays in the single domain Component that needs it. The shared layer is grown by extraction, not speculation.

---

## Session and Cross-Domain Fixtures

The composition chain is:

```
base = Playwright's base test object
  ↓ extends (in src/shared/fixtures/session.fixture.ts)
session = base + auth state, base URL, cache reset, framework-level setup
  ↓ extends (in src/<domain>/fixtures/<domain>.fixtures.ts)
<domain>.test = session + domain-specific Page Object, Network Mock, Data Variant Creator
```

```typescript
// src/shared/fixtures/session.fixture.ts
import { test as base } from "@playwright/test";

type SessionFixtures = {
  authToken: string;
};

export const test = base.extend<SessionFixtures>({
  authToken: async ({ page }, use) => {
    // Stub auth: set a fake token before each test.
    const token = "fake-auth-token";
    await page.addInitScript((t) => {
      window.localStorage.setItem("auth_token", t);
    }, token);
    await use(token);
  },
});

export { expect } from "@playwright/test";
```

```typescript
// src/todo/fixtures/todo.fixtures.ts
import { test as session } from "../../shared/fixtures/session.fixture";
import { TodoPage } from "../objects/pages/todo.page";
// ...

export const test = session.extend<TodoFixtures>({
  todoPage: async ({ page }, use) => {
    await use(new TodoPage(page, new TodoFormComponent(page)));
  },
  // ...
});

export { expect } from "@playwright/test";
```

Domain fixtures **never** redefine concerns that already exist in the session fixture.

---

## Component Interface Convention (Opt-In)

Per Rule 11, interfaces are introduced only when multiple Component implementations exist for the same Page slot.

When justified, the convention is:

```typescript
// Exported interface — consumed by Page Objects
export interface ITodoFormComponent {
  submitForm(): Promise<void>;
  assertCreatedSuccessfully(): Promise<void>;
  assertCreationFailed(): Promise<void>;
}

// Exported classes — both implementing the interface
export class TodoFormComponent implements ITodoFormComponent { /* ... */ }
export class AccessibleTodoFormComponent implements ITodoFormComponent { /* ... */ }
```

**Naming convention:** `I<Domain><Role>Component`

| Interface | Implementations |
|---|---|
| `ITodoFormComponent` | `TodoFormComponent`, `AccessibleTodoFormComponent` |
| `ILoginFormComponent` | `LoginFormComponent`, ... |

When a single implementation exists, the Page Object accepts the concrete class directly. The interface is added later if a second implementation appears.

---

## Builder Convention (Opt-In)

Per Rule 12, a Page Object Builder is introduced only when:
- The Page composes **2 or more** optional sub-Components, OR
- The Page has **3 or more** structural construction knobs, OR
- The Page requires **conditional construction** logic (e.g. a debug variant vs. the production variant).

When justified, the convention is:

```typescript
export class CheckoutPageBuilder {
  private payment?: IPaymentComponent;
  private shipping?: IShippingComponent;
  private guestCheckout = false;

  constructor(private readonly page: Page) {}

  withPaymentComponent(c: IPaymentComponent): this { this.payment = c; return this; }
  withShippingComponent(c: IShippingComponent): this { this.shipping = c; return this; }
  withGuestCheckout(): this { this.guestCheckout = true; return this; }

  build(): CheckoutPage {
    if (!this.payment || !this.shipping) throw new Error("CheckoutPageBuilder: payment and shipping required");
    return new CheckoutPage(this.page, this.payment, this.shipping, this.guestCheckout);
  }
}
```

**Builders compose structure.** Scenario data is passed at execution time as method arguments on the returned Page Object — never via builder calls.

For Pages with a single Component or fixed structure, the fixture constructs the Page directly:

```typescript
todoPage: async ({ page }, use) => {
  await use(new TodoPage(page, new TodoFormComponent(page)));
}
```

---

## Network Mock Sequencing

The base mock uses per-method response queues. Responses for the same HTTP method are consumed in order. The last response becomes sticky for all remaining calls to that method during the test.

```typescript
await mock
  .withSuccessFetchResponse()   // GET call 1 → 200
  .withSuccessFetchResponse()   // GET call 2 → 200
  .withErrorResponse("GET")     // GET call 3+ → 500 (sticky)
  .withErrorResponse("POST")    // POST → 500
  .mock();
```

Use this to model:
- **Retry logic**: first call fails, second succeeds
- **Optimistic updates**: read succeeds, write fails
- **Multi-step flows**: page load succeeds, subsequent API call fails

**Network Mocks may name responses semantically.** Helpers like `withSuccessFetchResponse()`, `withExpiredSession()`, `withNoSearchResults()`, or `withPermissionDenied()` are encouraged when they improve Assessment readability. They remain transport-layer collaborators: each helper specifies the HTTP response shape for a named outcome. They do not coordinate user workflows, do not drive Page Objects, and do not own Assessment orchestration. The Network Mock layer answers *"what does the network do?"* — never *"what does the user do?"*.

**Network Mocks may assert request ordering when ordering itself is the contract.** Retry-with-backoff, auth-token-on-every-call, idempotency-key sequencing — these are HTTP-level contracts the application makes, and verifying them belongs in the Network Mock layer. Ordering must **not** be asserted as a proxy for user workflow: *"the user filled the form and submitted"* is verified by Page Object assertions on the resulting UI state, not by asserting that a POST followed a GET. If a workflow's outcome is not observable through the UI, the right move is to question whether the UI reflects the outcome — not to smuggle workflow assertions into the transport layer.

---

## Locator Philosophy

Components own locators. Locator choice reflects **what the test repository observes about the application** — the rendered, stable contract that a user could in principle perceive — not the application's internal structure.

A locator anchored to the observable contract (typical examples: accessibility roles, visible labels, explicit test affordances, semantic attributes) survives implementation refactors. A locator anchored to internal structure (typical examples: DOM nesting depth, CSS utility classes, layout-derived positions, generated class names) breaks when the application reorganises code the user never sees — coupling the test suite to internals that Test Repository Autonomy was designed to keep out.

The framework specifies that Components own locators and that locator choice should reflect the observable contract. It does not specify locator technology — the right answer differs across automation frameworks and across applications.

---

## Synchronization Ownership

Layer responsibility for waiting and stabilization mirrors the rest of the architecture:

- **Components** own element-level synchronization. Waiting for an input to be interactable, a button to be enabled, an alert to appear, an element to disappear — these belong inside the Component method that owns the element.
- **Page Objects** own page-level synchronization. URL changes, navigation completion, modal open/close, full-page transitions, cross-component sequencing — these belong inside the Page Object methods that own page state.
- **Assessments** never explicitly wait. They assert. An assertion that an outcome is observable encapsulates the wait for that outcome.

CANDO-TEST specifies **who owns synchronization**, not how synchronization is implemented.

---

## Assertion Ownership

Assertions live in the layer that owns the observed surface:

- **Components** assert element-level state — text content, visibility, enabled/disabled, field error presence, anything scoped to an element or element group the Component owns.
- **Page Objects** assert page-level state — URL, navigation completion, multi-component workflow outcomes, anything scoped to the page rather than to a specific element. A Page Object may also expose a Component's assertion under a user-language method name; the Component owns the verification, the Page maps the user-intent vocabulary to it.
- **Network Mocks** assert HTTP-level outcomes — that a request was made, payload shape, method — when an Assessment needs to verify them.
- **Data Variant Creators** never assert. They are pure data factories. A creator may protect construction invariants through ordinary language-level guarantees (throwing on invalid construction, leaning on the type system) but does not invoke test-framework assertion APIs or otherwise depend on test framework primitives.
- **Assessments** invoke assertion methods on the layer that owns the surface — `todoPage.assertCreatedSuccessfully()` for page-level outcomes, `todoApiMock.assertTodoWasCreated()` for HTTP-level outcomes, and so on. Assessments never inspect locators, browser state, network state, or test framework primitives directly; they always go through the owning layer's named assertion methods.

The pattern: an assertion that an outcome is *observable* is owned by whichever layer owns *the surface where the outcome appears*. Assessments declare which outcomes matter; lower layers know how to verify them.

---

## State and Isolation

State ownership across Assessments mirrors the layered architecture:

- **Assessments are independent units.** No Assessment depends on state produced by another. Reading the assessments in any order, or executing only a subset, must produce the same results as executing the full suite.
- **Data Variant Creators are pure data factories.** They produce values; they do not have side effects. A creator method that POSTs a record, mutates external state, or performs a network call has slipped out of the Data layer.
- **State that crosses assessment boundaries belongs in fixtures.** Fixtures have explicit per-test lifecycle. Anything an Assessment needs before it runs, and anything that must persist across multiple Assessments within a domain, is set up by a fixture — not by a `beforeEach`, not by a free function, not by importing state from another assessment file.
- **Network Mocks are per-Assessment state.** A mock activated by one Assessment does not leak into the next.
- **Setup mechanisms are not bounded by observation rules.** Test Repository Autonomy commits the test repository to *observing* the application only through the browser. It does not commit fixtures to *arranging* state only through the browser. A fixture may bootstrap state through whatever mechanism the test needs — UI flow, direct HTTP calls to the application's API, in-browser script injection, cookie or storage seeding — as long as Assessments still assert only browser-observable behaviour. The autonomy principle bounds what is asserted, not what is arranged.

CANDO-TEST specifies **who owns state**, not how state is cleaned up. Cleanup mechanism is an implementation concern.

---

## New Domain Checklist

When adding a new application feature, the **default path** introduces no Builder and no interface. Both are added later only if the triggers in Rules 11 and 12 are met.

- [ ] Create the domain folder skeleton
- [ ] Define `<Name>Component` extending the appropriate shared base (`BaseFormComponent`, `BaseTableComponent`, etc.)
- [ ] Create `<Name>Page` extending `BasePage`, accepting the Component as a constructor argument
- [ ] Create `<Name>ApiNetworkMock` extending `BaseNetworkMock`
- [ ] Create `<Name>DataVariantCreator` with named scenario methods
- [ ] Create `<domain>.fixtures.ts` that **extends the shared session fixture** via `test.extend()`
- [ ] Write Assessments importing `test` from the domain fixture only
- [ ] Confirm the test runner's discovery configuration covers the new domain's `assessments/` directory

**Optional, only if Rule 12 triggers fire:**
- [ ] Add `<Name>PageBuilder` for structural composition (not data injection)

**Optional, only if Rule 11 triggers fire:**
- [ ] Add `I<Name>Component` interface and a second implementation

---

## Architectural Failure Modes

The rules in this specification individually defend against specific failure modes that erode UI automation systems at scale. Read together as a list of failure modes, they reveal what the architecture is *designed to prevent*:

| Failure Mode | Result | Defended by |
|---|---|---|
| Page Objects owning element locators | Brittle orchestration; Pages break when CSS changes | Rule 7, Locator Philosophy |
| Components owning user workflows | Hidden orchestration; tests lie about user intent | Rule 7 |
| Data injected through fluent Builder calls | Scenario ambiguity; structural and data concerns conflated | Rule 12 |
| Test repository importing application schemas or types | False confidence; tests assert internal consistency, not correctness | Test Repository Autonomy, Rule 10 |
| Page Objects composing other Page Objects | Structural coupling; navigation graphs replace user-intent vocabulary | Rule 7 |
| Mandatory interfaces for single-implementation Component slots | Abstraction inflation; ceremony without substitution payoff | Rule 11 |
| Mandatory builders for single-component Pages | Construction ceremony; `new` with extra steps | Rule 12 |
| Cross-domain duplication of session / auth / cache setup | Reimplementation drift; cross-cutting concerns out of sync | Rule 4 |
| Speculative deep base-class hierarchies | OOP coupling reborn; behaviour hidden in inheritance chains | Rule 5 |
| Inline data literals in Assessments | Scenario opacity; tests read as data plumbing | Rule 10 |
| Explicit waits in Assessments | Flake amplification; timing concerns leak into intent | Synchronization Ownership |
| Cross-assessment state dependency | Order-coupled tests; subset execution breaks | State and Isolation |
| Rule 13 used as a default path | Exception becomes routine; framework collapses into bespoke helpers | Rule 13 |
| Network Mocks asserting user workflows via request ordering | Workflow assertions smuggled into transport layer | Network Mock Sequencing |
| `BasePage` accumulating orchestration | God abstraction; cross-page primitives become a coordinator | Shared Composition Primitives |

Each row names one erosion pattern the framework was designed to prevent. When a reviewer cannot articulate which failure mode a violation enables, the rule it violates probably is not worth defending in that case.

---

## What CANDO-TEST Is Not

CANDO-TEST is a structural architecture for UI automation. It is deliberately not:

- A natural-language DSL or Gherkin wrapper.
- A record-and-replay system or visual test recorder.
- A no-code or low-code abstraction layer.
- An auto-generation system over the underlying automation framework.
- A hidden wrapper that abstracts away the host language.

Assessments are executable code written in the host language. The framework prioritises explicit composition and readable intent over declarative magic. A reader can always follow the chain of calls from Assessment to Page Object to Component to the underlying automation primitive; no behaviour is hidden behind code generation, fluent business-language syntax, or runtime metaprogramming.

This is a deliberate design constraint: it is what keeps the framework legible at scale.

---

## What CANDO-TEST Doesn't Define

CANDO-TEST is a philosophy: layers, responsibilities, dependency direction, names, and composition principles. It deliberately leaves the following to consuming teams and concrete implementations:

- **Synchronization mechanism.** Waiting strategies, timeout values, retry policies, polling intervals, animation handling. The framework specifies layer ownership of synchronization (see Synchronization Ownership); how that ownership is implemented is a tool- and team-level concern.
- **Network transport implementations.** The Network Emulation layer's responsibility is HTTP interception and controlled response simulation. The shape of mock implementations for any specific transport is an implementation concern.
- **Linting and enforcement mechanisms.** Whether and how a team enforces the framework's triggers (e.g. Rules 11, 12, 13) via lint, CI, code review, or convention is a team-level decision.
- **Review heuristics and governance policies.** Builder introduction approval, opt-out rationale documentation, interface preemption rules — all team-level concerns.
- **Coverage requirements.** Whether every named variant has a consuming assessment, whether every domain has equal coverage, what counts as enough.
- **Flake mitigation policy.** Retry counts, quarantine workflows, stability dashboards.
- **Concrete tool selection.** The framework is portable across automation tools; selection is a separate engineering decision.

Where the framework specifies a layer's responsibility, the consuming team chooses how that responsibility is met.
