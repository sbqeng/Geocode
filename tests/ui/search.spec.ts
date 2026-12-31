import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { expect, test } from './mapoleo-page';

type Search = { what: string; type: string; see: string };
const expected: { found: Search[]; refused: Search[]; formats: string[]; languages: { name: string; starts: string }[] } =
  parse(readFileSync(new URL('expected.yaml', import.meta.url), 'utf8'));

for (const { what, type, see } of [...expected.found, ...expected.refused]) {
  test(`searching for ${what} shows the right headline`, async ({ mapoleo }) => {
    await mapoleo.search(type);

    await expect(mapoleo.answer).toHaveText(see);
  });
}

test('a place is shown in four coordinate formats', async ({ mapoleo }) => {
  await test.step('search for a city', () => mapoleo.search('Tokyo'));

  await test.step('read its coordinates', () => expect(mapoleo.formats).toHaveText(expected.formats));
});

test('the distance of a route is shown', async ({ mapoleo }) => {
  await mapoleo.search('London to Sydney');

  await expect(mapoleo.distance).toHaveText('16,994 km');
});

test('the code section offers the file of the country', async ({ mapoleo }) => {
  await mapoleo.search('Cairo');

  await expect(mapoleo.codeHeading).toHaveText('Cities in Egypt, for your code');
  await expect(mapoleo.code).toContainText('/data/EG.json');
});

for (const { name, starts } of expected.languages) {
  test(`the code can be shown in ${name}`, async ({ mapoleo }) => {
    await mapoleo.language(name);

    await expect(mapoleo.code).toContainText(starts);
  });
}
