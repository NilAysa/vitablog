# VitaBlog

VitaBlog je web aplikacija za pregled i objavljivanje informativnih članaka o zdravlju i zdravim životnim navikama, razvijena u okviru predmeta **Tehnologije sigurnosti**. Fokus projekta je primjena sigurnosne politike: autentifikacija, autorizacija, privatnost korisničkih podataka, integritet moderatorskih odluka i sigurno upravljanje bazom podataka.

> Članci su informativnog karaktera i nisu zamjena za profesionalni medicinski savjet. Administratorsko odobravanje označava prihvatanje sadržaja prema pravilima platforme, a ne medicinsku verifikaciju.

## Sadržaj

- [Funkcionalnosti i tehnologije](#1-funkcionalnosti-i-tehnologije)
- [Preduslovi i izbor postupka](#2-preduslovi-i-izbor-postupka)
- [Prva instalacija](#3-prva-instalacija)
- [Nadogradnja postojeće lokalne baze](#4-nadogradnja-postojeće-lokalne-baze)
- [Svakodnevno pokretanje](#5-svakodnevno-pokretanje)
- [Inicijalizacija kategorija i administratora](#6-inicijalizacija-kategorija-i-administratora)
- [Opcionalni demo podaci](#7-opcionalni-demo-podaci)
- [Automatizovano i ručno testiranje](#8-automatizovano-i-ručno-testiranje)
- [Sigurnosna arhitektura](#9-sigurnosna-arhitektura)
- [Održavanje i otklanjanje grešaka](#10-održavanje-i-otklanjanje-grešaka)
- [Produkcijsko okruženje i Git](#11-produkcijsko-okruženje-i-git)

## 1. Funkcionalnosti i tehnologije

| Uloga | Funkcionalnosti |
| --- | --- |
| Javnost | Katalog objavljenih članaka, naslov, sažetak, pretraga, kategorije, registracija i prijava. |
| READER | Puni tekst objavljenih članaka, vlastita lista sačuvanih članaka, profil i prelazak u ulogu autora. |
| AUTHOR | Prava čitaoca, kreiranje i uređivanje vlastitih nacrta, slanje na pregled i dozvoljene promjene statusa vlastitih članaka. |
| ADMIN | Čitanje objavljenih članaka, vlastita lista i profil, pregled sadržaja dostupnog za moderaciju, odobravanje, odbijanje, skrivanje i vraćanje članaka te upravljanje kategorijama. |

Početne kategorije: Njega kože, Prehrana, Sport i rekreacija, Prehlada i imunitet, Mentalno zdravlje, San i zdrave navike. Kategorije se čuvaju u bazi, ne kao fiksna lista u interfejsu.

**Tehnologije:** Next.js (App Router), React, TypeScript, PostgreSQL 16, Prisma ORM, Docker Compose, Zod, Argon2id, Vitest i Playwright. Koriste se verzije definisane u `package.json` i `package-lock.json`.

### Struktura projekta

```text
vitablog/
├── prisma/                 # Prisma shema i verzionisane SQL migracije
├── scripts/                # DB privilegije, inicijalizacija i održavanje
├── src/
│   ├── app/                # Stranice i rute
│   ├── actions/            # Serverske akcije koje mijenjaju podatke
│   ├── components/         # UI komponente
│   ├── lib/                # Autentifikacija, autorizacija i validacija
│   ├── services/           # Serverski upiti prema bazi
│   └── proxy.ts            # Dinamički CSP i HTTP zaštita
├── tests/                  # Vitest testovi i tests/e2e/ (Playwright)
├── docs/                   # Projektna i sigurnosna dokumentacija
├── compose.yaml            # Razvojna PostgreSQL baza
├── compose.e2e.yaml        # Odvojena E2E PostgreSQL baza
├── next.config.ts
├── playwright.config.ts
├── .env.example            # Primjer konfiguracije bez stvarnih tajni
└── README.md
```

## 2. Preduslovi i izbor postupka

Potrebni su Git, Node.js 24 (preporučena linija korištena u projektu; provjeriti eventualni `engines` ili `.nvmrc`), npm, Docker Desktop s Docker Compose v2 i internet za prvu instalaciju paketa i Chromiuma. VS Code je opcionalan.

Sve komande u ovom dokumentu namijenjene su **Windows PowerShellu**, iz glavnog direktorija repozitorija (gdje se nalaze `package.json` i `compose.yaml`). Docker Desktop mora biti pokrenut.

```powershell
git --version
node --version
npm --version
docker compose version
docker info
```

| Situacija | Postupak |
| --- | --- |
| Prvi put kloniraš projekat; nemaš prethodnu bazu | Poglavlje 3, zatim 6. |
| Imaš bazu od prije security hardening izmjena | Poglavlje 4. Ne briši Docker volume. |
| Već imaš `.env.owner`, ograničeni `.env` i primijenjene migracije | Poglavlje 5. |
| Želiš automatske testove | Poglavlje 8. |

### Okruženja

| | Razvoj | E2E testiranje |
| --- | --- | --- |
| Next.js | `http://localhost:3000` | `http://127.0.0.1:3100` |
| PostgreSQL na hostu | `127.0.0.1:5433` | `127.0.0.1:5434` |
| Naziv baze | `vitablog` | `vitablog_e2e` |
| Vlasnički račun | `vitablog` | `vitablog_e2e` |
| Aplikacijski račun | `vitablog_app` | `vitablog_app` (u drugom PostgreSQL containeru) |
| Docker Compose | `compose.yaml` | `compose.e2e.yaml`, projekt `vitablog-e2e` |

Baze imaju odvojene volumene i podatke. Ne zamjenjivati njihove URL-ove. Ako su portovi ili testne lozinke promijenjeni u trenutnoj konfiguraciji, potrebno je uskladiti odgovarajući Compose fajl, URL i `tests/e2e/config.ts`, a ne koristiti dvije različite konfiguracije za isto okruženje.

## 3. Prva instalacija

Ovaj postupak vrijedi samo za novo lokalno okruženje. Ako već postoji baza iz ranije verzije, idi na poglavlje 4.

### 3.1. Preuzmi repozitorij

Kloniraj GitHub repozitorij koristeći njegovu stvarnu adresu (dostupnu od članova tima). U primjeru zamijeni tekst `REPO_URL` adresom repozitorija.

```powershell
git clone REPO_URL
cd vitablog
```

Ako je projekat već kloniran, samo otvori njegov glavni direktorij i preuzmi odgovarajuću granu koja sadrži security hardening izmjene. Ne prepisuj necommitovane lokalne izmjene.

### 3.2. Pripremi dva lokalna konfiguracijska fajla

Provjeri `.gitignore`: `.env`, `.env.*` moraju biti ignorisani, uz izuzetak `!.env.example`. Ne stavljaj stvarne lozinke u Git.

Generiši dvije različite nasumične lozinke (jednu za vlasnika, drugu za aplikaciju):

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Sačuvaj ih lokalno; ne šalji ih u chat, screenshot ili repozitorij. Heksadecimalni format ne zahtijeva dodatno URL kodiranje. Ako koristiš lozinku sa specijalnim znakovima, njen dio u PostgreSQL URL-u mora biti pravilno URL kodiran.

Kreiraj **`.env.owner`** u glavnom direktoriju:

```dotenv
POSTGRES_USER=vitablog
POSTGRES_PASSWORD=OWNER_PASSWORD
POSTGRES_DB=vitablog
DATABASE_URL="postgresql://vitablog:OWNER_PASSWORD@localhost:5433/vitablog?schema=public"
APP_ORIGIN="http://localhost:3000"
```

Zamijeni oba pojavljivanja `OWNER_PASSWORD` istom generisanom vlasničkom lozinkom.

Kreiraj **`.env`** (možeš kopirati `.env.example` ako postoji):

```dotenv
DATABASE_URL="postgresql://vitablog_app:APP_PASSWORD@localhost:5433/vitablog?schema=public"
APP_ORIGIN="http://localhost:3000"
```

Zamijeni `APP_PASSWORD` drugom generisanom lozinkom. Istu vrijednost ćeš postaviti PostgreSQL računu `vitablog_app` u koraku 3.6. Ovaj račun još ne postoji, što je u ovoj fazi očekivano.

**Sigurnosni razlog:** `.env.owner` služi Docker inicijalizaciji i kontrolisanim vlasničkim operacijama, a `.env` normalnom radu Next.js aplikacije. Vlasnički URL i `POSTGRES_PASSWORD` ne trebaju biti u aplikacijskom `.env` fajlu. Nijedan tajni URL ne smije imati prefiks `NEXT_PUBLIC_`.

```powershell
git check-ignore .env .env.owner
git ls-files .env .env.owner
```

Prva komanda treba ispisati oba fajla, a druga ništa. Ako su tajne već praćene Gitom, nemoj nastaviti s commitom; potrebno ih je ukloniti iz praćenja i rotirati kompromitovane lozinke.

### 3.3. Instaliraj zavisnosti

```powershell
npm ci
```

`npm ci` koristi verzionisani lockfile i omogućava ponovljivu instalaciju. Ne pokretati `npm audit fix --force` niti nasumično nadograđivati pakete.

### 3.4. Pokreni PostgreSQL

```powershell
docker compose --env-file .env.owner up -d --wait
docker compose --env-file .env.owner ps
```

Očekuje se servis `db`, container `vitablog-db`, status `healthy` i mapiranje `127.0.0.1:5433 -> 5432/tcp`.

Docker inicijalizira novu bazu iz vlasničkih varijabli samo kada je podatkovni direktorij prazan. Podaci se čuvaju u Docker volumeu. Baza je izložena samo na loopback adresi hosta, ne na svim mrežnim interfejsima.

### 3.5. Primijeni Prisma migracije kao vlasnik baze

Za migracije i ostale vlasničke operacije koristi sljedeću PowerShell pomoćnu funkciju. Ovo je funkcija u terminalu, **ne novi projektni fajl**. Definiši je jednom u svakom novom terminalu u kojem izvršavaš vlasničke operacije.

```powershell
function Invoke-VitaBlogOwner {
    param([Parameter(Mandatory = $true)][scriptblock]$Command)

    $previousDatabaseUrl = $env:DATABASE_URL
    try {
        $ownerUrl = node -e "const v = require('dotenv').parse(require('node:fs').readFileSync('.env.owner')).DATABASE_URL; if (!v) process.exit(1); process.stdout.write(v)"
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($ownerUrl)) {
            throw 'Nije moguce ucitati DATABASE_URL iz .env.owner.'
        }
        $env:DATABASE_URL = $ownerUrl
        & $Command
    }
    finally {
        if ($null -eq $previousDatabaseUrl) {
            Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
        } else {
            $env:DATABASE_URL = $previousDatabaseUrl
        }
    }
}
```

Funkcija učitava samo potrebni vlasnički URL, ne ispisuje ga i nakon izvršavanja vraća prethodno stanje okruženja. Ne pokretati Next.js server unutar ove funkcije.

```powershell
Invoke-VitaBlogOwner {
    npx prisma validate
    if ($LASTEXITCODE -ne 0) { throw 'Prisma validate failed.' }
    npx prisma migrate deploy
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
    npx prisma migrate status
    if ($LASTEXITCODE -ne 0) { throw 'Migration status failed.' }
    npx prisma generate
    if ($LASTEXITCODE -ne 0) { throw 'Prisma generate failed.' }
}
```

`migrate deploy` primjenjuje već postojeće migracije, uključujući `moderation_integrity`. Ne kreira novu migraciju i ne resetuje bazu. `generate` zasebno generiše Prisma Client (koji nije u Gitu). Ne koristiti `prisma db push` ili `prisma migrate reset` kao zamjenu, jer projekat sadrži prilagođena SQL ograničenja.

### 3.6. Dodijeli minimalne privilegije i postavi lozinku aplikacijskog računa

Migracije moraju biti primijenjene **prije** dodjele privilegija, jer SQL skripta dodjeljuje prava nad postojećim tabelama.

```powershell
Get-Content -Raw 'scripts/db-privileges.sql' |
    docker compose --env-file .env.owner exec -T db psql -v ON_ERROR_STOP=1 -U vitablog -d vitablog
if ($LASTEXITCODE -ne 0) { throw 'Database privileges setup failed.' }
```

Skripta kreira (ili ponovo konfigurira) ograničenu ulogu `vitablog_app`, dodjeljuje potrebna prava i završava s `COMMIT`. Ne briše sadržaj baze. Lozinka se ne čuva u SQL fajlu.

```powershell
docker compose --env-file .env.owner exec db psql -U vitablog -d vitablog
```

U otvorenom `psql` terminalu:

```sql
\password vitablog_app
```

Dva puta unesi **istu aplikacijsku lozinku** koju si upisala umjesto `APP_PASSWORD` u `.env`. Zatim izađi:

```sql
\q
```

Ovaj korak nije potreban pri svakom pokretanju; potreban je kada račun prvi put nastaje, ako lozinka još nije postavljena ili ako je rotiraš.

### 3.7. Provjeri stvarnu aplikacijsku konekciju

U normalnom terminalu izvan vlasničke funkcije provjeri da nema zaostalog `DATABASE_URL` iz ranijih ručnih komandi. Ako je terminal namijenjen isključivo ovom lokalnom projektu, ukloni eventualne privremene override vrijednosti:

```powershell
Remove-Item Env:DATABASE_URL, Env:APP_ORIGIN -ErrorAction SilentlyContinue
```

Također provjeri da `.env.local` ili `.env.development.local`, ako postoje, ne sadrže stari vlasnički URL. Next.js može učitati takve vrijednosti prije `.env`.

```powershell
node -r dotenv/config -e "const {Pool}=require('pg'); const p=new Pool({connectionString:process.env.DATABASE_URL}); p.query('SELECT current_user AS username, current_database() AS db').then(r=>console.table(r.rows)).catch(()=>{console.error('Database connection failed.');process.exitCode=1}).finally(()=>p.end())"
```

Očekuje se `username = vitablog_app` i `db = vitablog`. Komanda ne ispisuje lozinku ni URL. Ako se pojavi `vitablog`, nemoj pokretati aplikaciju dok ne ispraviš konfiguraciju.

### 3.8. Inicijaliziraj sadržaj i pokreni aplikaciju

Izvrši poglavlje 6 (kategorije i, ako ne postoji, administrator). Nova baza nema članke; sadržaj nastaje kroz autorski i moderatorski proces. Demo seed iz poglavlja 7 je opcionalan.

```powershell
npm run dev
```

Otvori <http://localhost:3000>. Koristi upravo tu adresu, jer mora odgovarati `APP_ORIGIN`. Ako Next.js zbog zauzetog porta odabere drugi port, zaustavi ga i oslobodi port 3000 ili dosljedno promijeni `APP_ORIGIN`.

## 4. Nadogradnja postojeće lokalne baze

Ovo je postupak za članove tima koji su koristili VitaBlog prije odvajanja vlasničkog i aplikacijskog PostgreSQL računa. **Ne brisati volume i ne pokretati seed reset radi nadogradnje.** Migracije i privilegije dovoljne su za primjenu sigurnosnih izmjena nad postojećim podacima, pod uslovom da podaci zadovoljavaju nova ograničenja.

### 4.1. Zaustavi aplikaciju i preuzmi izmjene

Zaustavi razvojni server (`Ctrl+C`). Provjeri lokalne izmjene i preuzmi granu koja sadrži security hardening:

```powershell
git status
git pull --ff-only
npm ci
```

`git pull` koristi trenutno konfiguriranu granu; prvo provjeri da je to odgovarajuća grana (`git branch --show-current`). Ako postoje lokalne necommitovane izmjene, prvo ih sačuvaj ili commituj. Ne koristiti prisilni reset.

### 4.2. Sačuvaj postojeće vlasničke podatke

Ako `.env.owner` još ne postoji, a stari `.env` sadrži stvarne originalne vrijednosti `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` i vlasnički `DATABASE_URL`, izvrši:

```powershell
if (-not (Test-Path '.env.owner')) {
    Copy-Item '.env' '.env.owner'
}
```

Ako `.env.owner` već postoji, **ne prepisuj ga**. Ako je `.env` već prebačen na `vitablog_app`, ne kopiraj ga kao vlasnički fajl; koristi originalne vlasničke podatke iz svoje lokalne konfiguracije.

Provjeri da `.env.owner` odgovara postojećem containeru i bazi. Nemoj mijenjati staru PostgreSQL vlasničku lozinku samo promjenom `POSTGRES_PASSWORD` u fajlu: PostgreSQL Docker image tu varijablu koristi pri prvoj inicijalizaciji praznog volumea, ne pri svakom pokretanju.

Kreiraj novu aplikacijsku lozinku samo ako je račun tek potrebno postaviti (korak 3.2). U normalnom `.env` ostavi aplikacijski `DATABASE_URL`, `APP_ORIGIN` i eventualne druge potrebne aplikacijske varijable. Ukloni vlasničke pristupne podatke iz normalnog `.env`.

### 4.3. Pokreni postojeću bazu i napravi backup

```powershell
docker compose --env-file .env.owner up -d --wait
docker compose --env-file .env.owner ps
```

Koristi isti Compose projekt i isti volume kao ranije. Ako se pojavi neočekivano prazna baza, zaustavi postupak i provjeri Compose projekt i volumene; nemoj inicijalizirati ili resetovati novu bazu umjesto stare.

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = Join-Path $HOME "vitablog-before-hardening-$stamp.dump"
docker compose --env-file .env.owner exec -T db pg_dump -U vitablog -d vitablog -Fc -f /tmp/vitablog-backup.dump
if ($LASTEXITCODE -ne 0) { throw 'Database backup failed.' }
docker cp 'vitablog-db:/tmp/vitablog-backup.dump' "$backupPath"
if ($LASTEXITCODE -ne 0) { throw 'Backup copy failed.' }
Get-Item $backupPath
docker compose --env-file .env.owner exec -T db rm /tmp/vitablog-backup.dump
```

Backup sadrži korisničke podatke i hashirane lozinke; čuvaj ga izvan repozitorija uz ograničen lokalni pristup. Ovo nije automatski test oporavka iz backupa.

### 4.4. Primijeni nove sigurnosne izmjene

1. Definiši `Invoke-VitaBlogOwner` i izvrši migracijski blok iz koraka 3.5. Ako migracija ne uspije, zaustavi se; ne prihvataj reset baze. Nova `CHECK` ograničenja mogu odbiti nekonzistentne stare podatke.
2. Izvrši `scripts/db-privileges.sql` iz koraka 3.6. Ponovna primjena konfigurira prava i za već postojeću ulogu.
3. Ako `vitablog_app` nije ranije imao postavljenu lozinku ili je rotiraš, izvrši `\password vitablog_app` iz koraka 3.6. Ako je već postavljena i važeća, ne moraš je mijenjati.
4. Provjeri `.env`, `.env.owner` i stvarnu aplikacijsku konekciju prema koraku 3.7.
5. Pokreni provjere `npx tsc --noEmit`, `npm run lint`, `npm run test`, a zatim `npm run dev`.

Postojeći korisnici, lozinke, članci, kategorije, sačuvani članci i historija ostaju u bazi. Inicijalizaciju administratora ne ponavljati ako administrator već postoji. Početne kategorije mogu se inicijalizirati ako nedostaju, ali seed reset nije dio nadogradnje.

## 5. Svakodnevno pokretanje

Nakon uspješne prve instalacije ili nadogradnje, dovoljno je pokrenuti Docker Desktop i izvršiti:

```powershell
docker compose --env-file .env.owner up -d --wait
docker compose --env-file .env.owner ps
npm run dev
```

Aplikacija: <http://localhost:3000>.

Kada se nakon `git pull` promijene `package.json` ili `package-lock.json`, izvrši `npm ci`. Ako postoje nove migracije, izvrši vlasnički migracijski blok (3.5), ponovo primijeni SQL privilegije (3.6) i provjeri konekciju. Nakon promjene Prisma sheme ili generisanog klijenta izvrši `npx prisma generate`.

Za završetak rada zaustavi Next.js (`Ctrl+C`), zatim po potrebi:

```powershell
docker compose --env-file .env.owner stop
```

`docker compose --env-file .env.owner down` također zadržava imenovani volume ako se ne koristi `-v`. **Ne koristiti `down -v`, `docker volume rm`, `prisma migrate reset` ili slične destruktivne komande za redovno pokretanje/zaustavljanje.**

## 6. Inicijalizacija kategorija i administratora

Ove operacije nisu potrebne pri svakom pokretanju. Izvršavaju se nakon migracija, u lokalnom terminalu, izvan aktivne Next.js instance.

### 6.1. Početne kategorije

```powershell
Invoke-VitaBlogOwner {
    $env:ALLOW_CATEGORY_SEED = 'true'
    try {
        npm run seed:categories
        if ($LASTEXITCODE -ne 0) { throw 'Category seed failed.' }
    }
    finally {
        Remove-Item Env:ALLOW_CATEGORY_SEED -ErrorAction SilentlyContinue
    }
}
```

Skripta inicijalizira šest kategorija. Koristi `upsert` prema nazivu i ne prepisuje postojeće opise ili stanje aktivnosti. Ako postoje stare ili dodatne kategorije, neće ih automatski brisati.

### 6.2. Kreiranje administratora

Administratorski račun ne može se dobiti registracijom ili promjenom korisničke uloge kroz web aplikaciju. Kreira se zasebnom CLI skriptom. Za lokalni demo koristi se `admin@vitablog.test`; odaberi vlastitu jaku lozinku od najmanje 15 znakova.

```powershell
Invoke-VitaBlogOwner {
    $env:ADMIN_NAME = 'VitaBlog Admin'
    $env:ADMIN_EMAIL = 'admin@vitablog.test'
    $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Unesite administratorsku lozinku' -AsSecureString)).Password
    try {
        npm run admin:create
        if ($LASTEXITCODE -ne 0) { throw 'Administrator creation failed.' }
    }
    finally {
        Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
    }
}
```

Skripta odbija već korištenu e-mail adresu i hashira lozinku. Ne resetuje postojeći administratorski račun. Lozinka privremeno postoji kao procesna varijabla kako bi je skripta mogla pročitati; nakon izvršavanja se uklanja.

## 7. Opcionalni demo podaci

`seed-reset.ts` je namijenjen lokalnom ručnom testiranju. Nije potreban za normalan rad i ne koristi se u produkciji. Skripta priprema 30 članaka u svim statusima, šest kategorija, moderatorske odluke i sačuvane članke.

**Upozorenje:** `seed:reset` briše postojeće članke, kategorije, historiju odluka, sačuvane članke, sesije i rate-limit zapise u razvojnoj bazi. Zadržava korisničke račune i lozinke. Svi korisnici će se morati ponovo prijaviti. Prije izvršavanja zaustavi Next.js i napravi backup (4.3).

Skripta očekuje sljedeće postojeće testne račune i uloge:

| E-mail | Uloga |
| --- | --- |
| `reader@vitablog.test` | READER |
| `reader2@vitablog.test` | READER |
| `author@vitablog.test` | AUTHOR |
| `author2@vitablog.test` | AUTHOR |
| `admin@vitablog.test` | ADMIN |

Ako ih nema, prva četiri registruj kroz lokalnu aplikaciju s odgovarajućim ulogama, a administratora kreiraj prema 6.2. Odaberi lokalne testne lozinke; nisu unaprijed definisane u README-u. Ako je neki testni čitalac postao autor, skripta može odbiti reset zbog očekivane uloge. Provjeri stanje prije reseta.

```powershell
Invoke-VitaBlogOwner {
    $env:ALLOW_LOCAL_RESET = 'true'
    try {
        npm run seed:reset -- --confirm-local-reset
        if ($LASTEXITCODE -ne 0) { throw 'Local seed reset failed.' }
    }
    finally {
        Remove-Item Env:ALLOW_LOCAL_RESET -ErrorAction SilentlyContinue
    }
}
```

Skripta provjerava lokalni URL, naziv i korisnika baze, origin, potrebne račune i eksplicitnu potvrdu reseta. Zaštitne provjere nisu zamjena za provjeru da port 5433 pripada lokalnom Docker containeru, a ne udaljenom tunelu. Seed se izvršava kao vlasnik jer aplikacijski račun namjerno ne smije brisati moderacijsku historiju i kategorije.

Provjera osnovnih podataka:

```powershell
@'
SELECT "status", COUNT(*) FROM "Article" GROUP BY "status" ORDER BY "status";
SELECT COUNT(*) AS categories FROM "Category";
SELECT COUNT(*) AS moderation_decisions FROM "ModerationDecision";
SELECT COUNT(*) AS saved_articles FROM "SavedArticle";
'@ | docker compose --env-file .env.owner exec -T db psql -v ON_ERROR_STOP=1 -U vitablog -d vitablog
```

Za dostavljeni demo seed očekuje se 18 PUBLISHED, 4 DRAFT, 2 PENDING, 2 REJECTED, 2 HIDDEN i 2 WITHDRAWN članka; šest kategorija, 29 odluka i 14 sačuvanih zapisa. Brojevi se mijenjaju normalnim korištenjem aplikacije.

## 8. Automatizovano i ručno testiranje

Testovi potvrđuju ponašanje aplikacije u konkretnom testnom okruženju; prolazak testova nije garancija da ranjivosti ne postoje.

### 8.1. Statičke provjere i Vitest

Iz glavnog direktorija, nakon instalacije zavisnosti i generisanja Prisma Clienta:

```powershell
npx prisma validate
npx tsc --noEmit
npm run lint
npm run test
```

Za razvoj testova:

```powershell
npm run test:watch
```

Vitest provjerava validacijske sheme, dozvoljene tranzicije, vlasništvo i pravila autorizacije, te postojeće funkcije autentifikacije. Ovi testovi nisu zamjena za browser i integracijske provjere.

### 8.2. Priprema izolovanog E2E okruženja (prvi put ili nakon novih migracija)

Zaustavi normalni Next.js razvojni server da se dvije instance ne bi sukobile oko `.next` direktorija. Glavna PostgreSQL baza može ostati pokrenuta.

```powershell
npx playwright install chromium
docker compose -p vitablog-e2e -f compose.e2e.yaml up -d --wait
docker compose -p vitablog-e2e -f compose.e2e.yaml ps
```

Očekivani port je `5434`. E2E koristi zasebnu bazu i lokalne testne pristupne podatke iz `compose.e2e.yaml` i `tests/e2e/config.ts`. Ako su konfiguracije promijenjene, upotrijebi stvarne vrijednosti iz tih fajlova.

Primijeni migracije s E2E vlasničkim računom (ne sa glavnim `.env.owner`):

```powershell
$previousDatabaseUrl = $env:DATABASE_URL
try {
    $env:DATABASE_URL = 'postgresql://vitablog_e2e:local_e2e_only_password@127.0.0.1:5434/vitablog_e2e?schema=public'
    npx prisma migrate deploy
    if ($LASTEXITCODE -ne 0) { throw 'E2E migration failed.' }
    npx prisma migrate status
    if ($LASTEXITCODE -ne 0) { throw 'E2E migration status failed.' }
}
finally {
    if ($null -eq $previousDatabaseUrl) {
        Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    } else {
        $env:DATABASE_URL = $previousDatabaseUrl
    }
}
```

Dodijeli iste minimalne privilegije u **E2E** bazi:

```powershell
Get-Content -Raw 'scripts/db-privileges.sql' |
    docker compose -p vitablog-e2e -f compose.e2e.yaml exec -T db psql -v ON_ERROR_STOP=1 -U vitablog_e2e -d vitablog_e2e
if ($LASTEXITCODE -ne 0) { throw 'E2E privileges setup failed.' }
```

Pri prvoj pripremi postavi lokalnu E2E aplikacijsku lozinku (ili je uskladi s `E2E_APP_DATABASE_URL`):

```powershell
docker compose -p vitablog-e2e -f compose.e2e.yaml exec db psql -U vitablog_e2e -d vitablog_e2e
```

```sql
\password vitablog_app
```

Za prethodno definisanu E2E konfiguraciju unesi `local_e2e_app_only_password` dva puta; zatim `\q`. Ovo je namjerno javna, isključivo lokalna testna lozinka. Ne koristiti je za glavnu bazu ili produkciju.

U `tests/e2e/config.ts` trebaju biti dva različita URL-a:

- `E2E_DATABASE_URL`: vlasnički URL testne baze (koriste ga seed i provjere rezultata).
- `E2E_APP_DATABASE_URL`: ograničeni aplikacijski URL testne baze.

U `playwright.config.ts` `webServer.env.DATABASE_URL` mora koristiti `E2E_APP_DATABASE_URL`, a `APP_ORIGIN` vrijednost `E2E_BASE_URL` (`http://127.0.0.1:3100`). Seed skripta zadržava vlasnički URL. Ne koristiti razvojne pristupne podatke ni port 5433 za E2E testove.

### 8.3. Pokretanje Playwright testova

Nakon prve pripreme, za svako naredno pokretanje dovoljno je:

```powershell
docker compose -p vitablog-e2e -f compose.e2e.yaml up -d --wait
npm run test:e2e
```

Prema planiranoj npm skripti, `test:e2e` prvo izvršava `seed-e2e.ts`, zatim Playwright. Seed **briše i ponovo kreira testne podatke, uključujući korisnike, isključivo u izolovanoj E2E bazi**. Playwright automatski pokreće Next.js na portu 3100 s ograničenim DB računom, izvršava testove u Chromiumu i zaustavlja testni server. Zadrži jedan worker zbog dijeljenog testnog stanja. Ako je tim promijenio npm skriptu, provjeri `npm pkg get scripts` prije izvršavanja.

Dodatne komande:

```powershell
npm run seed:e2e                     # Samo priprema E2E baze
npm run test:e2e -- --headed         # Vidljiv browser
npm run test:e2e -- --grep 'category persists'
npm run test:e2e:report              # HTML izvjestaj
```

Testovi obuhvataju javni i privatni sadržaj, registraciju, privatnost nacrta i kolekcija, autorske i administratorske operacije, kategoriju pri ponovnom slanju, moderatorsku historiju, CSP i HTTP headere, DB privilegije i integritet odluka, te opoziv i istek sesija (nakon dodavanja hardening testova). Stvarni broj testova i rezultati vide se u terminalu i HTML izvještaju.

Traceovi, screenshotovi i izvještaji mogu sadržavati sesijske i korisničke podatke; ne commitovati `test-results/`, `playwright-report/` ili `playwright/.auth/` i ne dijeliti ih bez provjere.

Za završetak testiranja:

```powershell
docker compose -p vitablog-e2e -f compose.e2e.yaml down
```

Ovo zaustavlja samo E2E okruženje i zadržava njegov volume. Za povratak na razvoj koristi poglavlje 5.

### 8.4. Ručno sigurnosno testiranje

Koristi timski dokument **VitaBlog – Plan ručnog testiranja** (ako nije u repozitoriju, preuzmi ga od člana tima). Demo seed iz poglavlja 7 omogućava ponovljive scenarije. Koristi različite browser profile za različite sesije.

Posebno provjeriti:

- Registracija s različitim lozinkama i duplikatom e-maila ne kreira račun; ADMIN uloga nije dostupna kroz registraciju.
- Javnost ne dobija puni tekst ni kroz HTML/RSC odgovore; direktna ruta nije zaobilaženje autorizacije.
- Autor ne može čitati ili mijenjati tuđe nacrte, a administrator ne može pregledati trenutni DRAFT sadržaj, čak ni ranije poslani nacrt.
- Historija odluka je dostupna administratoru u detaljima konkretnog dostupnog članka; autor dobija samo relevantno obrazloženje ili informaciju o trenutnom stanju.
- Svih 11 dozvoljenih tranzicija statusa; nedozvoljene i zastarjele operacije ne mijenjaju bazu.
- Privatne kolekcije ostaju odvojene; neobjavljeni sačuvani članak se prikazuje kao nedostupan, bez otkrivanja privatnog sadržaja.
- CSRF (neispravan Origin), IDOR, sigurno prikazivanje korisničkog teksta i SQL pretraga s neočekivanim znakovima.
- Promjena lozinke opoziva prethodne sesije; odjava i istek onemogućavaju ponovnu upotrebu starog tokena.
- Konkurentne autorske i moderatorske operacije ne mogu prepisati noviju verziju.

Sigurnosne testove izvršavati samo nad vlastitim lokalnim testnim okruženjem. Evidentirati stvarne rezultate, korake reprodukcije i uočene greške.

### 8.5. Provjera novih PostgreSQL privilegija bez izmjene podataka

```powershell
docker compose --env-file .env.owner exec db psql -U vitablog -d vitablog
```

Unutar `psql`:

```sql
SET ROLE vitablog_app;
SELECT current_user;
SELECT COUNT(*) FROM "Article";
SELECT COUNT(*) FROM "ModerationDecision";

-- Ocekivano: permission denied za svaku od narednih operacija.
DELETE FROM "ModerationDecision" WHERE FALSE;
UPDATE "ModerationDecision" SET "reason" = 'Test' WHERE FALSE;
DELETE FROM "User" WHERE FALSE;
DELETE FROM "Category" WHERE FALSE;
UPDATE "Article" SET "authorId" = "authorId" WHERE FALSE;
UPDATE "User" SET "email" = "email" WHERE FALSE;

RESET ROLE;
\q
```

`WHERE FALSE` osigurava da se podaci neće izmijeniti čak ni ako privilegije nisu pravilno postavljene. Test s `SET ROLE` provjerava prava uloge; stvarna TCP konekcija zasebno se provjerava u 3.7 i kroz Playwright.

### 8.6. HTTP headeri i CSP

Dok razvojni server radi, u drugom terminalu:

```powershell
$first = Invoke-WebRequest -Uri 'http://localhost:3000'
$second = Invoke-WebRequest -Uri 'http://localhost:3000'
$first.Headers['Content-Security-Policy']
$second.Headers['Content-Security-Policy']
$first.Headers['Cache-Control']
$first.Headers['X-Frame-Options']
$first.Headers['X-Content-Type-Options']
```

Nonce vrijednosti u CSP-u moraju biti različite; očekuju se `no-store`, `DENY` i `nosniff`. Provjeri da forme i navigacija normalno rade i da browser Console ne prikazuje blokiranje legitimnih skripti. Produkcijski CSP bez `unsafe-eval` provjerava se nakon HTTPS postavljanja.

## 9. Sigurnosna arhitektura

```mermaid
flowchart TD
    B[Browser] -->|HTTP lokalno / HTTPS produkcija| A[Next.js - VitaBlog]
    A --> S[Autentifikacija i autorizacija]
    S -->|Prisma - vitablog_app| D[(PostgreSQL)]
    O[Kontrolisane CLI operacije - vlasnik baze] -->|Migracije, inicijalizacija, backup| D
    T[Playwright] --> E[Odvojena Next.js instanca]
    E -->|Ograniceni E2E racun| TD[(Izolovana E2E baza)]
```

### 9.1. Princip minimalnih privilegija

Vlasnički PostgreSQL račun koristi se za migracije, inicijalizaciju, administrativno održavanje i namjerni lokalni reset. Normalna Next.js aplikacija koristi `vitablog_app`, koji nije superuser niti vlasnik aplikacijskih tabela.

| Tabela | Aplikacijska prava |
| --- | --- |
| `User` | SELECT, INSERT, UPDATE samo dozvoljenih kolona; nema DELETE. |
| `Article` | SELECT, INSERT, DELETE (aplikacija provjerava da je početni vlastiti nacrt), UPDATE odabranih kolona; vlasnik članka nije izmjenjiv. |
| `Category` | SELECT, INSERT, UPDATE odabranih kolona; nema DELETE. |
| `SavedArticle` | SELECT, INSERT, DELETE. |
| `Session` | SELECT, INSERT, DELETE; nema produžavanja postojeće sesije kroz UPDATE. |
| `AuthRateLimit` | SELECT, INSERT, UPDATE, DELETE. |
| `ModerationDecision` | SELECT i INSERT; nema UPDATE ili DELETE. |
| `_prisma_migrations` | Nema aplikacijskih prava. |

Ograničeni račun ne može kreirati tabele, izvršavati TRUNCATE nad aplikacijskim tabelama ili mijenjati shemu. `CHECK` ograničenja osiguravaju dozvoljene kombinacije moderatorskih statusa, obavezno obrazloženje kod odbijanja i skrivanja, konzistentnost `everSubmitted` i nenegativnu verziju članka.

Ovo je dodatni sloj, ne zamjena za autorizaciju: svi web korisnici koriste zajednički DB račun, a Next.js odlučuje o pristupu konkretnom zapisu. Privilegije ne predstavljaju potpunu izolaciju redova niti zaštitu od kompromitovanog vlasnika baze. Lokalni OS korisnik ima pristup oba env fajla; na AWS-u potrebno je i OS-level odvajanje tajni.

### 9.2. Autentifikacija i sesije

- Lozinke se čuvaju kao Argon2id hash, nikada kao čisti tekst.
- Sesijski token je kriptografski nasumičan; u bazi se čuva SHA-256 hash tokena.
- Sesije imaju rok trajanja od 24 sata i provjeravaju se na serveru, uključujući `authVersion`.
- Cookie koristi `HttpOnly`, `SameSite=Lax`, `Path=/`; pod HTTPS-om koristi `Secure` i naziv `__Host-vitablog_session`. Lokalni HTTP koristi `vitablog_session`.
- Promjena lozinke povećava `authVersion` i poništava stare sesije. Odjava uklanja odgovarajući sesijski zapis.
- `withActiveSession` ponovo provjerava sesiju, ulogu i verziju autentifikacije u transakciji za autentifikovane izmjene. Zaključavanje reda korisnika koordinira izmjene i opoziv sesije; već izvršene operacije se ne poništavaju retroaktivno.
- Atomski PostgreSQL brojači ograničavaju pokušaje prijave, registracije i promjene lozinke. Globalni i individualni limiti mogu privremeno utjecati i na legitimne korisnike.

Registracija s duplikatom e-maila prikazuje eksplicitnu poruku, što je svjesni kompromis korisničkog iskustva i zaštite od otkrivanja postojećih računa (account enumeration). Neuspješna prijava koristi generičku poruku, a rate limiting ostaje aktivan.

### 9.3. Autorizacija i integritet sadržaja

Autorizacija se provodi na serveru prema korisničkoj ulozi, vlasništvu i statusu članka. Sakrivanje dugmeta ili poznavanje UUID-a ne daje ovlaštenje. Samo objavljeni članci su u javnom katalogu, a njihov puni tekst dostupan je prijavljenim korisnicima. Trenutni nacrti ostaju privatni autoru (strožije projektno pravilo od zabrane početnih nacrta).

Promjene statusa koriste očekivani status i `version` radi sprečavanja zastarjelih odluka. Moderatorska promjena i njen evidencijski zapis izvršavaju se u istoj transakciji. Ranije odluke ostaju sačuvane i ne mogu se mijenjati ili brisati aplikacijskim računom.

Zod validacija, parametrizirani Prisma/SQL upiti i React prikaz teksta bez interpretacije proizvoljnog HTML-a smanjuju rizik neispravnih podataka, SQL injectiona i XSS-a.

### 9.4. HTTP sigurnost

`src/proxy.ts` generiše novi nonce za dinamički Content Security Policy (CSP). Pravila ograničavaju izvršavanje skripti, iframeove, vanjske resurse i destinacije formi. `unsafe-eval` je dozvoljen samo u developmentu zbog razvojnih alata, dok inline CSS ostaje dozvoljen radi kompatibilnosti interfejsa. CSP je dodatna zaštita, ne garancija odsustva XSS-a.

`next.config.ts` postavlja dodatne headere: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` i `X-DNS-Prefetch-Control`. Personalizovani odgovori koriste `Cache-Control: private, no-store`. Serverske akcije provjeravaju da `Origin` odgovara konfigurisanom `APP_ORIGIN` kao dodatnu CSRF zaštitu. HTTPS i HSTS pripadaju produkcijskoj konfiguraciji.

## 10. Održavanje i otklanjanje grešaka

### 10.1. Čišćenje autentifikacijskih podataka

U normalnom aplikacijskom okruženju (ograničeni `.env`, ne `.env.owner`):

```powershell
npm run cleanup:auth
```

Skripta uklanja istekle sesije, sesije sa zastarjelim `authVersion` i istekle rate-limit zapise. Ne briše korisnike, članke ili važeće sesije. Ispisuje samo broj uklonjenih zapisa. Periodično automatsko izvršavanje planirano je na produkcijskom serveru.

### 10.2. Provjera zavisnosti i builda

```powershell
npm audit
npm audit --omit=dev
npm outdated
npm run build
```

Zaustavi razvojni i E2E Next.js server prije builda. Audit upozorenja analizirati prema stvarno instaliranim verzijama i kompatibilnim zakrpama. `npm outdated` je informativan; ne zahtijeva ažuriranje svih paketa. Produkcijski runtime zahtijeva HTTPS `APP_ORIGIN`, tako da `npm run dev` ostaje standard za lokalni HTTP. Ako build zbog produkcijske HTTPS provjere zahtijeva dodatnu konfiguraciju, ne uklanjati sigurnosni zahtjev; uskladiti stvarni produkcijski origin u AWS fazi.

### 10.3. Česte greške

| Problem | Postupak |
| --- | --- |
| Docker Engine nije pokrenut | Otvori Docker Desktop, provjeri `docker info`. |
| Nedostaju `POSTGRES_*` varijable | Koristi `docker compose --env-file .env.owner ...` za glavnu bazu. |
| Port 5433 ili 5434 zauzet | Provjeri `docker ps` i lokalne servise; nemoj brisati volume. |
| `password authentication failed` | Provjeri korisnika, lozinku i port u odgovarajućem URL-u; promjena Docker env fajla ne mijenja lozinku postojeće baze. |
| `permission denied` / `42501` | Provjeri je li riječ o namjerno zabranjenoj operaciji; za migracije/seed koristi vlasnika, a za legitimnu aplikacijsku operaciju provjeri `db-privileges.sql`. Ne dodjeljuj superuser ili `GRANT ALL` kao prečicu. |
| Nedostaje tabela / Prisma Client | Primijeni migracije kao vlasnik odgovarajuće baze i pokreni `npx prisma generate`. |
| `violates check constraint` | Istraži nekonzistentne podatke; ne uklanjaj ograničenje radi prolaska testa. |
| `Invalid request origin` | Koristi identičan protokol, host i port kao `APP_ORIGIN`. `localhost` i `127.0.0.1` nisu isti origin. |
| CSP blokira legitimnu skriptu | Provjeri Console, CSP header i nonce; ne dodaj `unsafe-inline` za skripte kao prečicu. |
| E2E ne prolazi | Provjeri da je port 3100 slobodan, E2E baza na 5434 migrirana, aplikacijski račun konfigurisan i Chromium instaliran. Pregledaj HTML izvještaj. |
| Prisma nudi reset baze | Zaustavi postupak, provjeri migracije i postojeće podatke. Ne prihvataj reset za običnu nadogradnju. |
| Prazan katalog poslije prve instalacije | Očekivano ako nema objavljenih članaka. Kreiraj, pošalji i odobri članak ili opcionalno pripremi demo podatke. |

## 11. Produkcijsko okruženje i Git

Produkcijsko postavljanje planirano je na AWS EC2 (Ubuntu), uz Nginx reverse proxy, HTTPS/TLS, HSTS nakon validne HTTPS konfiguracije, mrežna ograničenja, fakultetski VPN prema uputama predmeta, privatnu PostgreSQL bazu, periodične backupe i automatsko čišćenje autentifikacijskih zapisa. Ovaj README opisuje lokalni razvoj i testiranje, ne gotov AWS deployment.

U produkciji ne koristiti lokalne demo račune, seed reset, javno definisane testne lozinke ili razvojni HTTP origin. Aplikacijski proces mora imati pristup samo ograničenim DB pristupnim podacima; vlasničke tajne odvojiti na nivou operativnog sistema. Ne izlagati PostgreSQL javnom internetu.

U Git commit ulaze izvorni kod, SQL migracije, `scripts/db-privileges.sql`, testovi, Compose konfiguracije, `package.json`, `package-lock.json`, `.env.example` s placeholderima i dokumentacija. Ne ulaze `.env`, `.env.owner`, `node_modules`, generisani Prisma Client, `.next`, backup baze, privatni ključevi ili testni izvještaji.

```powershell
git status
git diff --stat
git check-ignore .env .env.owner
git ls-files .env .env.owner
```

Prije pusha izvršiti odgovarajuće provjere iz poglavlja 8 i evidentirati stvarne rezultate u `docs/ai-development-log.md`. Ne navoditi test kao uspješan ako nije izvršen.

### Dodatna dokumentacija

- [Docker Compose – konfiguracija env varijabli](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/)
- [PostgreSQL Docker image](https://hub.docker.com/_/postgres)
- [Prisma – migrate deploy](https://www.prisma.io/docs/cli/migrate/deploy)
- [Next.js – environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [Next.js – Content Security Policy](https://nextjs.org/docs/app/guides/content-security-policy)
- [Playwright – testiranje](https://playwright.dev/docs/intro)
