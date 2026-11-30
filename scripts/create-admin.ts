// admin nema registraciju kroz apl
//skripta se moze izvrsiti samo qiz okruzenja koje ima pristup bazi

import "dotenv/config";

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import { hashPassword } from "../src/lib/password";

import {
  displayNameSchema,
  emailSchema,
  passwordSchema,
} from "../src/lib/validation";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const displayName = displayNameSchema.safeParse(
    process.env.ADMIN_NAME
  );

  const email = emailSchema.safeParse(
    process.env.ADMIN_EMAIL
  );

  const password = passwordSchema.safeParse(
    process.env.ADMIN_PASSWORD
  );

  if (
    !displayName.success ||
    !email.success ||
    !password.success
  ) {
    throw new Error("Invalid administrator credentials.");
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  const db = new PrismaClient({ adapter });

  try {
    const existingUser = await db.user.findUnique({
      where: {
        email: email.data,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      throw new Error("A user with this email already exists.");
    }

    const passwordHash = await hashPassword(password.data);

    await db.user.create({
      data: {
        displayName: displayName.data,
        email: email.data,
        passwordHash,
        role: "ADMIN",
      },
      select: {
        id: true,
      },
    });

    console.log("Administrator successfully created.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Administrator creation failed.");

  if (error instanceof Error) {
    console.error(error.name);
    console.error(error.message);
  }

  process.exitCode = 1;
});
