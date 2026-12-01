// Forme za registraciju i prijavu

"use client";

import {
  useActionState,
  useState,
  type FormEvent,
} from "react";

import {
  loginAction,
  registerAction,
} from "@/actions/auth";

import {
  FormFeedback,
  SubmitButton,
} from "@/components/form-feedback";

import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <form action={formAction} className="form-stack">
      <div className="field">
        <label htmlFor="email">E-mail adresa</label>

        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="ime@primjer.ba"
          maxLength={254}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="password">Lozinka</label>

        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Unesite lozinku"
          maxLength={128}
          required
        />
      </div>

      <FormFeedback state={state} />

      <SubmitButton
        pending={pending}
        pendingText="Prijavljivanje..."
      >
        Prijavi se
      </SubmitButton>
    </form>
  );
}


export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState
  );

  const [clientError, setClientError] =
    useState<string | null>(null);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    const data = new FormData(event.currentTarget);

    if (
      data.get("password") !==
      data.get("confirmPassword")
    ) {
      event.preventDefault();

      setClientError("Lozinke se ne podudaraju.");
      return;
    }

    setClientError(null);
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      onChange={() => setClientError(null)}
      className="form-stack"
    >
      <div className="field">
        <label htmlFor="displayName">
          Ime za prikaz
        </label>

        <input
          id="displayName"
          name="displayName"
          type="text"
          autoComplete="name"
          placeholder="Vaše ime"
          minLength={2}
          maxLength={80}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="email">
          E-mail adresa
        </label>

        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="ime@primjer.ba"
          maxLength={254}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="password">Lozinka</label>

        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={15}
          maxLength={128}
          required
        />

        <span className="field-hint">
          Koristite najmanje 15 znakova.
        </span>
      </div>

      <div className="field">
        <label htmlFor="confirmPassword">
          Potvrdite lozinku
        </label>

        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={15}
          maxLength={128}
          aria-invalid={Boolean(clientError)}
          aria-describedby={
            clientError
              ? "register-password-error"
              : undefined
          }
          required
        />

        {clientError && (
          <p
            id="register-password-error"
            className="form-error"
            role="alert"
          >
            {clientError}
          </p>
        )}
      </div>

      <fieldset className="role-options">
        <legend>Vrsta računa</legend>

        <label className="role-option">
          <input
            type="radio"
            name="role"
            value="READER"
            defaultChecked
            required
          />

          <span>
            <strong>Čitalac</strong>

            <small>
              Čitajte i čuvajte objavljene članke.
            </small>
          </span>
        </label>

        <label className="role-option">
          <input
            type="radio"
            name="role"
            value="AUTHOR"
            required
          />

          <span>
            <strong>Autor</strong>

            <small>
              Čitajte, pišite i šaljite vlastite
              članke na pregled.
            </small>
          </span>
        </label>
      </fieldset>

      {!clientError && <FormFeedback state={state} />}

      <SubmitButton
        pending={pending}
        pendingText="Kreiranje računa..."
      >
        Kreiraj račun
      </SubmitButton>
    </form>
  );
}
