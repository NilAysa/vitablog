import type {
  ArticleStatus,
} from "@/generated/prisma/client";

export const articleStatusLabels: Record<
  ArticleStatus,
  string
> = {
  DRAFT: "Nacrt",
  PENDING: "Na pregledu",
  PUBLISHED: "Objavljen",
  REJECTED: "Odbijen",
  WITHDRAWN: "Povučen",
  HIDDEN: "Skriven",
};

export const moderationLabels = {
  APPROVE: "Odobravanje",
  REJECT: "Odbijanje",
  HIDE: "Skrivanje",
  RESTORE: "Ponovno objavljivanje",
} as const;