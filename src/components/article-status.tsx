import type {
  ArticleStatus as Status,
} from "@/generated/prisma/client";

import {
  articleStatusLabels,
} from "@/lib/article-status";

export default function ArticleStatus({
  status,
}: {
  status: Status;
}) {
  return (
    <span
      className={`article-status status-${status.toLowerCase()}`}
    >
      {articleStatusLabels[status]}
    </span>
  );
}