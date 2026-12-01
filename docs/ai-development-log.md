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