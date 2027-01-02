import type { Locator, Page } from "@playwright/test";

export class WaitlistPage {
  readonly name: Locator;
  readonly add: Locator;
  readonly places: Locator;
  readonly error: Locator;
  readonly full: Locator;
  readonly back: Locator;
  readonly call: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId("wait-name");
    this.add = page.getByTestId("wait-add");
    this.places = page.getByTestId("wait-place");
    this.error = page.getByTestId("wait-error");
    this.full = page.getByTestId("wait-full");
    this.back = page.getByTestId("wait-back");
    this.call = page.getByTestId("wait-call");
  }

  async open(): Promise<void> {
    await this.page.goto("/waitlist");
  }

  async join(name: string): Promise<void> {
    await this.name.fill(name);
    await this.add.click();
    await this.places.filter({ hasText: name }).waitFor();
  }

  async remove(name: string): Promise<void> {
    await this.page.getByTestId("wait-person").filter({ hasText: name }).getByTestId("wait-remove").click();
  }
}
