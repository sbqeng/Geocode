---
name: pr-quality
description: Check and score a change to Mapoleo before a pull request, against the rules in CLAUDE.md (simple code, plain names, safe text handling, tests, honest README). Use before every pull request, when asked to review a change, and when someone asks "is this ready?".
---

# Is this change ready?

## 1. Read the change

`git fetch origin master`, then `git diff --merge-base origin/master`. Read the whole function around every changed line. Leave out `site/cities.json` and `site/data/`.

## 2. Run the checks

- The tests that fit the change (`write-tests` skill).
- If `site/` or `src/` changed: the `site-check` skill.
- Nothing private was added: `git diff --merge-base origin/master -- . ':!CLAUDE.md' ':!.claude' ':!site/cities.json' ':!site/data' | grep -nE '^\+.*([Aa][Pp][Ii][_-]?[Kk][Ee][Yy]|[Tt]oken|TOKEN|[Ss]ecret|SECRET|[Pp]assword|@gmail|sk-[A-Za-z0-9_-]{20}|gh[pousr]_[A-Za-z0-9]{20}|[0-9a-f]{32})'`. Read the files that the command leaves out yourself. Names of secrets, such as `CLOUDFLARE_API_TOKEN`, are fine. Values are not.

## 3. Score it

Give each line 0, 1 or 2. Every lost point needs the file and line, what is wrong, and the fix.

| Question | Look for |
| --- | --- |
| Does it do what was asked, and nothing else? | Extras, options "for later", a second topic in the same pull request |
| Does each function do one job? | Reading, deciding and drawing in one function; calculations in `app.ts` that belong in `geo.ts` |
| Is every rule in one place? | Copied blocks, a new helper that repeats an old one, the same number in two files |
| Is it simple? | Deep nesting, clever one-liners, an error that is caught and hidden, a new package for a small job |
| Would a newcomer understand the names and comments? | Abbreviations, words such as `data` or `handle`, a comment that repeats the code |
| Is it safe and tested? | `innerHTML`, a file missing from `FILES` in `offline.ts`, a bug fix without a test |

**11 or 12:** ready. **8 to 10:** fix the findings and score again. **Below 8:** rethink the design.

## 4. Report

Start with the score, then the findings, most serious first. Say what you could not check. Do not merge: the owner does that, and a merge publishes the website.
