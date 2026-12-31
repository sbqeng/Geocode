import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { expected } from './expected';

/** Everything a visitor can see or use on the page, and what they can do with it. */
export class MapoleoPage {
  readonly page: Page;
  readonly box: Locator;
  readonly answer: Locator;
  readonly list: Locator;
  readonly listCount: Locator;
  readonly listResults: Locator;
  readonly showList: Locator;
  readonly csvFile: Locator;
  readonly copyCsv: Locator;
  readonly formats: Locator;
  readonly distance: Locator;
  readonly from: Locator;
  readonly code: Locator;
  readonly codeHeading: Locator;
  readonly offlineSwitch: Locator;
  readonly offlineText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.box = page.locator('#q');
    this.answer = page.locator('#answer');
    this.list = page.locator('#list');
    this.listCount = page.locator('#list-count');
    this.listResults = page.locator('#list-out li');
    this.showList = page.locator('#run-list');
    this.csvFile = page.locator('#csv');
    this.copyCsv = page.locator('#copy-csv');
    this.formats = page.locator('#formats button code');
    this.distance = page.locator('#dist');
    this.from = page.locator('#from');
    this.code = page.locator('#code');
    this.codeHeading = page.locator('#code-head');
    this.offlineSwitch = page.getByRole('switch');
    this.offlineText = page.locator('#offline-text');
  }

  /** Opens the page and waits for the first example to be answered. */
  async open(): Promise<void> {
    await this.page.goto('./');
    await expect(this.answer).toHaveText(expected.firstExample);
  }

  async search(text: string): Promise<void> {
    await this.box.fill(text);
    await this.box.press('Enter');
  }

  async openCsv(content: string): Promise<void> {
    await this.csvFile.setInputFiles({ name: 'places.csv', mimeType: 'text/csv', buffer: Buffer.from(content) });
  }

  async language(name: string): Promise<void> {
    await this.page.getByRole('button', { name, exact: true }).click();
  }

  async theme(name: 'Day' | 'Night'): Promise<void> {
    await this.page.getByRole('button', { name, exact: true }).click();
  }
}

/** Gives each test an open page, and fails the test if the page logs an error. */
export const test = base.extend<{ mapoleo: MapoleoPage }>({
  mapoleo: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const mapoleo = new MapoleoPage(page);
    await mapoleo.open();
    await use(mapoleo);
    expect(errors, 'errors on the page').toEqual([]);
  },
});
export { expect };
