
import type { Metadata } from "next";

import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { getAdminArticle } from "@/services/admin";

import {
  moderateArticleAction,
} from "@/actions/admin";

import {
  moderationOperations,
} from "@/lib/admin-validation";

import {
  articleStatusLabels,
  moderationLabels,
} from "@/lib/article-status";

import ArticleStatus from "@/components/article-status";
import AdminForm from "@/components/admin-form";

export const metadata: Metadata = {
  title: "Moderatorski pregled",
};

export const dynamic = "force-dynamic";

type ModerationIntent =
  keyof typeof moderationOperations;

const operationLabels: Record<
  ModerationIntent,
  string
> = {
  approve: "Odobri i objavi",
  reject: "Odbij članak",
  hide: "Sakrij članak",
  restore: "Ponovo objavi",
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("bs-BA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Sarajevo",
  }).format(date);
}

function ModerationForm({
  articleId,
  version,
  intent,
}: {
  articleId: string;
  version: number;
  intent: ModerationIntent;
}) {
  const requiresReason =
    intent === "reject" || intent === "hide";

  return (
    <AdminForm
      action={moderateArticleAction}
      label={operationLabels[intent]}
      danger={requiresReason}
      confirmation="Potvrđujete li ovu moderatorsku odluku?"
    >
      <input
        type="hidden"
        name="articleId"
        value={articleId}
      />

      <input
        type="hidden"
        name="version"
        value={version}
      />

      <input
        type="hidden"
        name="intent"
        value={intent}
      />

      {requiresReason && (
        <div className="field">
          <label htmlFor={`reason-${intent}`}>
            {intent === "reject"
              ? "Razlog odbijanja"
              : "Razlog skrivanja"}
          </label>

          <textarea
            id={`reason-${intent}`}
            name="reason"
            rows={4}
            maxLength={2000}
            placeholder="Obrazložite svoju odluku..."
            required
          />
        </div>
      )}
    </AdminForm>
  );
}

export default async function AdminArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const article = await getAdminArticle(id);

  if (!article) {
    notFound();
  }

  const operations = (
    Object.keys(moderationOperations) as
      ModerationIntent[]
  ).filter(
    (intent) =>
      moderationOperations[intent].from ===
      article.status
  );

  return (
    <main className="container dashboard">
      <Link
        href="/admin"
        className="editor-back"
      >
        <ArrowLeft
          size={17}
          aria-hidden="true"
        />

        Nazad na moderaciju
      </Link>

      <div className="page-heading">
        <p className="eyebrow">
          Moderatorski pregled
        </p>

        <h1>{article.title || "Bez naslova"}</h1>

        <ArticleStatus status={article.status} />
      </div>

      <div className="editor-layout">
        <section className="panel">
          <div className="panel-heading">
            <h2>Sadržaj članka</h2>

            <p>
              Sadržaj je dostupan samo za pregled.
              Administrator ne može uređivati tekst.
            </p>
          </div>

          <div className="article-preview">
            <p className="eyebrow">
              {article.category?.name ??
                "Bez kategorije"}
            </p>

            <h3>
              {article.title || "Bez naslova"}
            </h3>

            <p className="muted">
              {article.summary}
            </p>

            <div className="article-preview-body">
              {article.body}
            </div>
          </div>
        </section>

        <aside className="editor-sidebar">
          <section className="panel">
            <div className="panel-heading">
              <h2>Podaci o članku</h2>
            </div>

            <dl className="account-details">
              <div>
                <dt>Autor</dt>
                <dd>{article.author.displayName}</dd>
              </div>

              <div>
                <dt>Status</dt>
                <dd>
                  <ArticleStatus
                    status={article.status}
                  />
                </dd>
              </div>

              <div>
                <dt>Kategorija</dt>
                <dd>
                  {article.category?.name ??
                    "Bez kategorije"}
                </dd>
              </div>

              <div>
                <dt>Posljednja izmjena</dt>
                <dd>
                  {formatDate(article.updatedAt)}
                </dd>
              </div>

              <div>
                <dt>Verzija</dt>
                <dd>{article.version}</dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Moderatorska odluka</h2>

              <p>
                Odaberite dozvoljenu operaciju
                za trenutni status članka.
              </p>
            </div>

            {operations.length === 0 ? (
              <p className="muted">
                U ovom statusu nije dostupna
                moderatorska operacija.
              </p>
            ) : (
              <div className="moderation-actions">
                {operations.map((intent) => (
                  <ModerationForm
                    key={`${intent}:${article.version}`}
                    articleId={article.id}
                    version={article.version}
                    intent={intent}
                  />
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      <section className="panel moderation-history">
        <div className="panel-heading">
          <h2>Historija moderatorskih odluka</h2>

          <p>
            Prethodne odluke nije moguće
            uređivati niti brisati kroz aplikaciju.
          </p>
        </div>

        {article.decisions.length === 0 ? (
          <p className="muted">
            Još nema moderatorskih odluka.
          </p>
        ) : (
          <div className="decision-list">
            {article.decisions.map((decision) => (
              <article
                key={decision.id}
                className="decision-item"
              >
                <div className="decision-heading">
                  <strong>
                    {moderationLabels[decision.type]}
                  </strong>

                  <span className="field-hint">
                    {formatDate(decision.createdAt)}
                  </span>
                </div>

                <p className="muted">
                  Moderator:{" "}
                  {decision.admin.displayName}
                </p>

                <p className="muted">
                  {
                    articleStatusLabels[
                      decision.fromStatus
                    ]
                  }
                  {" → "}
                  {
                    articleStatusLabels[
                      decision.toStatus
                    ]
                  }
                </p>

                {decision.reason && (
                  <p className="decision-reason">
                    {decision.reason}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
