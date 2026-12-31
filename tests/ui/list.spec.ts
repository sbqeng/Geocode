import { expected } from './expected';
import { expect, test } from './mapoleo-page';

test('the list button shows every place, and the search box repeats the list', async ({ mapoleo }) => {
  await mapoleo.showList.click();

  await expect(mapoleo.answer).toHaveText(expected.list.allFound);
  await expect(mapoleo.box).toHaveValue(expected.list.places);
  await expect(mapoleo.listResults).toHaveCount(4);
});

for (const { what, content, see } of expected.csv) {
  test(`a CSV file with ${what} is read`, async ({ mapoleo }) => {
    await mapoleo.openCsv(content);

    await expect(mapoleo.box).toHaveValue(see);
  });
}

test('a list of 50 places can be run', async ({ mapoleo }) => {
  await mapoleo.list.fill('Paris\n'.repeat(50));

  await expect(mapoleo.listCount).toHaveText(expected.list.atLimit);
  await expect(mapoleo.showList).toBeEnabled();
});

test('a list of 51 places is refused', async ({ mapoleo }) => {
  await mapoleo.list.fill('Paris\n'.repeat(51));

  await expect(mapoleo.listCount).toHaveText(expected.list.overLimit);
  await expect(mapoleo.showList).toBeDisabled();
});

test('a copied CSV cannot run as a spreadsheet formula', async ({ mapoleo, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  await test.step('run a list with a formula in it', async () => {
    await mapoleo.list.fill('Oslo\n=1+1');
    await mapoleo.showList.click();
    await expect(mapoleo.answer).toHaveText(expected.list.withFormula);
  });

  await test.step('copy the results', async () => {
    await mapoleo.copyCsv.click();
    await expect(mapoleo.copyCsv).toHaveText(expected.list.copied);
  });

  await expect.poll(() => mapoleo.page.evaluate(() => navigator.clipboard.readText())).toContain(expected.list.formulaCell);
});
