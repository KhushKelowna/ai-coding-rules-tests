import type { Locator, Page } from "@playwright/test";

export class SearchPage {
  readonly text: Locator;
  readonly category: Locator;
  readonly clear: Locator;
  readonly count: Locator;
  readonly results: Locator;
  readonly empty: Locator;

  constructor(private readonly page: Page) {
    this.text = page.getByTestId("search-text");
    this.category = page.getByTestId("search-category");
    this.clear = page.getByTestId("search-clear");
    this.count = page.getByTestId("search-count");
    this.results = page.getByTestId("search-result");
    this.empty = page.getByTestId("search-empty");
  }

  async open(): Promise<void> {
    await this.page.goto("/search");
  }
}
