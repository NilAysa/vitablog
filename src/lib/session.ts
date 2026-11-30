// implemetacija korisničkih sesija
// centralni dio autentifikacije

import "server-only";

import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { getAppOrigin } from "@/lib/security";

const SESSION_DURATION_SECONDS = 24 * 60 * 60;

function isSecureCookie(): boolean {
  return getAppOrigin().startsWith("https://");
}

function getSessionCookieName(): string {
  return isSecureCookie()
    ? "__Host-vitblog_session"
    : "vitablog_session";
}

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

async function readSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();

  const token = cookieStore.get(
    getSessionCookieName()
  )?.value;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  return token;
}

export async function createSession(
  userId: string,
  authVersion: number
): Promise<void> {
  const token = generateToken();
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_SECONDS * 1000
  );

  await db.session.create({
    data: {
      userId,
      tokenHash,
      authVersion,
      expiresAt,
    },
  });

  const cookieStore = await cookies();

  cookieStore.set(getSessionCookieName(), token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
    expires: expiresAt,
  });
}

export async function getCurrentSession() {
  const token = await readSessionToken();

  if (!token) {
    return null;
  }

  const session = await db.session.findFirst({
    where: {
      tokenHash: hashToken(token),
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
      authVersion: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          displayName: true,
          email: true,
          role: true,
          authVersion: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.authVersion !== session.user.authVersion) {
    return null;
  }

  return session;
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(getSessionCookieName(), "", {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const token = await readSessionToken();

  if (token) {
    await db.session.deleteMany({
      where: {
        tokenHash: hashToken(token),
      },
    });
  }

  await clearSessionCookie();
}

/*

Šta smo ovdje sigurnosno postigli?
Mehanizam	Efekat
randomBytes(32)	Sesijski token nije predvidiv
SHA-256	Originalni sesijski token nije dostupan iz baze
HttpOnly	JavaScript iz browsera ne može direktno pročitati cookie
Secure	Produkcijski cookie šalje se samo putem HTTPS-a
SameSite=Lax	Smanjuje mogućnost slanja cookieja u cross-site zahtjevima
__Host- prefiks	Dodatna ograničenja produkcijskog cookieja
expiresAt	Server provjerava stvarni istek sesije
authVersion	Poništava zastarjele sesije
select	Lozinka i hash lozinke nisu dio objekta sesije

Bitno je da ne koristimo cookie kao izvor korisničke uloge. Cookie sadrži samo nasumični token, dok se identitet i uloga dobijaju iz baze.

Sesija ima fiksno trajanje od 24 sata. Obično korištenje aplikacije neće automatski produžavati njeno trajanje.

*/