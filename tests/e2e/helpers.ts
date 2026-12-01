
import {
  expect,
  type Page,
} from "@playwright/test";

import {
  E2E_BASE_URL,
  E2E_PASSWORD,
} from "./config";

export async function login(
  page: Page,
  email: string,
  password = E2E_PASSWORD
) {
  await page.goto("/login");

  const form = page.locator(
    'form:has(input[name="email"])'
  );

  await form
    .locator('input[name="email"]')
    .fill(email);

  await form
    .locator('input[name="password"]')
    .fill(password);

  await form
    .locator('button[type="submit"]')
    .click();

  await expect(page).toHaveURL(
    `${E2E_BASE_URL}/`
  );
}

export async function fillRegistration(
  page: Page,
  email: string,
  password: string,
  confirmPassword: string
) {
  await page.goto("/register");

  await page
    .locator('input[name="displayName"]')
    .fill("E2E Test User");

  await page
    .locator('input[name="email"]')
    .fill(email);

  await page
    .locator('input[name="password"]')
    .fill(password);

  await page
    .locator('input[name="confirmPassword"]')
    .fill(confirmPassword);

  await page
    .locator('input[name="role"][value="READER"]')
    .check();
}

export async function submitRegistration(
  page: Page
) {
  await page
    .locator(
      'form:has(input[name="confirmPassword"])'
    )
    .locator('button[type="submit"]')
    .click();
}
