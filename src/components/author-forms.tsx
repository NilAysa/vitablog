
"use client";

import {
  useActionState,
  useState,
  startTransition,
  type FormEvent,
} from "react";

import { authorArticleAction } from "@/actions/author";

import {
  FormFeedback,
} from "@/components/form-feedback";

import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

type DraftFormProps = {
  article: {
    id: string;
    title: string;
    summary: string;
    body: string;
    categoryId: string | null;
    version: number;
  };

  categories: {
    id: string;
    name: string;
    isActive: boolean;
  }[];
};

export function ArticleDraftForm({
  article,
  categories,
}: DraftFormProps) {
  const [state, formAction, pending] =
    useActionState(
      authorArticleAction,
      initialState
    );

  const [title, setTitle] = useState(
    article.title
  );

  const [summary, setSummary] = useState(
    article.summary
  );

  const [body, setBody] = useState(
    article.body
  );

  const [categoryId, setCategoryId] = useState(
    article.categoryId ?? ""
  );

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
    ) {
    event.preventDefault();

    if (pending) {
        return;
    }

    const submitter = (
        event.nativeEvent as SubmitEvent
    ).submitter;

    const intent =
        submitter instanceof HTMLButtonElement &&
        submitter.value === "submit"
        ? "submit"
        : "save";

    const data = new FormData();

    data.set("articleId", article.id);
    data.set("version", String(article.version));
    data.set("intent", intent);

    data.set("title", title);
    data.set("summary", summary);
    data.set("body", body);
    data.set("categoryId", categoryId);

    startTransition(() => {
        formAction(data);
    });
    }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      className="form-stack"
    >
      <input
        type="hidden"
        name="articleId"
        value={article.id}
      />

      <input
        type="hidden"
        name="version"
        value={article.version}
      />

      <div className="field">
        <label htmlFor="article-title">
          Naslov članka
        </label>

        <input
          id="article-title"
          name="title"
          value={title}
          disabled={pending}
          onChange={(event) =>
            setTitle(event.target.value)
          }
          maxLength={180}
          placeholder="Unesite naslov članka"
        />
      </div>

      <div className="field">
        <label htmlFor="article-category">
          Kategorija
        </label>

        <select
            id="article-category"
            name="categoryId"
            value={categoryId}
            disabled={pending}
            onChange={(event) =>
                setCategoryId(event.target.value)
            }
            >
            <option value="">
                Odaberite kategoriju
            </option>

            {categories.map((category) => (
                <option
                key={category.id}
                value={category.id}
                >
                {category.name}
                {!category.isActive
                    ? " (neaktivna)"
                    : ""}
                </option>
            ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="article-summary">
          Sažetak
        </label>

        <textarea
          id="article-summary"
          name="summary"
          rows={4}
          value={summary}
          disabled={pending}
          onChange={(event) =>
            setSummary(event.target.value)
          }
          maxLength={500}
          placeholder="Kratko predstavite sadržaj članka..."
        />

        <span className="field-hint">
          {summary.length}/500 znakova
        </span>
      </div>

      <div className="field">
        <label htmlFor="article-body">
          Sadržaj članka
        </label>

        <textarea
          id="article-body"
          name="body"
          className="article-editor"
          rows={16}
          value={body}
          disabled={pending}
          onChange={(event) =>
            setBody(event.target.value)
          }
          maxLength={30000}
          placeholder="Započnite pisanje članka..."
        />

        <span className="field-hint">
          {body.length}/30000 znakova
        </span>
      </div>

      <FormFeedback state={state} />

      <div className="editor-actions">
        <button
          type="submit"
          name="intent"
          value="save"
          className="button button-secondary"
          disabled={pending}
        >
          {pending
            ? "Obrada..."
            : "Sačuvaj nacrt"}
        </button>

        <button
          type="submit"
          name="intent"
          value="submit"
          className="button"
          disabled={pending}
        >
          Sačuvaj i pošalji na pregled
        </button>
      </div>

      <p className="field-hint">
        Nacrt možete sačuvati i ako nije kompletan.
        Nakon slanja na pregled, uređivanje nije
        moguće dok članak ponovo ne vratite u nacrt.
      </p>
    </form>
  );
}

type ArticleOperation =
  | "returnToDraft"
  | "withdraw"
  | "republish"
  | "delete";

export function ArticleOperationForm({
  articleId,
  version,
  intent,
  label,
  confirmation,
  danger = false,
}: {
  articleId: string;
  version: number;
  intent: ArticleOperation;
  label: string;
  confirmation?: string;
  danger?: boolean;
}) {
  const [state, formAction, pending] =
    useActionState(
      authorArticleAction,
      initialState
    );

  return (
    <form
      action={formAction}
      className="form-stack"
      onSubmit={(event) => {
        if (
          confirmation &&
          !window.confirm(confirmation)
        ) {
          event.preventDefault();
        }
      }}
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

      <button
        type="submit"
        className={
          danger
            ? "button button-danger"
            : "button button-secondary"
        }
        disabled={pending}
      >
        {pending ? "Obrada..." : label}
      </button>

      <FormFeedback state={state} />
    </form>
  );
}
