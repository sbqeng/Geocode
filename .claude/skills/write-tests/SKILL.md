---
name: write-tests
description: Add, change, run or debug tests for Mapoleo (the website in site/ and the Python command-line tool). Use when a feature or bug fix needs a test, when a test fails, or when asked what is covered.
---

# Write and run tests

The rules are in `CLAUDE.md`, "Rules for tests". Read them first. This page says which test to choose, where it goes and how to prove that it works.

## What exists today

- The command-line tool has tests in `tests/` (pytest). They ask the real Open-Meteo service.
- The website has no saved tests yet. The `site-check` skill has a script that tries the main searches in a real browser. It is a quick check, not a replacement for tests.

## Which kind of test

Take the first one that can catch the problem. It is the fastest.

| Question | Kind | Where |
| --- | --- | --- |
| Is it a calculation in `geo.js`, with no page needed? | Unit, with Node's own test runner | `tests/unit/*.test.mjs` |
| Does a visitor have to see, click or type something? | Browser, with Playwright | `tests/ui/*.spec.ts` |
| Is it about the command-line tool? | Python | `tests/test_*.py` |

Unit tests need no packages:

```js
// tests/unit/geo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { dms } from '../../site/geo.js';

test('a point south of the equator is marked with S', () => {
  assert.equal(dms(-0.5, 'N', 'S'), '0° 30′ 0″ S');
});
```

```bash
node --test tests/unit/*.test.mjs
python -m pytest
```

The first browser test also needs Playwright, a page object and a job on GitHub. That is a change of its own: agree on it with the owner first. Build it like the tests of [the owner's website](https://github.com/sbqeng/sbqeng.github.io/blob/master/CLAUDE.md): `test.step` blocks that call actions, selectors in page objects, values in YAML.

## Add a test

1. Look for a test file about the same thing, and for a value or helper that already exists.
2. Write the test as a short story: what the visitor does, then what they must see.
3. **See it fail once.** For a bug fix, run it without the fix. For a new feature, break the feature for a moment, then undo it. A test that passes both ways checks nothing.
4. If Mapoleo works differently from what the owner described, test what it does today, and ask.

## When a test fails

| What you see | Likely cause |
| --- | --- |
| An old version of the page | "Works with no signal" was on, so the browser answers from its saved copy. Use a fresh browser profile |
| A Python test finds another place | Open-Meteo changed its data. Check the answer by hand before you change the expected value |
| A Python test fails without internet | Expected: these tests need it |
| The time or the sun differs from the expected value | The page uses the real clock. Use Playwright's fake clock (`page.clock`), never real waiting |

Never skip, delete or loosen a test to get green.
