import type { Locator, Page } from "@playwright/test";

export class RenewPage {
  readonly dates: Locator;
  readonly all: Locator;
  readonly summary: Locator;

  constructor(private readonly page: Page) {
    this.dates = page.getByTestId("renew-due");
    this.all = page.getByTestId("renew-all");
    this.summary = page.getByTestId("renew-summary");
  }

  async open(): Promise<void> {
    await this.page.goto("/renew");
  }

  private loan(tool: string): Locator {
    return this.page.getByTestId("renew-loan").filter({ hasText: tool });
  }

  due(tool: string): Locator {
    return this.loan(tool).getByTestId("renew-due");
  }

  status(tool: string): Locator {
    return this.loan(tool).getByTestId("renew-status");
  }

  button(tool: string): Locator {
    return this.loan(tool).getByTestId("renew-button");
  }
}
