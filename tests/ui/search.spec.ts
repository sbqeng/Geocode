import { expected } from './expected';
import { expect, test } from './mapoleo-page';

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

  await expect(mapoleo.distance).toHaveText(expected.route.distance);
});

test('the code section offers the file of the country', async ({ mapoleo }) => {
  await mapoleo.search('Cairo');

  await expect(mapoleo.codeHeading).toHaveText(expected.countryCode.heading);
  await expect(mapoleo.code).toContainText(expected.countryCode.file);
});

for (const { name, starts } of expected.languages) {
  test(`the code can be shown in ${name}`, async ({ mapoleo }) => {
    await mapoleo.language(name);

    await expect(mapoleo.code).toContainText(starts);
  });
}
