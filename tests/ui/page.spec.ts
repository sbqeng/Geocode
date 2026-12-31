import { expect, test } from './mapoleo-page';

test('the chosen theme is remembered', async ({ mapoleo }) => {
  await test.step('choose the night theme', () => mapoleo.theme('Night'));

  await test.step('open the page again', () => mapoleo.open());

  await expect(mapoleo.page.locator('html')).toHaveAttribute('data-theme', 'night');
});

test('the page fits the screen @phone', async ({ mapoleo }) => {
  const overflow = await mapoleo.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  expect(overflow).toBeLessThanOrEqual(0);
});

test('cities and ZIP codes are found without internet @phone', async ({ mapoleo, context }) => {
  await test.step('turn on "Works with no signal"', async () => {
    await mapoleo.offlineSwitch.click();
    await expect(mapoleo.offlineSwitch).toBeChecked();
  });

  await test.step('lose the internet and open the page again', async () => {
    await context.setOffline(true);
    await mapoleo.page.reload();
    await expect(mapoleo.answer).toHaveText('Dubai to Tokyo');
  });

  await test.step('search for a city', async () => {
    await mapoleo.search('Cairo');
    await expect(mapoleo.answer).toHaveText('Cairo, Egypt');
  });

  await test.step('search for a ZIP code', async () => {
    await mapoleo.search('10001');
    await expect(mapoleo.answer).toHaveText('New York, New York, United States');
  });
});
