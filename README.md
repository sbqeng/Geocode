<div align="center">

# 🎩 Mapoleo

**Hold the world in one box.**
Type a city, a route, coordinates or a list, and see it on a spinning glass globe.

### [▶ Open Mapoleo](https://mapoleo.pages.dev)

![Mapoleo showing routes and lists on a globe, then switching to night](docs/demo.gif)

</div>

## ✨ Try these

| Type this | You get |
|---|---|
| `10001` | The place of a US ZIP code |
| `Madison` | Coordinates, local time, sunrise and sunset |
| `Dubai to Tokyo` | A route on the globe and the distance |
| `64.15, -21.94` | The nearest city to that point |
| `Berlin; Cairo; Lagos` | Up to 50 places at once, or open a CSV file |

## 🧠 What it can do

```mermaid
mindmap
  root((Mapoleo))
    Find
      Cities
      Routes
      Coordinates
      Lists and CSV
    See
      Glass globe
      Day and night
      Local time
      Distance
    Copy
      Decimal
      Degrees
      GeoJSON
      Map link
    Build
      12 code languages
      Country JSON files
    Offline
      One switch
      Saved on your device
```

## 📸 Screenshots

| Day | Night |
|---|---|
| ![Day theme](docs/day.png) | ![Night theme](docs/night.png) |

<table>
<tr>
<td width="30%" valign="top"><img src="docs/phone.png" alt="Mapoleo on a phone"><br><sub>On a phone</sub></td>
<td valign="top"><img src="docs/code.png" alt="Code samples"><br><sub>Ready-made code for your app</sub></td>
</tr>
</table>

## 🏗️ Architecture

There is no server. The website is written in TypeScript and published as plain files, and all searching happens in your browser.

```mermaid
flowchart LR
  G[GeoNames city list] -->|built once| F[Static files in site/]
  F --> H[Cloudflare Pages]
  H --> B
  subgraph B[Your browser]
    UI[Page and search box] --> S[City search]
    UI --> Globe[Globe]
    S --> C[(cities.json, zips.json)]
    SW[Offline cache] -.-> C
  end
  D[Your own app] -->|reads data/XX.json| H
```

What happens when you search:

```mermaid
sequenceDiagram
  participant You
  participant Page as app.ts
  participant Search as offline.ts
  participant Globe as globe.ts
  You->>Page: Dubai to Tokyo
  Page->>Search: find both cities
  Search-->>Page: coordinates and time zones
  Page->>Globe: draw the route
  Page-->>You: distance, local time and code
```

## 💻 Use the data in your code

There is one JSON file of cities for each country, plus [a list of them all](https://mapoleo.pages.dev/data/index.json).

```python
import requests

data = requests.get("https://mapoleo.pages.dev/data/AE.json", timeout=10).json()
print(data["cities"][0])
```

The page shows the same request in curl, Python, JavaScript, Java, C#, C, C++, Go, PHP, Ruby, Kotlin and Swift.

## 📁 What's in this repository

| Folder | What it holds |
|---|---|
| `src/` | The website's code, in TypeScript |
| `site/` | The page, styles, fonts and city data. The scripts are built into it from `src/` |
| `tests/` | Tests of the calculations and of the website in a browser |
| `site/data/` | One JSON file for each country |
| `docs/` | Pictures for this README |
| `.github/workflows/` | Tests, deployment, the monthly ZIP code update and review |
| `CLAUDE.md`, `.claude/skills/` | The rules of this project, and step-by-step guides for Claude Code |
| `tools/` | The script that builds the ZIP code list |

## 🚀 Run and publish

**On your computer**

You need [Node.js](https://nodejs.org/) 24 and Python 3.

```sh
npm ci
npm run serve
```

Then open <http://localhost:8000>.

**Tests:** run `npx playwright install chromium` once, then `npm test`. GitHub runs the same tests on every pull request.

**Online:** merge a pull request into `master`. If it changes `site/` or `src/`, GitHub builds it, uploads it to Cloudflare and checks that <https://mapoleo.pages.dev> matches.

```mermaid
flowchart LR
  PR[Pull request] -->|merge| M[master] --> A[GitHub Actions] --> C[Cloudflare Pages] --> L[mapoleo.pages.dev]
```

<details>
<summary>One-time setup</summary>

Add two secrets under **Settings > Secrets and variables > Actions**:

| Secret | Where it comes from |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare: **My Profile > API Tokens**, a custom token with **Account > Cloudflare Pages > Edit** |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare: **Workers & Pages**, shown as **Account ID** |

To deploy again without a merge, open **Actions > Deploy > Run workflow**.

</details>

## 🔄 ZIP codes stay fresh

On the 1st of every month, GitHub fetches the US ZIP codes from GeoNames. When the list changed, it opens a pull request; merging it publishes the new list.

## ⚠️ Good to know

- The website finds cities and towns of 15,000 people or more. It also finds US ZIP codes (in 10001-1234, only the first five digits count), and shows the time of the nearest city, which can be an hour off near a time zone border. It does not find other postal codes or small places.
- This is a free, non-commercial test version.

## 📜 Credits and license

- City data: [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Fonts: Plus Jakarta Sans and JetBrains Mono, SIL Open Font License (see `site/fonts/`)
- This project is open-source and available under the MIT License.
