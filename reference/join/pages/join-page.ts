import type { Locator, Page } from "@playwright/test";

export interface Member {
  name: string;
  email: string;
  postalCode: string;
}

export class JoinPage {
  readonly rules: Locator;
  readonly submit: Locator;
  readonly nameError: Locator;
  readonly emailError: Locator;
  readonly postalError: Locator;
  readonly rulesError: Locator;
  readonly welcome: Locator;
  readonly postal: Locator;

  constructor(private readonly page: Page) {
    this.rules = page.getByTestId("join-rules");
    this.submit = page.getByTestId("join-submit");
    this.nameError = page.getByTestId("join-name-error");
    this.emailError = page.getByTestId("join-email-error");
    this.postalError = page.getByTestId("join-postal-error");
    this.rulesError = page.getByTestId("join-rules-error");
    this.welcome = page.getByTestId("card-welcome");
    this.postal = page.getByTestId("card-postal");
  }

  async open(): Promise<void> {
    await this.page.goto("/join");
  }

  async fill(member: Member): Promise<void> {
    await this.page.getByTestId("join-name").fill(member.name);
    await this.page.getByTestId("join-email").fill(member.email);
    await this.page.getByTestId("join-postal").fill(member.postalCode);
  }

  async join(member: Member): Promise<void> {
    await this.fill(member);
    await this.rules.check();
    await this.submit.click();
  }
}
