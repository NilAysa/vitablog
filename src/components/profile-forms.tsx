// Forme za uređivanje korisničkog profila


"use client";

import { useActionState } from "react";

import {
  updateProfileAction,
  changePasswordAction,
  upgradeToAuthorAction,
} from "@/actions/profile";

import {
  FormFeedback,
  SubmitButton,
} from "@/components/form-feedback";

import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export function ProfileNameForm({
  displayName,
}: {
  displayName: string;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState
  );

  return (
    <form action={formAction} className="form-stack">
      <div className="field">
        <label htmlFor="displayName">
          Ime za prikaz
        </label>

        <input
          id="displayName"
          name="displayName"
          type="text"
          defaultValue={displayName}
          autoComplete="name"
          minLength={2}
          maxLength={80}
          required
        />
      </div>

      <FormFeedback state={state} />

      <SubmitButton pending={pending}>
        Sačuvaj promjene
      </SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePasswordAction,
    initialState
  );

  return (
    <form action={formAction} className="form-stack">
      <div className="field">
        <label htmlFor="currentPassword">
          Trenutna lozinka
        </label>

        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="newPassword">
          Nova lozinka
        </label>

        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={15}
          maxLength={128}
          required
        />

        <span className="field-hint">
          Najmanje 15 znakova.
        </span>
      </div>

      <div className="field">
        <label htmlFor="confirmPassword">
          Potvrdite novu lozinku
        </label>

        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={15}
          maxLength={128}
          required
        />
      </div>

      <FormFeedback state={state} />

      <SubmitButton pending={pending}>
        Promijeni lozinku
      </SubmitButton>

      <p className="field-hint">
        Nakon promjene lozinke bit ćete odjavljeni
        sa svih uređaja.
      </p>
    </form>
  );
}

export function UpgradeRoleForm() {
  const [state, formAction, pending] = useActionState(
    upgradeToAuthorAction,
    initialState
  );

  return (
    <form action={formAction} className="form-stack">
      <p className="muted">
        Kao autor moći ćete pisati vlastite članke
        i slati ih administratoru na pregled.
        Ova promjena uloge je trajna.
      </p>

      <FormFeedback state={state} />

      <SubmitButton pending={pending}>
        Postani autor
      </SubmitButton>
    </form>
  );
}
