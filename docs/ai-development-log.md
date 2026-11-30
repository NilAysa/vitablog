# Evidencija korištenja AI alata

## 27.11.2026. – Arhitektura i inicijalizacija

Korišteni alat: ChatGPT, GPT-6.2

Namjena:
- Analiza sigurnosne politike aplikacije.
- Analiza zahtjeva ispitnog projektnog zadatka.
- Odabir tehnologija i arhitekture.
- Modeliranje PostgreSQL baze.
- Generisanje inicijalnog programskog koda.
- Definisanje sigurnosnih pravila.
- Generisanje automatskih testova.

Način provjere:
- Poređenje rješenja sa sigurnosnom politikom.
- Provjera službene tehničke dokumentacije.
- Lokalno pokretanje aplikacije.
- Provjera migracija i automatskih testova.

Uočeni nedostaci:
Dopuniti nakon praktične provjere generisanog koda.

## Faza 2 – Autentifikacija i korisnički računi

Korišteni alat: ChatGPT, GPT-6.2

### Namjena

- Implementacija registracije i prijave.
- Implementacija serverskih korisničkih sesija.
- Argon2id hashiranje lozinki.
- Zaštita sesijskih tokena.
- Ograničavanje pokušaja autentifikacije.
- Serverska validacija i autorizacija.
- Zaštita od CSRF napada.
- Upravljanje vlastitim korisničkim profilom.
- Kontrolisana promjena korisničke uloge.
- Odvojeno kreiranje administratorskog računa.
- Generisanje automatskih sigurnosnih testova.
- Definisanje sigurnosnih HTTP headera.

### Način provjere

- Poređenje sa sigurnosnom politikom VitaBloga.
- Konsultovanje Next.js i OWASP dokumentacije.
- Automatski unit testovi.
- Ručno testiranje funkcionalnosti i prava pristupa.
- Pregled podataka u PostgreSQL bazi.
- Provjera sesijskih cookieja.
- Provjera zavisnosti pomoću npm audit.

### Rezultati i uočeni nedostaci

Dopuniti stvarnim rezultatima testiranja,
uočenim greškama i izvršenim ispravkama.