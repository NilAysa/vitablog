// Ovaj fajl predstavlja centralizovanu implementaciju velikog dijela sigurnosne politike.

import type {
  Role,
  ArticleStatus,
} from "@/generated/prisma/client";

export const ADMIN_ARTICLE_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "WITHDRAWN",
  "HIDDEN",
] as const satisfies readonly ArticleStatus[];

export type AdminArticleStatus =
  (typeof ADMIN_ARTICLE_STATUSES)[number];

type Transition = {
  role: Role;
  from: ArticleStatus;
  to: ArticleStatus;
};

const transitions: readonly Transition[] = [
  { role: "AUTHOR", from: "DRAFT", to: "PENDING" },
  { role: "AUTHOR", from: "PENDING", to: "DRAFT" },
  { role: "AUTHOR", from: "REJECTED", to: "DRAFT" },
  { role: "AUTHOR", from: "PUBLISHED", to: "WITHDRAWN" },
  { role: "AUTHOR", from: "WITHDRAWN", to: "PUBLISHED" },
  { role: "AUTHOR", from: "WITHDRAWN", to: "DRAFT" },
  { role: "AUTHOR", from: "HIDDEN", to: "DRAFT" },

  { role: "ADMIN", from: "PENDING", to: "PUBLISHED" },
  { role: "ADMIN", from: "PENDING", to: "REJECTED" },
  { role: "ADMIN", from: "PUBLISHED", to: "HIDDEN" },
  { role: "ADMIN", from: "HIDDEN", to: "PUBLISHED" },
];

export function canTransitionArticle(
  role: Role,
  from: ArticleStatus,
  to: ArticleStatus,
  isOwner: boolean,
): boolean {
  if (role === "AUTHOR" && !isOwner) {
    return false;
  }

  return transitions.some(
    (transition) =>
      transition.role === role &&
      transition.from === from &&
      transition.to === to,
  );
}

export function canEditArticle(
  role: Role,
  status: ArticleStatus,
  isOwner: boolean,
): boolean {
  return (
    role === "AUTHOR" &&
    isOwner &&
    status === "DRAFT"
  );
}

export function canDeleteArticle(
  role: Role,
  status: ArticleStatus,
  isOwner: boolean,
  everSubmitted: boolean,
): boolean {
  return (
    role === "AUTHOR" &&
    isOwner &&
    status === "DRAFT" &&
    !everSubmitted
  );
}

export function canAdminReviewArticle(
  status: ArticleStatus,
  everSubmitted: boolean,
): boolean {
  return (
    everSubmitted &&
    ADMIN_ARTICLE_STATUSES.some(
      (allowedStatus) => allowedStatus === status
    )
  );
}

export function canReadFullArticle(
  role: Role | null,
  status: ArticleStatus,
  isOwner: boolean,
  everSubmitted: boolean,
): boolean {
  if (!role) {
    return false;
  }

  if (status === "PUBLISHED") {
    return true;
  }

  if (role === "AUTHOR" && isOwner) {
    return true;
  }

  if (role === "ADMIN") {
    return canAdminReviewArticle(
      status,
      everSubmitted
    );
  }

  return false;
}
