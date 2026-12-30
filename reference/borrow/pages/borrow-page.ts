import type { Locator, Page } from "@playwright/test";

export class BorrowPage {
  readonly loans: Locator;
  readonly count: Locator;
  readonly limit: Locator;
  readonly buttons: Locator;

  constructor(private readonly page: Page) {
    this.loans = page.getByTestId("loan");
    this.count = page.getByTestId("loan-count");
    this.limit = page.getByTestId("loan-limit");
    this.buttons = page.getByTestId("shelf-borrow");
  }

  async open(): Promise<void> {
    await this.page.goto("/borrow");
  }

  button(tool: string): Locator {
    return this.page.getByTestId("shelf-tool").filter({ hasText: tool }).getByTestId("shelf-borrow");
  }

  loan(tool: string): Locator {
    return this.loans.filter({ hasText: tool });
  }

  async giveBack(tool: string): Promise<void> {
    await this.loan(tool).getByTestId("loan-return").click();
  }
}
