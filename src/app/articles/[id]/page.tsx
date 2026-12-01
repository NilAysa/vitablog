
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";

import {
  getPublishedArticle,
} from "@/services/articles";

import SaveArticleForm from "@/components/save-article-form";

import styles from "./article.module.css";

export const metadata: Metadata = {
  title: "Članak",
};

export const dynamic = "force-dynamic";

type ArticlePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ArticlePage({
  params,
}: ArticlePageProps) {
  const { id } = await params;

  const result = await getPublishedArticle(id);

  if (!result) {
    notFound();
  }

  const { article } = result;

  const date = article.publishedAt
    ? new Intl.DateTimeFormat("bs-BA", {
        dateStyle: "long",
        timeZone: "Europe/Sarajevo",
      }).format(article.publishedAt)
    : null;

  return (
    <main className={`container ${styles.page}`}>
      <Link
        href="/#catalog"
        className={styles.backLink}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Nazad na članke
      </Link>

      <article className={styles.article}>
        <header className={styles.heading}>
          <span className={styles.category}>
            {article.category?.name ?? "Općenito"}
          </span>

          <h1>{article.title}</h1>

          <p className={styles.summary}>
            {article.summary}
          </p>

          <div className={styles.metadata}>
            <span>
              {article.author.displayName}
            </span>

            {date && article.publishedAt && (
              <time
                dateTime={
                  article.publishedAt.toISOString()
                }
              >
                {date}
              </time>
            )}
          </div>
        </header>

        {result.kind === "full" ? (
          <>
            <div className={styles.toolbar}>
              <SaveArticleForm
                articleId={article.id}
                isSaved={result.isSaved}
              />
            </div>

            <div className={styles.body}>
              {result.article.body}
            </div>
          </>
        ) : (
          <section className={styles.locked}>
            <div className={styles.lockIcon}>
              <LockKeyhole
                size={25}
                aria-hidden="true"
              />
            </div>

            <h2>Nastavite čitati</h2>

            <p>
              Prijavite se ili kreirajte besplatan
              VitaBlog račun za pristup punom
              sadržaju članka.
            </p>

            <div className={styles.lockActions}>
              <Link href="/login" className="button">
                Prijavi se
              </Link>

              <Link
                href="/register"
                className="button button-secondary"
              >
                Kreiraj račun
              </Link>
            </div>
          </section>
        )}
        <aside
          className="health-disclaimer"
          aria-label="Napomena o zdravstvenom sadržaju"
        >
          <strong>Važna napomena</strong>

          <p>
            Sadržaj VitaBloga namijenjen je informiranju
            i edukaciji te nije zamjena za profesionalni
            medicinski savjet, dijagnozu ili liječenje.
            Moderatorsko odobravanje članka ne predstavlja
            stručnu medicinsku potvrdu njegovog sadržaja.
          </p>
        </aside>
      </article>
    </main>
  );
}
