// Zaštita od CSRF napada
import "server-only";

import { headers } from "next/headers";

export function getAppOrigin(): string {
  const configuredOrigin = process.env.APP_ORIGIN;

  if (!configuredOrigin) {
    throw new Error("APP_ORIGIN is not configured.");
  }

  const url = new URL(configuredOrigin);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("APP_ORIGIN is invalid.");
  }

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error("HTTPS is required in production.");
  }

  return url.origin;
}

export async function assertSameOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");

  if (!origin || origin !== getAppOrigin()) {
    throw new Error("Invalid request origin.");
  }
}
