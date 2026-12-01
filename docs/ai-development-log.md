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

## Faza 3 – Katalog i čitanje članaka

Korišteni alat: ChatGPT, GPT-6.2

### Namjena

- Analiza postojećeg izvornog koda.
- Priprema lokalnog razvojnog okruženja.
- Implementacija kataloga objavljenih članaka.
- Pretraga, filtriranje i paginacija.
- Serversko ograničavanje vidljivosti članaka.
- Odvojeno dohvaćanje javnog i zaštićenog sadržaja.
- Implementacija privatne liste sačuvanih članaka.
- Zaštita od neovlaštenog pristupa tuđim zapisima.
- Validacija ulaznih podataka.
- Priprema lokalnih testnih podataka.
- Generisanje automatskih sigurnosnih testova.

### Način provjere

- Provjera TypeScript tipova.
- ESLint analiza.
- Automatski unit testovi.
- Ručno testiranje korisničkih uloga.
- Provjera sadržaja HTTP odgovora.
- Provjera izolacije korisničkih podataka.
- Provjera vidljivosti članaka prema statusu.
- Pregled PostgreSQL podataka.

### Rezultati i uočeni nedostaci

Dopuniti stvarnim rezultatima testiranja i
eventualnim ispravkama generisanog koda.

## Faza 4 i 5 – Autorski panel i administracija

Korišteni alat: ChatGPT, GPT-6.2

### Namjena

- Implementacija autorskog panela.
- Upravljanje nacrtima i statusima članaka.
- Serverska provjera vlasništva nad člancima.
- Kontrola konkurentnih izmjena pomoću verzije.
- Analiza i ispravka resetovanja kategorije
  u React formi.
- Inicijalizacija šest dogovorenih kategorija.
- Implementacija administratorske moderacije.
- Upravljanje aktivnošću kategorija.
- Atomsko evidentiranje moderatorskih odluka.
- Zaštita privatnih autorskih nacrta.
- Generisanje dodatnih sigurnosnih testova.
- Dodavanje napomene o informativnoj prirodi
  zdravstvenog sadržaja.

### Način provjere

- TypeScript i ESLint provjere.
- Vitest testovi.
- Ručno testiranje korisničkih uloga.
- Testiranje nedozvoljenih tranzicija.
- Testiranje zastarjelih verzija članaka.
- Provjera PostgreSQL podataka.
- Provjera historije moderatorskih odluka.

### Rezultati i uočeni nedostaci

Uočen je problem resetovanja odabrane kategorije
nakon izvršavanja akcije autorskog editora.

Predložena ispravka koristi eksplicitno formiranje
FormData objekta, startTransition i ponovnu
inicijalizaciju editora prema verziji članka.

Dopuniti stvarnim rezultatima testiranja i
eventualnim dodatnim ispravkama.

## Faza 6 – Automatizovano end-to-end testiranje

### Namjena korištenja AI alata

- Planiranje automatizovanih funkcionalnih i sigurnosnih testova.
- Konfiguracija Playwright okruženja.
- Izolacija razvojne i automatizovane testne baze.
- Priprema determinističkih testnih podataka.
- Implementacija regresijskih testova registracije.
- Provjera privatnosti članaka i korisničkih kolekcija.
- Provjera administratorskih i autorskih ovlaštenja.
- Testiranje očuvanja kategorije pri ponovnom slanju.
- Provjera integriteta moderatorskih odluka.

### Metodologija

Automatizovani testovi izvršavaju se u Chromium
browseru nad zasebnom Next.js instancom i
izolovanom PostgreSQL bazom.

Rezultati se provjeravaju kroz korisnički
interfejs, HTTP odgovore i stanje baze podataka.

### Rezultati

Broj pripremljenih E2E testova: 16.

Broj uspješnih testova:
Broj neuspješnih testova:
Pronađene greške:
Primijenjene ispravke:

Dopuniti nakon stvarnog izvršavanja testova.


## Faza 7 – Security Hardening

### Namjena korištenja AI alata

- Revizija postojećih sigurnosnih mehanizama.
- Implementacija nonce-based Content Security Policy.
- Učvršćivanje sigurnosnih HTTP headera.
- Ograničavanje cacheiranja privatnih odgovora.
- Primjena principa minimalnih PostgreSQL privilegija.
- Odvajanje vlasničkog i aplikacijskog računa baze.
- Zaštita moderatorske historije od izmjene i brisanja.
- Dodavanje PostgreSQL CHECK ograničenja.
- Transakcijska provjera aktivne korisničke sesije.
- Zaštita od konkurentnih zahtjeva i opoziva sesije.
- Čišćenje isteklih autentifikacijskih podataka.
- Proširenje sigurnosnih E2E testova.

### Implementacijske odluke

Zadržana je postojeća arhitektura Next.js i PostgreSQL.

Aplikacija koristi ograničenog PostgreSQL korisnika.
Vlasnički račun koristi se isključivo za migracije,
inicijalizaciju i održavanje baze.

CSP koristi kriptografski nasumičan nonce.
Unsafe-eval je dozvoljen samo u razvojnom režimu.

Provjera aktivne sesije i izvršavanje osjetljivih
operacija povezani su unutar transakcije.

Periodično automatsko čišćenje isteklih sesija
bit će konfigurirano na produkcijskom serveru.

### Verifikacija

- Prisma validacija i migracije.
- TypeScript provjera.
- ESLint.
- Vitest.
- Playwright.
- PostgreSQL privilege checks.
- Ručno sigurnosno testiranje.
- npm audit.
- Produkcijski build.

### Rezultati

Dopuniti stvarnim rezultatima izvršavanja.