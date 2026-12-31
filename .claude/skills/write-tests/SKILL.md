---
name: write-tests
description: Add, change, run or debug tests for Mapoleo (the website in site/). Use when a feature or bug fix needs a test, when a test fails, or when asked what is covered.
---

# Write and run tests

The rules are in `CLAUDE.md`, "Rules for tests". Read them first. This page says which test to choose, where it goes and how to prove that it works.

## Which kind of test

Take the first one that can catch the problem. It is the fastest.

| Question | Kind | Where |
| --- | --- | --- |
| Is it a calculation with no page needed? | Unit, with Node's own test runner | `tests/unit/*.test.ts` |
| Does a visitor have to see, click or type something? | Browser, with Playwright | `tests/ui/*.spec.ts` |

In browser tests, selectors live in `tests/ui/mapoleo-page.ts` and expected texts in `tests/ui/expected.yaml`.

```bash
npm run test:unit
npm run build && npm run test:ui
```

## Add a test

1. Look for a test file about the same thing, and for a value or helper that already exists.
2. Write the test as a short story: what the visitor does, then what they must see.
3. **See it fail once.** For a bug fix, run it without the fix. For a new feature, break the feature for a moment, then undo it. A test that passes both ways checks nothing.
4. If Mapoleo works differently from what the owner described, test what it does today, and ask.

## When a test fails

| What you see | Likely cause |
| --- | --- |
| An old version of the page | "Works with no signal" was on, so the browser answers from its saved copy. Use a fresh browser profile |
| The time or the sun differs from the expected value | The page uses the real clock. Use Playwright's fake clock (`page.clock`), never real waiting |

Never skip, delete or loosen a test to get green.
