// Zajednička komponenta za poruke i dugmad

import type { ActionState } from "@/lib/action-state";

export function FormFeedback({
  state,
}: {
  state: ActionState;
}) {
  if (state.error) {
    return (
      <p className="form-error" role="alert">
        {state.error}
      </p>
    );
  }

  if (state.success) {
    return (
      <p className="form-success" role="status">
        {state.success}
      </p>
    );
  }

  return null;
}

export function SubmitButton({
  pending,
  children,
  pendingText = "Obrada...",
}: {
  pending: boolean;
  children: React.ReactNode;
  pendingText?: string;
}) {
  return (
    <button
      type="submit"
      className="button"
      disabled={pending}
    >
      {pending ? pendingText : children}
    </button>
  );
}
