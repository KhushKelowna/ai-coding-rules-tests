import type { Locator, Page } from "@playwright/test";

export class LateFeePage {
  readonly amount: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.amount = page.getByTestId("fee-amount");
    this.error = page.getByTestId("fee-error");
  }

  async open(): Promise<void> {
    await this.page.goto("/late-fee");
  }

  async workOut(days: string, size: "Small" | "Large" = "Small", volunteer = false): Promise<void> {
    await this.page.getByTestId("fee-days").fill(days);
    await this.page.getByTestId("fee-size").selectOption(size);
    await this.page.getByTestId("fee-volunteer").setChecked(volunteer);
    await this.page.getByTestId("fee-submit").click();
  }
}
