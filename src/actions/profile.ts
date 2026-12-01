// implemetacija korisničkog profila

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";

import {
  updateProfileSchema,
  changePasswordSchema,
} from "@/lib/validation";

import {
  hashPassword,
  verifyPassword,
} from "@/lib/password";

import {
  clearSessionCookie,
  withActiveSession,
} from "@/lib/session";

import {
  allowPasswordChangeAttempt,
} from "@/lib/rate-limit";

import type { ActionState } from "@/lib/action-state";

export async function updateProfileAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const user = await requireUser();

  const parsed = updateProfileSchema.safeParse({
    displayName: formData.get("displayName"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Provjerite unesene podatke.",
    };
  }

  const result = await withActiveSession(
    user,

    (tx) =>
      tx.user.updateMany({
        where: {
          id: user.id,
          authVersion: user.authVersion,
        },

        data: {
          displayName: parsed.data.displayName,
        },
      })
  );

  if (result?.count !== 1) {
    return {
      error: "Sesija više nije važeća. Prijavite se ponovo.",
    };
  }

  revalidatePath("/", "layout");

  return {
    success: "Ime za prikaz je uspješno ažurirano.",
  };
}

export async function changePasswordAction(
  _previousState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await assertSameOrigin();

  const user = await requireUser();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Provjerite unesene podatke.",
    };
  }

  if (!(await allowPasswordChangeAttempt(user.id))) {
    return {
      error: "Previše pokušaja. Pokušajte ponovo kasnije.",
    };
  }

  const account = await db.user.findUnique({
    where: {
      id: user.id,
    },
    select: {
      passwordHash: true,
      authVersion: true,
    },
  });

  if (!account || account.authVersion !== user.authVersion) {
    return {
      error: "Sesija više nije važeća.",
    };
  }

  const isCurrentPasswordValid = await verifyPassword(
    account.passwordHash,
    parsed.data.currentPassword
  );

  if (!isCurrentPasswordValid) {
    return {
      error: "Trenutna lozinka nije ispravna.",
    };
  }

  const newPasswordHash = await hashPassword(
    parsed.data.newPassword
  );

  const changed = await withActiveSession(
  user,
    async (tx) => {
    const result = await tx.user.updateMany({
      where: {
        id: user.id,
        passwordHash: account.passwordHash,
        authVersion: user.authVersion,
      },
      data: {
        passwordHash: newPasswordHash,
        authVersion: {
          increment: 1,
        },
      },
    });

    if (result.count !== 1) {
      return false;
    }

    await tx.session.deleteMany({
      where: {
        userId: user.id,
      },
    });

    return true;
  });

  if (!changed) {
    return {
      error: "Podaci su u međuvremenu promijenjeni. Prijavite se ponovo.",
    };
  }

  await clearSessionCookie();

  redirect("/login?passwordChanged=1");
}

export async function upgradeToAuthorAction(): Promise<ActionState> {
  await assertSameOrigin();

  const user = await requireUser();

  if (user.role !== "READER") {
    return {
      error: "Ova promjena korisničke uloge nije dozvoljena.",
    };
  }

  const result = await withActiveSession(
    user,

    (tx) =>
      tx.user.updateMany({
        where: {
          id: user.id,
          role: "READER",
          authVersion: user.authVersion,
        },

        data: {
          role: "AUTHOR",
        },
      })
  );

  if (result?.count !== 1) {
    return {
      error: "Promjena uloge nije izvršena.",
    };
  }

  revalidatePath("/", "layout");

  return {
    success: "Vaš račun sada ima ulogu autora.",
  };
}
