// stranica korisničkog profila

import type { Metadata } from "next";

import { requireUser } from "@/lib/auth";

import {
  ProfileNameForm,
  ChangePasswordForm,
  UpgradeRoleForm,
} from "@/components/profile-forms";

import { logoutAction } from "@/actions/auth";

export const metadata: Metadata = {
  title: "Moj profil",
};

const roleLabels = {
  READER: "Čitalac",
  AUTHOR: "Autor",
  ADMIN: "Administrator",
} as const;

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <main className="container dashboard">
      <div className="page-heading">
        <p className="eyebrow">Korisnički račun</p>

        <h1>Moj profil</h1>

        <p className="muted">
          Pregledajte i uredite svoje korisničke podatke.
        </p>
      </div>

      <div className="profile-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Osnovni podaci</h2>
            <p>Informacije o vašem računu.</p>
          </div>

          <dl className="account-details">
            <div>
              <dt>E-mail adresa</dt>
              <dd>{user.email}</dd>
            </div>

            <div>
              <dt>Korisnička uloga</dt>

              <dd>
                <span className="role-badge">
                  {roleLabels[user.role]}
                </span>
              </dd>
            </div>

            <div>
              <dt>Datum registracije</dt>

              <dd>
                {new Intl.DateTimeFormat("bs-BA", {
                  dateStyle: "medium",
                  timeZone: "Europe/Sarajevo",
                }).format(user.createdAt)}
              </dd>
            </div>
          </dl>

          <ProfileNameForm
            displayName={user.displayName}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Promjena lozinke</h2>

            <p>
              Zaštitite pristup svom korisničkom računu.
            </p>
          </div>

          <ChangePasswordForm />
        </section>

        {user.role === "READER" && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Postanite autor</h2>
              <p>Podijelite svoje znanje s drugima.</p>
            </div>

            <UpgradeRoleForm />
          </section>
        )}

        <section className="panel">
          <div className="panel-heading">
            <h2>Aktivna sesija</h2>

            <p>
              Odjavite se sa trenutnog uređaja.
            </p>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="button button-secondary"
            >
              Odjavi se
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
