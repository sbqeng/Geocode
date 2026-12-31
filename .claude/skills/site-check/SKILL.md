---
name: site-check
description: Check the Mapoleo website in a real browser, on this computer or live, and look at it. Use after any change in src/ or site/, before a pull request that touches them, or when someone says that the page looks wrong or something does not work.
---

# Check the website

## 1. Run the browser tests

Once per computer: `npm ci && npx playwright install chromium`.

```bash
npm run build && npm run test:ui                      # the website on this computer
BASE_URL=https://mapoleo.pages.dev npm run test:ui    # the live website, after a merge
```

## 2. Look at it

A test does not see ugly. Run `npm run serve`, open <http://localhost:8000> and look at what you changed:

- day and night
- a wide window and a phone (390 pixels)
- a long name, such as `Karachi University Employees Co-operative Housing Society`
- with the keyboard only: can you reach it, and can you see where you are?

## 3. After a merge

Wait for the Deploy job on GitHub, then run the tests on the live address. If the page looks old, turn "Works with no signal" off and on again: the browser may still use its saved copy.
