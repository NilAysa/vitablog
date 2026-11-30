// implemetacija registracije, prijave i odjave

"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

import {
  registerSchema,
  loginSchema,
} from "@/lib/validation";

import {
  hashPassword,
  verifyPassword,
} from "@/lib/password";

import {
  createSession,
  destroyCurrentSession,
} from "@/lib/session";

import {
  allowLoginAttempt,
  allowRegistrationAttempt,
} from "@/lib/rate-limit";

import { assertSameOrigin } from "@/lib/security";
import type { ActionState } from "@/lib/action-state";

const INVALID_CREDENTIALS =
  "E-mail adresa ili lozinka nisu ispravni.";

const RATE_LIMIT_MESSAGE =
  "Previše pokušaja. Pokušajte ponovo kasnije.";

export async function registerAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect("/profile");
  }

  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Provjerite unesene podatke.",
    };
  }

  const { displayName, email, password, role } = parsed.data;

  if (!(await allowRegistrationAttempt(email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const passwordHash = await hashPassword(password);

  try {
    await db.user.create({
      data: {
        displayName,
        email,
        passwordHash,
        role,
      },
      select: {
        id: true,
      },
    });
  } catch (error) {
    const duplicateEmail =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002";

    if (!duplicateEmail) {
      console.error("Registration operation failed.");

      return {
        error: "Registracija trenutno nije dostupna.",
      };
    }
  }

  redirect("/login?registered=1");
}

export async function loginAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect("/profile");
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: INVALID_CREDENTIALS };
  }

  const { email, password } = parsed.data;

  if (!(await allowLoginAttempt(email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const user = await db.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
      passwordHash: true,
      authVersion: true,
    },
  });

  if (!user) {
    // Perform comparable password-hashing work
    // even when the account does not exist.
    await hashPassword(password);

    return { error: INVALID_CREDENTIALS };
  }

  const isValid = await verifyPassword(
    user.passwordHash,
    password
  );

  if (!isValid) {
    return { error: INVALID_CREDENTIALS };
  }

  await createSession(user.id, user.authVersion);

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await assertSameOrigin();

  await destroyCurrentSession();

  redirect("/login");
}
