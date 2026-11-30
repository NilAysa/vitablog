// centralne funkcije za kontrolu pristupa


import "server-only";

import { notFound, redirect } from "next/navigation";

import type { Role } from "@/generated/prisma/client";
import { getCurrentSession } from "@/lib/session";

export async function getCurrentUser() {
  const session = await getCurrentSession();

  return session?.user ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();

  if (user.role !== role) {
    notFound();
  }

  return user;
}
