
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  getAuthorArticle,
  getAuthorCategories,
} from "@/services/author";

import {
  canEditArticle,
  canDeleteArticle,
  canTransitionArticle,
} from "@/lib/permissions";


import ArticleStatus from "@/components/article-status";

import {
  ArticleDraftForm,
  ArticleOperationForm,
} from "@/components/author-forms";

export const metadata: Metadata = {
  title: "Upravljanje člankom",
};

export const dynamic = "force-dynamic";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("bs-BA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Sarajevo",
  }).format(date);
}

export default async function AuthorArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const article = await getAuthorArticle(id);

  if (!article) {
    notFound();
  }

  const latestDecision = article.decisions[0];

  const hasRelevantReason =
    Boolean(latestDecision?.reason) &&
    (
      latestDecision?.type === "REJECT" ||
      latestDecision?.type === "HIDE"
    ) &&
    (
      article.status === "DRAFT" ||
      article.status === "PENDING" ||
      article.status === "REJECTED" ||
      article.status === "HIDDEN"
    );

  const editable = canEditArticle(
    "AUTHOR",
    article.status,
    true
  );

  const deletable = canDeleteArticle(
    "AUTHOR",
    article.status,
    true,
    article.everSubmitted
  );

  const canReturnToDraft = canTransitionArticle(
    "AUTHOR",
    article.status,
    "DRAFT",
    true
  );

  const canWithdraw = canTransitionArticle(
    "AUTHOR",
    article.status,
    "WITHDRAWN",
    true
  );

  const canRepublish = canTransitionArticle(
    "AUTHOR",
    article.status,
    "PUBLISHED",
    true
  );

  const categories = editable
    ? await getAuthorCategories(
        article.categoryId
      )
    : [];

  return (
    <main className="container dashboard">
      <Link
        href="/author"
        className="editor-back"
      >
        <ArrowLeft
          size={17}
          aria-hidden="true"
        />
        Nazad na moje članke
      </Link>

      <div className="page-heading">
        <p className="eyebrow">
          Upravljanje člankom
        </p>

        <h1>
          {article.title || "Novi članak"}
        </h1>

        <ArticleStatus status={article.status} />
      </div>

      <div className="editor-layout">
        <section className="panel">
          <div className="panel-heading">
            <h2>
              {editable
                ? "Uređivanje članka"
                : "Sadržaj članka"}
            </h2>

            <p>
              {editable
                ? "Pripremite sadržaj prije slanja na pregled."
                : "U trenutnom statusu uređivanje nije dostupno."}
            </p>
          </div>

          {editable ? (
            <ArticleDraftForm
                key={`${article.id}:${article.version}`}
                article={{
                    id: article.id,
                    title: article.title,
                    summary: article.summary,
                    body: article.body,
                    categoryId: article.categoryId,
                    version: article.version,
                }}
                categories={categories}
            />
          ) : (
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
          )}
        </section>

        <aside className="editor-sidebar">
          <section className="panel">
            <div className="panel-heading">
              <h2>Status članka</h2>
            </div>

            <dl className="account-details">
              <div>
                <dt>Trenutni status</dt>
                <dd>
                  <ArticleStatus
                    status={article.status}
                  />
                </dd>
              </div>

              <div>
                <dt>Kreirano</dt>
                <dd>
                  {formatDate(article.createdAt)}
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

              <div>
                <dt>Prethodno slan na pregled</dt>
                <dd>
                  {article.everSubmitted
                    ? "Da"
                    : "Ne"}
                </dd>
              </div>
            </dl>

            {article.status === "PENDING" && (
              <p className="form-notice">
                Članak čeka moderatorski pregled.
              </p>
            )}

            {article.status === "HIDDEN" && (
              <p className="form-notice">
                Članak je skriven odlukom
                administratora. Za izmjenu ga
                vratite u nacrt.
              </p>
            )}

            {article.status === "PUBLISHED" && (
              <Link
                href={`/articles/${article.id}`}
                className="button button-secondary"
                prefetch={false}
              >
                Pogledaj objavljeni članak
              </Link>
            )}

            <div className="status-actions">
              {canReturnToDraft && (
                <ArticleOperationForm
                  articleId={article.id}
                  version={article.version}
                  intent="returnToDraft"
                  label={
                    article.status === "PENDING"
                      ? "Povuci zahtjev za pregled"
                      : "Vrati u nacrt"
                  }
                  confirmation="Želite li vratiti članak u nacrt?"
                />
              )}

              {canWithdraw && (
                <ArticleOperationForm
                  articleId={article.id}
                  version={article.version}
                  intent="withdraw"
                  label="Povuci članak"
                  confirmation="Članak više neće biti dostupan čitaocima. Nastaviti?"
                />
              )}

              {canRepublish && (
                <ArticleOperationForm
                  articleId={article.id}
                  version={article.version}
                  intent="republish"
                  label="Ponovo objavi"
                  confirmation="Želite li ponovo objaviti neizmijenjeni članak?"
                />
              )}
            </div>
          </section>

          {deletable && (
            <section className="panel">
              <div className="panel-heading">
                <h2>Brisanje nacrta</h2>

                <p>
                  Nacrt nikada nije bio poslan
                  na moderatorski pregled.
                  Brisanje je trajno.
                </p>
              </div>

              <ArticleOperationForm
                articleId={article.id}
                version={article.version}
                intent="delete"
                label="Obriši nacrt"
                confirmation="Trajno obrisati ovaj nacrt?"
                danger
              />
            </section>
          )}
        </aside>
      </div>

      {article.decisions[0]?.reason && (
        <section className="panel moderation-history">
          <div className="panel-heading">
            <h2>Moderatorski pregled</h2>

            <p>
              Informacije o trenutnom stanju
              pregleda vašeg članka.
            </p>
          </div>

          {article.status === "PUBLISHED" && (
            <div className="moderator-notice moderator-success">
              <strong>Članak je odobren i objavljen</strong>

              <p>
                Vaš članak je trenutno dostupan
                čitaocima. Nema aktivne moderatorske
                napomene koja zahtijeva doradu.
              </p>
            </div>
          )}

          {article.status === "WITHDRAWN" && (
            <div className="moderator-notice">
              <strong>Članak je povučen</strong>

              <p>
                Povukli ste članak iz javne objave.
                Možete ga ponovo objaviti bez izmjene
                sadržaja ili vratiti u nacrt radi dorade.
              </p>
            </div>
          )}

          {article.status === "PENDING" && (
            <div className="moderator-notice">
              <strong>Članak čeka pregled</strong>

              <p>
                Moderator će pregledati poslanu
                verziju i donijeti odluku.
              </p>
            </div>
          )}

          {article.status === "DRAFT" &&
            !hasRelevantReason && (
              <p className="muted">
                Članak trenutno nije na moderatorskom
                pregledu.
              </p>
            )}

          {hasRelevantReason && latestDecision && (
            <div className="moderator-notice moderator-warning">
              <strong>
                {article.status === "DRAFT" ||
                article.status === "PENDING"
                  ? "Prethodna moderatorska napomena"
                  : latestDecision.type === "REJECT"
                    ? "Razlog odbijanja"
                    : "Razlog skrivanja"}
              </strong>

              <p className="moderator-reason">
                {latestDecision.reason}
              </p>

              {article.status === "DRAFT" && (
                <small>
                  Uzmite prethodnu napomenu u obzir
                  prilikom dorade članka.
                </small>
              )}

              {article.status === "PENDING" && (
                <small>
                  Nova verzija članka čeka
                  moderatorsku odluku.
                </small>
              )}
            </div>
          )}

          {!hasRelevantReason &&
            (
              article.status === "REJECTED" ||
              article.status === "HIDDEN"
            ) && (
              <p className="muted">
                Obrazloženje trenutno nije dostupno.
              </p>
            )}
        </section>
      )}
    </main>
  );
}
