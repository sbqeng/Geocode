---
name: site-check
description: Open the Mapoleo website in a real browser and check that searching works, both themes work, it fits a phone, it works without internet and the page logs no errors. Use after any change in site/, before a pull request that touches it, or when someone says that the page looks wrong or something does not work.
---

# Check the website

## 1. Run the script

It needs Playwright, once: `npm install --no-save playwright && npx playwright install chromium`. Do not commit `node_modules`.

```bash
python3 -m http.server 8000 --directory site &       # stop it when you are done
node .claude/skills/site-check/check.mjs http://localhost:8000/
node .claude/skills/site-check/check.mjs https://mapoleo.pages.dev/   # the live website, after a merge
```

On a computer and on a phone, it tries a city, a route, a point, a list, an unknown city, a US ZIP code and a foreign postal code. It also tries the night theme and, on the computer, a search without internet. It prints one line per check and ends with an error when one fails.

## 2. Look at it

A script does not see ugly. Open the page and look at what you changed:

- day and night
- a wide window and a phone (390 pixels)
- a long name, such as `Karachi University Employees Co-operative Housing Society`
- with the keyboard only: can you reach it, and can you see where you are?

## 3. After a merge

Wait for the Deploy job on GitHub, then run the script on the live address. If the page looks old, turn "Works with no signal" off and on again: the browser may still use its saved copy.
