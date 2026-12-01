
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type {
  ArticleCardData,
} from "@/services/articles";

import styles from "./article-card.module.css";

type ArticleCardProps = {
  article: ArticleCardData;
  children?: React.ReactNode;
};

export default function ArticleCard({
  article,
  children,
}: ArticleCardProps) {
  const publishedDate = article.publishedAt
    ? new Intl.DateTimeFormat("bs-BA", {
        dateStyle: "medium",
        timeZone: "Europe/Sarajevo",
      }).format(article.publishedAt)
    : null;

  return (
    <article className={styles.card}>
      <div className={styles.content}>
        <span className={styles.category}>
          {article.category?.name ?? "Općenito"}
        </span>

        <h3 className={styles.title}>
          <Link
            href={`/articles/${article.id}`}
            prefetch={false}
          >
            {article.title}
          </Link>
        </h3>

        <p className={styles.summary}>
          {article.summary}
        </p>
      </div>

      <div className={styles.metadata}>
        <div>
          <span className={styles.author}>
            {article.author.displayName}
          </span>

          {publishedDate && article.publishedAt && (
            <time
              className={styles.date}
              dateTime={
                article.publishedAt.toISOString()
              }
            >
              {publishedDate}
            </time>
          )}
        </div>

        <Link
          className={styles.readLink}
          href={`/articles/${article.id}`}
          prefetch={false}
          aria-label={`Otvori članak: ${article.title}`}
        >
          <ArrowUpRight
            size={20}
            aria-hidden="true"
          />
        </Link>
      </div>

      {children && (
        <div className={styles.actions}>
          {children}
        </div>
      )}
    </article>
  );
}
