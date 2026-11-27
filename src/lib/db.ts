/* 
Ovo je centralna konekcija prema bazi. Sve ostale serverske funkcije koristit će: import { db } from "@/lib/db";
Nećemo kreirati novu Prisma instancu pri svakom upitu.
import "server-only" dodatno sprečava slučajno uključivanje ovog modula u klijentski JavaScript.
*/

import "server-only";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const adapter = new PrismaPg({
    connectionString,
  });

  return new PrismaClient({ adapter });
}

export const db =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
