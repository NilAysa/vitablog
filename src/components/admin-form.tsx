
"use client";

import {
  useActionState,
  startTransition,
  type FormEvent,
  type ReactNode,
} from "react";

import type { ActionState } from "@/lib/action-state";

import {
  FormFeedback,
} from "@/components/form-feedback";

type AdminFormProps = {
  action: (
    state: ActionState,
    formData: FormData
  ) => Promise<ActionState>;

  children: ReactNode;
  label: string;
  secondary?: boolean;
  danger?: boolean;
  confirmation?: string;
};

export default function AdminForm({
  action,
  children,
  label,
  secondary = false,
  danger = false,
  confirmation,
}: AdminFormProps) {
  const [state, dispatch, pending] =
    useActionState(action, {});

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (pending) {
      return;
    }

    if (
      confirmation &&
      !window.confirm(confirmation)
    ) {
      return;
    }

    const data = new FormData(event.currentTarget);

    startTransition(() => {
      dispatch(data);
    });
  }

  return (
    <form
    action={dispatch}
    onSubmit={handleSubmit}
    className="form-stack"
    >
      <fieldset
        disabled={pending}
        className="admin-fieldset"
      >
        {children}

        <button
          type="submit"
          className={
            danger
              ? "button button-danger"
              : secondary
                ? "button button-secondary"
                : "button"
          }
          disabled={pending}
        >
          {pending ? "Obrada..." : label}
        </button>
      </fieldset>

      <FormFeedback state={state} />
    </form>
  );
}
