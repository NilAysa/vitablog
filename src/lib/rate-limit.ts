// ograničavanje pokušaja prijave


import "server-only";

import { createHash } from "node:crypto";
import { db } from "@/lib/db";

export function rateLimitIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + windowSeconds * 1000
  );

  const result = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})

    ON CONFLICT ("key") DO UPDATE SET

      "count" = CASE
        WHEN "AuthRateLimit"."expiresAt" <= ${now}
          THEN 1
        ELSE "AuthRateLimit"."count" + 1
      END,

      "expiresAt" = CASE
        WHEN "AuthRateLimit"."expiresAt" <= ${now}
          THEN ${expiresAt}
        ELSE "AuthRateLimit"."expiresAt"
      END

    WHERE
      "AuthRateLimit"."expiresAt" <= ${now}
      OR "AuthRateLimit"."count" < ${limit}

    RETURNING "count"
  `;

  return result.length === 1;
}

export async function allowLoginAttempt(
  email: string
): Promise<boolean> {
  const globalAllowed = await consumeRateLimit(
    "login:global",
    60,
    60
  );

  if (!globalAllowed) {
    return false;
  }

  return consumeRateLimit(
    `login:email:${rateLimitIdentifier(email)}`,
    10,
    15 * 60
  );
}

export async function allowRegistrationAttempt(
  email: string
): Promise<boolean> {
  const globalAllowed = await consumeRateLimit(
    "register:global",
    30,
    10 * 60
  );

  if (!globalAllowed) {
    return false;
  }

  return consumeRateLimit(
    `register:email:${rateLimitIdentifier(email)}`,
    3,
    15 * 60
  );
}

export async function allowPasswordChangeAttempt(
  userId: string
): Promise<boolean> {
  const globalAllowed = await consumeRateLimit(
    "password:global",
    60,
    60
  );

  if (!globalAllowed) {
    return false;
  }

  return consumeRateLimit(
    `password:user:${userId}`,
    5,
    15 * 60
  );
}

/*

Zašto ovdje koristimo SQL umjesto standardnih Prisma metoda?
Zato što provjeru broja pokušaja i njegovo povećavanje želimo izvršiti kao jednu atomsku operaciju.

Kada bismo posebno učitali trenutni broj pokušaja, provjerili ga, a tek onda povećali, više istovremenih zahtjeva moglo bi proći provjeru prije nego što se broj ažurira.

Prikazani SQL koristi PostgreSQL INSERT ... ON CONFLICT i parametrizirani Prisma $queryRaw. Korisnički podaci se ne spajaju u SQL string, tako da time ne uvodimo SQL Injection propust.
Ponašanje ograničenja
Operacija	Ograničenje
Prijava po e-mail adresi	10 pokušaja u 15 minuta
Prijava ukupno	60 pokušaja u minuti
Registracija po e-mail adresi	3 pokušaja u 15 minuta
Registracija ukupno	30 pokušaja u 10 minuta
Promjena lozinke po korisniku	5 pokušaja u 15 minuta
Promjena lozinke ukupno	60 pokušaja u minuti

Brojimo sve validno formatirane pokušaje, uključujući uspješne, a ne samo neuspješne. Time se ograničenje primjenjuje prije skupe Argon2id operacije.

Globalni limit je dodatni zaštitni mehanizam, ali sam po sebi može privremeno blokirati legitimne korisnike ako neko namjerno šalje veliki broj zahtjeva. Zato ćemo na AWS-u dodati i ograničavanje prema IP adresi na pouzdanom Nginx reverse proxyju.

Nećemo sada vjerovati proizvoljnom X-Forwarded-For headeru koji korisnik može sam poslati.

*/