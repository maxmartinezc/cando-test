import { test as base } from "@playwright/test";

/**
 * Shared session fixture. Domain fixtures extend this rather than extending
 * Playwright's base test directly (Rule 4).
 *
 * Cross-cutting test infrastructure — authentication state, base URL, common
 * headers, framework-level cache resets — lives here and is inherited by every
 * domain. Domain fixtures never reimplement these concerns.
 *
 * The auth flow is a stub: a fake token is seeded into localStorage before any
 * page load. A real consuming project replaces this with whatever its
 * application expects.
 */
type SessionFixtures = {
  authToken: string;
};

export const test = base.extend<SessionFixtures>({
  authToken: async ({ page }, use) => {
    const token = "fake-auth-token";
    await page.addInitScript((t) => {
      window.localStorage.setItem("auth_token", t);
    }, token);
    await use(token);
  },
});

export { expect } from "@playwright/test";
