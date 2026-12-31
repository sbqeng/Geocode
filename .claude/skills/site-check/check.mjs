// Tries the main things a visitor does on Mapoleo, in a real browser. Usage: node check.mjs <address of the page>
import { createRequire } from 'node:module';

const { chromium, devices } = createRequire(`${process.cwd()}/`)('playwright');
const address = process.argv[2] ?? 'http://localhost:8000/';

// What a visitor types, and what the page must answer.
const SEARCHES = [
  ['Madison', 'Madison, Wisconsin, United States'],
  ['Dubai to Tokyo', 'Dubai to Tokyo'],
  ['64.15, -21.94', 'Reykjavík, Iceland'],
  ['Berlin; Cairo; Lagos', '3 of 3 places found'],
  ['Nowhereville', 'No place found for “Nowhereville”.'],
  ['10001', 'New York, New York, United States'],
  ['00000', 'No place found for “00000”.'],
  ['SW1A 1AA', 'Only US ZIP codes work, such as 10001. Or try a city.'],
];
const SCREENS = { computer: { viewport: { width: 1360, height: 960 } }, phone: devices['iPhone 13'] };

let failures = 0;

/** Prints one line per check and remembers the failures. */
function report(name, actual, expected) {
  const good = actual === expected;
  if (!good) failures += 1;
  console.log(good ? `ok    ${name}` : `FAIL  ${name}: expected "${expected}", got "${actual}"`);
}

/** Types a search and returns the headline of the answer. */
async function search(page, text) {
  await page.fill('#q', text);
  // Emptied first, so that the wait below can't be satisfied by the previous answer.
  await page.evaluate(() => { document.querySelector('#answer').textContent = ''; });
  await page.press('#q', 'Enter');
  await page.waitForFunction(() => !['', 'Loading', 'Looking…'].includes(document.querySelector('#answer').textContent));
  return page.textContent('#answer');
}

/** Turns the offline switch on, cuts the internet and searches again. */
async function checkOffline(context, page) {
  await page.click('#offline');
  await page.waitForSelector('#offline[aria-checked=true]');
  await context.setOffline(true);
  await page.reload();
  report('computer: search without internet', await search(page, 'Cairo'), 'Cairo, Egypt');
  report('computer: ZIP code without internet', await search(page, '10001'), 'New York, New York, United States');
}

/** Runs every check on one screen size. */
async function checkScreen(browser, name, screen) {
  const context = await browser.newContext(screen);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(address);
  await page.waitForFunction(() => document.querySelector('#answer').textContent !== 'Loading');
  for (const [text, answer] of SEARCHES) report(`${name}: ${text}`, await search(page, text), answer);
  await page.click('#night-theme');
  report(`${name}: night theme`, await page.getAttribute('html', 'data-theme'), 'night');
  report(`${name}: fits the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  if (name === 'computer') await checkOffline(context, page);
  report(`${name}: errors on the page`, errors.join('; '), '');
  await context.close();
}

const browser = await chromium.launch();
try {
  for (const [name, screen] of Object.entries(SCREENS)) await checkScreen(browser, name, screen);
} finally {
  await browser.close();
}
process.exitCode = failures ? 1 : 0;
