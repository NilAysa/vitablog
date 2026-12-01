
"use client";

import { useActionState } from "react";
import {
  Bookmark,
  BookmarkCheck,
} from "lucide-react";

import {
  changeSavedArticleAction,
} from "@/actions/saved";

import {
  FormFeedback,
} from "@/components/form-feedback";

import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export default function SaveArticleForm({
  articleId,
  isSaved,
}: {
  articleId: string;
  isSaved: boolean;
}) {
  const [state, formAction, pending] =
    useActionState(
      changeSavedArticleAction,
      initialState
    );

  return (
    <form
      action={formAction}
      className="save-form"
    >
      <input
        type="hidden"
        name="articleId"
        value={articleId}
      />

      <input
        type="hidden"
        name="intent"
        value={isSaved ? "remove" : "save"}
      />

      <button
        type="submit"
        className={
          isSaved
            ? "button button-secondary"
            : "button"
        }
        disabled={pending}
      >
        {isSaved ? (
          <BookmarkCheck
            size={17}
            aria-hidden="true"
          />
        ) : (
          <Bookmark
            size={17}
            aria-hidden="true"
          />
        )}

        {pending
          ? "Obrada..."
          : isSaved
            ? "Ukloni iz sačuvanih"
            : "Sačuvaj članak"}
      </button>

      <FormFeedback state={state} />
    </form>
  );
}
