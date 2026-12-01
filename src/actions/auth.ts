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

  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");

  if (
    typeof password !== "string" ||
    typeof confirmPassword !== "string" ||
    formData.getAll("password").length !== 1 ||
    formData.getAll("confirmPassword").length !== 1
  ) {
    return {
      error: "Unesite i potvrdite lozinku.",
    };
  }

  if (password !== confirmPassword) {
    return {
      error: "Lozinke se ne podudaraju.",
    };
  }

  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password,
    confirmPassword,
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Provjerite unesene podatke.",
    };
  }

  const data = parsed.data;

  if (!(await allowRegistrationAttempt(data.email))) {
    return {
      error: RATE_LIMIT_MESSAGE,
    };
  }

  try {
    const passwordHash = await hashPassword(data.password);

    await db.user.create({
      data: {
        displayName: data.displayName,
        email: data.email,
        passwordHash,
        role: data.role,
      },

      select: {
        id: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error:
          "Račun s ovom e-mail adresom već postoji. Prijavite se na postojeći račun.",
      };
    }

    console.error("Registration operation failed.");

    return {
      error: "Registracija trenutno nije dostupna.",
    };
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

  const sessionCreated = await createSession(
  user.id,
  user.authVersion
);

  if (!sessionCreated) {
    return {
      error:
        "Podaci za prijavu su promijenjeni. Pokušajte ponovo.",
    };
  }

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await assertSameOrigin();

  await destroyCurrentSession();

  redirect("/login");
}
