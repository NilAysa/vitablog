/*
Validacija u HTML formi nije sigurnosna zaštita. Korisnik može zaobići browser i direktno poslati zahtjev serveru.

Zbog toga ćemo sve podatke provjeravati pomoću Zoda na serveru.

Posebno obrati pažnju na registrationRoleSchema.

Server prihvata isključivo READER ili AUTHOR. Ako neko direktnim zahtjevom pošalje vrijednost ADMIN, registracija neće proći validaciju.

E-mail adrese normalizujemo u mala slova prije spremanja u bazu, dok lozinke ne skraćujemo, ne pretvaramo u mala slova i ne uklanjamo razmake iz njih.

*/
import { z } from "zod";

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Ime mora imati najmanje 2 znaka.")
  .max(80, "Ime može imati najviše 80 znakova.")
  .refine(
    (value) => !/[\u0000-\u001F\u007F-\u009F]/u.test(value),
    "Ime sadrži nedozvoljene znakove."
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "E-mail adresa je preduga.")
  .email("Unesite ispravnu e-mail adresu.");

export const passwordSchema = z
  .string()
  .min(15, "Lozinka mora imati najmanje 15 znakova.")
  .max(128, "Lozinka može imati najviše 128 znakova.");

const existingPasswordSchema = z
  .string()
  .min(1, "Unesite lozinku.")
  .max(128, "Lozinka je preduga.");

export const registrationRoleSchema = z.enum([
  "READER",
  "AUTHOR",
]);

export const registerSchema = z
  .object({
    displayName: displayNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().max(128),
    role: registrationRoleSchema,
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Lozinke se ne podudaraju.",
      path: ["confirmPassword"],
    }
  );

export const loginSchema = z.object({
  email: emailSchema,
  password: existingPasswordSchema,
});

export const updateProfileSchema = z.object({
  displayName: displayNameSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: existingPasswordSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string().max(128),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Nove lozinke se ne podudaraju.",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "Nova lozinka mora biti različita od trenutne.",
      path: ["newPassword"],
    }
  );
