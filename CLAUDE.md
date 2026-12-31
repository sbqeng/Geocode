# CLAUDE.md

Guide for anyone (human or AI) changing this repository. Keep it short and true; update it when the rules change.

## What this is

Mapoleo: type a city, a route, coordinates or a list, and see it on a spinning globe. Live at <https://mapoleo.pages.dev>.
The website is a set of plain files with no server and no build step. All searching happens in the visitor's browser.
The repository also holds a small Python command-line tool, which is separate from the website.

## Where things are

| Path | What it holds |
| --- | --- |
| `site/index.html`, `site/style.css` | The page and its look. Every colour of the page is in the first two blocks of `style.css` (day and night) |
| `site/app.js` | Reads the question, shows the answer, handles the buttons |
| `site/geo.js` | Pure helpers with no page needed: distances, sun times, number formats, code samples |
| `site/globe.js` | Draws the globe. It has its own colours for day and night |
| `site/offline.js`, `site/sw.js` | The city search, and the copy that is kept on the device when "Works with no signal" is on |
| `site/cities.json`, `site/data/` | City data made from GeoNames. The script that made it is not in this repository, so never edit these files by hand |
| `docs/` | Pictures for the README |
| `geolocation_utility.py`, `open_meteo_api/`, `system/`, `tests/` | The command-line tool and its tests |
| `.github/workflows/deploy.yml` | Publishes `site/` to Cloudflare after a merge into `master`, then compares the live files |
| `.github/workflows/claude-review.yml` | Claude reviews every pull request from a branch of this repository that is not a draft |
| `.claude/skills/` | Step-by-step guides that Claude Code loads when they fit (see the end of this file) |

## Commands

```bash
python3 -m http.server 8000 --directory site   # the website on this computer, http://localhost:8000
pip install -r requirements.txt                # once, for the command-line tool
python -m pytest                               # its tests; they ask the real Open-Meteo service, so they need the internet
```

## Things that break easily

- **Merging publishes.** A merge into `master` that changes `site/` is live a minute later. There is no step in between.
- **Offline copy.** A new file that the page needs must also be added to `FILES` in `offline.js`, or the page breaks without internet. The name in `CACHE` must be the same in `offline.js` and `sw.js`.
- **No server.** `<meta name="api-base" content="none">` in `index.html` tells the page that there is none. Leave it.
- **Two themes, two places.** A colour change means `style.css` and, for the globe, `LOOKS` in `globe.js`.
- **Text from outside is never HTML.** Names, CSV files and searches go into the page with `textContent`, never with `innerHTML`. Cells of a copied CSV go through `cell()`, so that a spreadsheet does not run them as a formula.
- **Credit GeoNames** wherever the city data is shown or offered (its licence, CC BY 4.0, asks for it).

## Rules for the content

- Plain, short English that makes sense to people who do not write code.
- Say only what is true today: the website finds cities and towns of 15,000 people or more, and no postal codes.
- An error message says what happened and what to do next.
- No keys, tokens or private email addresses in the code. A key once got into this repository, and its history had to be rewritten. Secrets live in the repository settings on GitHub.

## Code style

- **KISS**: plain JavaScript modules, no framework, no build step. Prefer the simplest thing that works.
- **DRY**: one place for each rule. Look for an existing helper before you write one.
- **YAGNI**: no options, files or abstractions "for later". Delete what a change makes unused.
- **Single responsibility**: a function does one thing, and its name says what. Pure calculations go in `geo.js`, page work in `app.js`.
- **Names**: plain English words, no abbreviations in new code.
- **Comments**: short, and they say *why*. Every function that is not obvious gets a one-line description.
- **Errors**: catch only what can fail and where something can be done about it. Never hide a failure.
- Some older code is written very tightly. Do not rewrite it on the way; when you change such a function, leave it easier to read.

## Rules for tests

A test reads like a page of a book: anyone can follow it without knowing how the page is built.

- Every bug fix gets a test that fails without the fix. Name the test after the behaviour, not the code.
- Test good cases, bad cases (an unknown city, a postal code) and edge cases (an empty list, 50 and 51 places).
- No `if`, `try`, loops or calculations inside a test. A repeated test takes its values from a list.
- Expected texts and numbers live in a data file, not in the test. Selectors live in a page object.
- No test depends on another test. Tests of the website need no internet.
- Never skip or loosen a test to get green: fix the cause.

## Working agreements

- Do exactly what was asked. Suggest extras in one sentence instead of adding them.
- Show a mockup or a picture before a visible change; the owner decides.
- One pull request per topic. The owner merges.
- Run the `pr-quality` skill before asking for a merge.

## Skills

| When | Skill |
| --- | --- |
| Adding, running or fixing tests | `write-tests` |
| Before every pull request | `pr-quality` |
| After a change in `site/` | `site-check` |
| After a change that people can see, or when the README needs work | `readme-and-assets` |
