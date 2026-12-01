
import { randomBytes } from "node:crypto";

import {
  NextRequest,
  NextResponse,
} from "next/server";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(16).toString("base64");

  const isDevelopment =
    process.env.NODE_ENV === "development";

  const scriptSources = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
  ];

  if (isDevelopment) {
    scriptSources.push("'unsafe-eval'");
  }

  const connectSources = ["'self'"];

  if (isDevelopment && process.env.APP_ORIGIN) {
    const appUrl = new URL(process.env.APP_ORIGIN);

    const websocketProtocol =
      appUrl.protocol === "https:"
        ? "wss:"
        : "ws:";

    connectSources.push(
      `${websocketProtocol}//${appUrl.host}`
    );
  }

  const csp = [
    "default-src 'self'",

    `script-src ${scriptSources.join(" ")}`,

    "script-src-attr 'none'",

    "style-src 'self' 'unsafe-inline'",

    "img-src 'self' data: blob:",

    "font-src 'self'",

    `connect-src ${connectSources.join(" ")}`,

    "object-src 'none'",

    "frame-src 'none'",

    "frame-ancestors 'none'",

    "base-uri 'none'",

    "form-action 'self'",

    "media-src 'self'",

    "worker-src 'self'",

    "manifest-src 'self'",
  ].join("; ");

  const requestHeaders = new Headers(
    request.headers
  );

  requestHeaders.set("x-nonce", nonce);

  requestHeaders.set(
    "Content-Security-Policy",
    csp
  );

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set(
    "Content-Security-Policy",
    csp
  );

  response.headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
