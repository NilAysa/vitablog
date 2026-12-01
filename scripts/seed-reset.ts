
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import {
  PrismaClient,
  type ArticleStatus,
  type ModerationType,
  type Role,
} from "../src/generated/prisma/client";

/* ========================================
   1. EXPECTED TEST ACCOUNTS
   ======================================== */

const accounts = {
  author1: {
    email: "author@vitablog.test",
    role: "AUTHOR",
  },
  author2: {
    email: "author2@vitablog.test",
    role: "AUTHOR",
  },
  reader1: {
    email: "reader@vitablog.test",
    role: "READER",
  },
  reader2: {
    email: "reader2@vitablog.test",
    role: "READER",
  },
  admin: {
    email: "admin@vitablog.test",
    role: "ADMIN",
  },
} as const satisfies Record<
  string,
  { email: string; role: Role }
>;

type AccountKey = keyof typeof accounts;


/* ========================================
   2. INITIAL CATEGORIES
   ======================================== */

const categories = [
  {
    name: "Njega kože",
    description:
      "Rutine njege, tipovi kože i svakodnevni savjeti.",
  },
  {
    name: "Prehrana",
    description:
      "Prehrambene navike, namirnice i uravnoteženi obroci.",
  },
  {
    name: "Sport i rekreacija",
    description:
      "Fizička aktivnost, oporavak i aktivne navike.",
  },
  {
    name: "Prehlada i imunitet",
    description:
      "Sezonsko zdravlje, prevencija i opće informacije.",
  },
  {
    name: "Mentalno zdravlje",
    description:
      "Stres, odmor i emocionalno blagostanje.",
  },
  {
    name: "San i zdrave navike",
    description:
      "Spavanje, dnevna rutina i kvalitet života.",
  },
];


/* ========================================
   3. ARTICLE FIXTURES
   ======================================== */

type ArticleFixture = {
  category: number;
  title: string;
  summary: string;
  body: string;
  status: ArticleStatus;
};

const articles: ArticleFixture[] = [
  // 001 – PUBLISHED
  {
    category: 0,
    title: "Jednostavna jutarnja rutina njege kože",
    summary:
      "Kako organizovati jednostavnu i dosljednu jutarnju njegu.",
    body:
      "Rutina njege kože ne mora sadržavati veliki broj proizvoda. " +
      "Važno je odabrati proizvode koji odgovaraju individualnim potrebama kože.\n\n" +
      "Jutarnju rutinu možete organizovati tako da bude praktična i održiva. " +
      "Ako primijetite iritaciju ili dugotrajne promjene kože, obratite se dermatologu.",
    status: "PUBLISHED",
  },

  // 002 – PUBLISHED
  {
    category: 0,
    title: "Kako prepoznati potrebe svoje kože",
    summary:
      "Osnovne informacije o različitim tipovima kože.",
    body:
      "Potrebe kože razlikuju se među ljudima i mogu se mijenjati tokom vremena.\n\n" +
      "Posmatrajte reakciju kože na proizvode i vremenske uslove. " +
      "Nije potrebno uvoditi više novih proizvoda istovremeno.",
    status: "PUBLISHED",
  },

  // 003 – PUBLISHED
  {
    category: 0,
    title: "Njega kože tokom hladnih dana",
    summary:
      "Praktične ideje za prilagođavanje rutine zimskim uslovima.",
    body:
      "Hladno vrijeme i grijanje zatvorenih prostora mogu utjecati na osjećaj suhoće kože.\n\n" +
      "Rutinu prilagodite svojim potrebama i izbjegavajte proizvode koji izazivaju nelagodu.",
    status: "PUBLISHED",
  },

  // 004 – PUBLISHED
  {
    category: 1,
    title: "Planiranje uravnoteženih sedmičnih obroka",
    summary:
      "Jednostavnija organizacija kupovine i svakodnevnih obroka.",
    body:
      "Planiranje obroka može pomoći u organizaciji vremena i namirnica.\n\n" +
      "Napravite spisak obroka koji odgovaraju vašem rasporedu. " +
      "Ostavite prostor za fleksibilnost i individualne prehrambene potrebe.",
    status: "PUBLISHED",
  },

  // 005 – PUBLISHED
  {
    category: 1,
    title: "Raznovrsne namirnice u svakodnevnoj prehrani",
    summary:
      "Ideje za raznovrsniji izbor svakodnevnih namirnica.",
    body:
      "Raznovrsnost obroka može učiniti prehranu zanimljivijom i praktičnijom.\n\n" +
      "Birajte namirnice u skladu s vlastitim potrebama, dostupnošću i eventualnim medicinskim ograničenjima.",
    status: "PUBLISHED",
  },

  // 006 – PUBLISHED
  {
    category: 1,
    title: "Kako organizovati kupovinu namirnica",
    summary:
      "Praktičan pristup pripremi spiska za kupovinu.",
    body:
      "Prije kupovine pregledajte namirnice koje već imate kod kuće.\n\n" +
      "Pripremite spisak prema planiranim obrocima kako biste smanjili nepotrebne kupovine i otpad.",
    status: "PUBLISHED",
  },

  // 007 – PUBLISHED
  {
    category: 2,
    title: "Male šetnje kao dio aktivnog dana",
    summary:
      "Kako pronaći vrijeme za kretanje u svakodnevnom rasporedu.",
    body:
      "Kretanje se može uklopiti u različite dijelove dana. " +
      "Kratka šetnja može biti praktičan način da uvedete više aktivnosti.\n\n" +
      "Intenzitet i trajanje prilagodite svojim mogućnostima i zdravstvenom stanju.",
    status: "PUBLISHED",
  },

  // 008 – PUBLISHED
  {
    category: 2,
    title: "Organizacija prostora za vježbanje kod kuće",
    summary:
      "Kako pripremiti jednostavan i siguran prostor za rekreaciju.",
    body:
      "Za kućnu rekreaciju korisno je imati dovoljno slobodnog prostora.\n\n" +
      "Uklonite prepreke, odaberite prikladnu podlogu i prilagodite vježbe svojim mogućnostima.",
    status: "PUBLISHED",
  },

  // 009 – PUBLISHED
  {
    category: 2,
    title: "Odmor između fizičkih aktivnosti",
    summary:
      "Zašto plan aktivnosti treba uključivati i vrijeme za odmor.",
    body:
      "Planiranje rekreacije uključuje i vrijeme za oporavak.\n\n" +
      "Obratite pažnju na vlastiti osjećaj umora i prilagođavajte raspored aktivnosti individualnim potrebama.",
    status: "PUBLISHED",
  },

  // 010 – PUBLISHED
  {
    category: 3,
    title: "Svakodnevne higijenske navike tokom zime",
    summary:
      "Opće informacije o higijeni u sezoni respiratornih infekcija.",
    body:
      "Redovno pranje ruku i odgovorno ponašanje pri pojavi simptoma dio su svakodnevne higijene.\n\n" +
      "Za pitanja o prevenciji i liječenju pratite preporuke zdravstvenih ustanova.",
    status: "PUBLISHED",
  },

  // 011 – PUBLISHED
  {
    category: 3,
    title: "Organizacija dana kada smo prehlađeni",
    summary:
      "Kako prilagoditi svakodnevne obaveze tokom bolesti.",
    body:
      "Kada se ne osjećamo dobro, korisno je razmotriti koje obaveze možemo odgoditi.\n\n" +
      "Pratite svoje simptome i potražite medicinski savjet kada je potreban.",
    status: "PUBLISHED",
  },

  // 012 – PUBLISHED
  {
    category: 3,
    title: "Pouzdane informacije o sezonskom zdravlju",
    summary:
      "Kako razlikovati opće savjete od stručnih medicinskih preporuka.",
    body:
      "Informacije o zdravlju mogu se znatno razlikovati u kvalitetu.\n\n" +
      "Prije primjene zdravstvenih preporuka provjerite izvore i konsultujte kvalifikovane zdravstvene radnike.",
    status: "PUBLISHED",
  },

  // 013 – PUBLISHED
  {
    category: 4,
    title: "Vrijeme za sebe u užurbanom danu",
    summary:
      "Ideje za male pauze i mirnije svakodnevne trenutke.",
    body:
      "Obaveze ponekad ostavljaju malo vremena za lične aktivnosti.\n\n" +
      "Planiranje kratkih pauza, čitanja ili razgovora s bliskim osobama može biti dio individualne rutine odmora.",
    status: "PUBLISHED",
  },

  // 014 – PUBLISHED
  {
    category: 4,
    title: "Postavljanje realnih dnevnih ciljeva",
    summary:
      "Praktičan pristup organizaciji obaveza bez nepotrebnog pritiska.",
    body:
      "Dnevne ciljeve prilagodite vremenu i resursima kojima raspolažete.\n\n" +
      "Veće zadatke možete podijeliti na manje korake. " +
      "Plan ne mora biti savršen da bi bio koristan.",
    status: "PUBLISHED",
  },

  // 015 – PUBLISHED
  {
    category: 4,
    title: "Razgovor i emocionalno blagostanje",
    summary:
      "Važnost podrške i otvorenog razgovora o svakodnevnim izazovima.",
    body:
      "Razgovor s osobama kojima vjerujemo može pružiti prostor za izražavanje osjećaja.\n\n" +
      "Kod dugotrajnih ili intenzivnih teškoća korisno je potražiti odgovarajuću stručnu podršku.",
    status: "PUBLISHED",
  },

  // 016 – PUBLISHED
  {
    category: 5,
    title: "Priprema mirne večernje rutine",
    summary:
      "Organizacija večeri u skladu s individualnim potrebama odmora.",
    body:
      "Večernja rutina može pomoći da odvojimo vrijeme za završetak dnevnih obaveza.\n\n" +
      "Prilagodite aktivnosti i prostor svojim potrebama te ostavite dovoljno vremena za odmor.",
    status: "PUBLISHED",
  },

  // 017 – PUBLISHED
  {
    category: 5,
    title: "Uređenje prostora za kvalitetan odmor",
    summary:
      "Jednostavne ideje za ugodniji prostor za spavanje.",
    body:
      "Prostor za spavanje treba prilagoditi ličnim potrebama i uslovima stanovanja.\n\n" +
      "Razmotrite osvjetljenje, buku i temperaturu koja vam odgovara.",
    status: "PUBLISHED",
  },

  // 018 – PUBLISHED
  {
    category: 5,
    title: "Male navike za organizovanije jutro",
    summary:
      "Kako unaprijed pripremiti jednostavne jutarnje obaveze.",
    body:
      "Priprema odjeće ili plana za naredni dan može olakšati jutarnju organizaciju.\n\n" +
      "Odaberite navike koje su održive i koje se uklapaju u vaš svakodnevni raspored.",
    status: "PUBLISHED",
  },

  // 019 – PENDING
  {
    category: 1,
    title: "Sedmični plan jednostavnih obroka",
    summary:
      "Prijedlog organizacije obroka koji čeka pregled.",
    body:
      "Ovaj članak predlaže pripremu jednostavnog sedmičnog plana obroka. " +
      "Plan je potrebno prilagoditi individualnim prehrambenim potrebama.",
    status: "PENDING",
  },

  // 020 – PENDING
  {
    category: 2,
    title: "Plan rekreacije za početnike",
    summary:
      "Priprema fleksibilnog rasporeda rekreativnih aktivnosti.",
    body:
      "Početak rekreacije zahtijeva prilagođavanje aktivnosti vlastitim mogućnostima. " +
      "Članak je pripremljen za moderatorski pregled.",
    status: "PENDING",
  },

  // 021 – REJECTED
  {
    category: 3,
    title: "Pregled savjeta o sezonskom imunitetu",
    summary:
      "Radna verzija sadržaja o sezonskom zdravlju.",
    body:
      "U članku je potrebno dodatno razraditi izvore zdravstvenih informacija " +
      "i objasniti razliku između općih savjeta i medicinskih preporuka.",
    status: "REJECTED",
  },

  // 022 – REJECTED
  {
    category: 0,
    title: "Odabir proizvoda za njegu lica",
    summary:
      "Prijedlog članka kojem je potrebna sadržajna dorada.",
    body:
      "Ovaj tekst razmatra izbor proizvoda za njegu lica. " +
      "Potrebno je dopuniti obrazloženja i naglasiti individualne razlike.",
    status: "REJECTED",
  },

  // 023 – HIDDEN
  {
    category: 4,
    title: "Svakodnevne tehnike opuštanja",
    summary:
      "Pregled jednostavnih aktivnosti za odmor.",
    body:
      "Članak opisuje nekoliko aktivnosti koje se mogu uključiti u rutinu odmora. " +
      "Sadržaj je privremeno skriven radi dodatnog moderatorskog pregleda.",
    status: "HIDDEN",
  },

  // 024 – HIDDEN
  {
    category: 3,
    title: "Zdravstvene navike u sezoni prehlade",
    summary:
      "Opće informacije o odgovornom ponašanju tokom zime.",
    body:
      "Tekst je prethodno bio objavljen. " +
      "Moderator ga je privremeno sakrio radi provjere jasnoće zdravstvenih napomena.",
    status: "HIDDEN",
  },

  // 025 – WITHDRAWN
  {
    category: 5,
    title: "Lična rutina ranijeg odlaska na spavanje",
    summary:
      "Primjer organizacije večernjih obaveza.",
    body:
      "Autor opisuje primjer vlastite večernje rutine. " +
      "Članak je povučen iz javne objave na zahtjev autora.",
    status: "WITHDRAWN",
  },

  // 026 – WITHDRAWN
  {
    category: 1,
    title: "Organizacija obroka tokom radne sedmice",
    summary:
      "Praktične ideje za raspored pripreme obroka.",
    body:
      "Organizacija obroka može se prilagoditi radnim i porodičnim obavezama. " +
      "Autor je privremeno povukao ranije odobreni članak.",
    status: "WITHDRAWN",
  },

  // 027 – INITIAL PRIVATE DRAFT
  {
    category: 4,
    title: "Privatni nacrt o dnevnim pauzama",
    summary:
      "Radni materijal prvog autora.",
    body:
      "Privatna bilješka prvog autora. " +
      "Ovaj nacrt nikada nije poslan na pregled.",
    status: "DRAFT",
  },

  // 028 – INITIAL PRIVATE DRAFT
  {
    category: 0,
    title: "Privatni nacrt o večernjoj njezi",
    summary:
      "Radni materijal drugog autora.",
    body:
      "Privatna bilješka drugog autora. " +
      "Ovaj nacrt nikada nije poslan na pregled.",
    status: "DRAFT",
  },

  // 029 – DRAFT AFTER REJECTION
  {
    category: 2,
    title: "Dorada članka o redovnoj rekreaciji",
    summary:
      "Nova privatna verzija ranije odbijenog članka.",
    body:
      "Ovaj tekst predstavlja novu verziju koju autor još nije poslao administratoru. " +
      "Ranija odluka o odbijanju ostaje evidentirana.",
    status: "DRAFT",
  },

  // 030 – DRAFT AFTER PENDING WITHDRAWAL
  {
    category: 5,
    title: "Dorada članka o dnevnoj rutini",
    summary:
      "Privatna dorada nakon povlačenja s pregleda.",
    body:
      "Autor je povukao zahtjev za pregled prije moderatorske odluke. " +
      "Trenutne izmjene još nisu poslane administratoru.",
    status: "DRAFT",
  },
];


/* ========================================
   4. DETERMINISTIC IDS AND HISTORY
   ======================================== */

function articleId(number: number): string {
  return (
    "20000000-0000-4000-8000-" +
    String(number).padStart(12, "0")
  );
}

type DecisionFixture = {
  type: ModerationType;
  fromStatus: ArticleStatus;
  toStatus: ArticleStatus;
  reason: string | null;
  hour: number;
};

const approval: DecisionFixture = {
  type: "APPROVE",
  fromStatus: "PENDING",
  toStatus: "PUBLISHED",
  reason: null,
  hour: 2,
};

const rejection: DecisionFixture = {
  type: "REJECT",
  fromStatus: "PENDING",
  toStatus: "REJECTED",
  reason:
    "Potrebno je jasnije obrazložiti tvrdnje, " +
    "dopuniti izvore i doraditi sadržaj.",
  hour: 2,
};

const hiding: DecisionFixture = {
  type: "HIDE",
  fromStatus: "PUBLISHED",
  toStatus: "HIDDEN",
  reason:
    "Članak je privremeno skriven radi " +
    "dodatne provjere jasnoće sadržaja.",
  hour: 3,
};

const restoration: DecisionFixture = {
  type: "RESTORE",
  fromStatus: "HIDDEN",
  toStatus: "PUBLISHED",
  reason: null,
  hour: 4,
};

function getArticleState(
  number: number,
  status: ArticleStatus
) {
  let version = 1;
  let everSubmitted = true;
  let decisions: DecisionFixture[] = [];
  let wasPublished = false;

  switch (status) {
    case "PUBLISHED":
      version = 2;
      wasPublished = true;
      decisions = [approval];

      // Article 001 demonstrates a complete
      // approve -> hide -> restore history.
      if (number === 1) {
        version = 4;
        decisions = [
          approval,
          hiding,
          restoration,
        ];
      }
      break;

    case "PENDING":
      version = 1;
      break;

    case "REJECTED":
      version = 2;
      decisions = [rejection];
      break;

    case "HIDDEN":
      version = 3;
      wasPublished = true;
      decisions = [approval, hiding];
      break;

    case "WITHDRAWN":
      version = 3;
      wasPublished = true;
      decisions = [approval];
      break;

    case "DRAFT":
      everSubmitted = false;

      if (number === 29) {
        everSubmitted = true;
        version = 4;
        decisions = [rejection];
      }

      if (number === 30) {
        everSubmitted = true;
        version = 3;
      }
      break;
  }

  return {
    version,
    everSubmitted,
    decisions,
    wasPublished,
  };
}


/* ========================================
   5. SAVED ARTICLE FIXTURES
   ======================================== */

const savedFixtures: {
  account: AccountKey;
  articles: number[];
}[] = [
  {
    account: "reader1",
    articles: [1, 2, 23, 25],
  },
  {
    account: "reader2",
    articles: [3, 4, 24, 26],
  },
  {
    account: "author1",
    articles: [5, 6],
  },
  {
    account: "author2",
    articles: [7, 8],
  },
  {
    account: "admin",
    articles: [9, 10],
  },
];


/* ========================================
   6. DESTRUCTIVE OPERATION GUARDS
   ======================================== */

function getSafeDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;

  if (
    !databaseUrl ||
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_LOCAL_RESET !== "true" ||
    !process.argv.includes("--confirm-local-reset")
  ) {
    throw new Error(
      "Local database reset is not explicitly enabled."
    );
  }

  const url = new URL(databaseUrl);

  if (
    url.protocol !== "postgresql:" ||
    !["localhost", "127.0.0.1"].includes(
      url.hostname
    ) ||
    url.port !== "5433" ||
    url.pathname !== "/vitablog" ||
    url.username !== "vitablog" ||
    (
      url.searchParams.get("schema") ?? "public"
    ) !== "public" ||
    process.env.APP_ORIGIN !== "http://localhost:3000"
  ) {
    throw new Error(
      "Reset is restricted to the expected local VitaBlog database."
    );
  }

  return databaseUrl;
}


/* ========================================
   7. DATABASE RESET AND SEED
   ======================================== */

async function main() {
  const databaseUrl = getSafeDatabaseUrl();

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  const db = new PrismaClient({ adapter });

  const baseTime =
    Date.now() - 30 * 24 * 60 * 60 * 1000;

  function fixtureDate(
    number: number,
    hour = 0
  ): Date {
    return new Date(
      baseTime +
      (number * 24 + hour) * 60 * 60 * 1000 -
      24 * 60 * 60 * 1000
    );
  }

  try {
    const result = await db.$transaction(
      async (tx) => {
        const userIds = new Map<AccountKey, string>();

        // Validate all required accounts
        // BEFORE deleting any data.
        for (const [key, account] of Object.entries(
          accounts
        )) {
          const user = await tx.user.findUnique({
            where: {
              email: account.email,
            },

            select: {
              id: true,
              role: true,
            },
          });

          if (!user || user.role !== account.role) {
            throw new Error(
              `Missing account or incorrect role: ${account.email}`
            );
          }

          userIds.set(
            key as AccountKey,
            user.id
          );
        }

        function userId(key: AccountKey): string {
          const id = userIds.get(key);

          if (!id) {
            throw new Error(
              `Account is unavailable: ${key}`
            );
          }

          return id;
        }

        // Delete dependent records first.
        await tx.savedArticle.deleteMany();
        await tx.moderationDecision.deleteMany();
        await tx.article.deleteMany();
        await tx.category.deleteMany();
        await tx.session.deleteMany();
        await tx.authRateLimit.deleteMany();

        // Keep User and _prisma_migrations untouched.

        const categoryIds: string[] = [];

        for (const category of categories) {
          const created = await tx.category.create({
            data: {
              name: category.name,
              description: category.description,
              isActive: true,
            },

            select: {
              id: true,
            },
          });

          categoryIds.push(created.id);
        }

        for (const [index, article] of articles.entries()) {
          const number = index + 1;

          const owner =
            number % 2 === 1
              ? userId("author1")
              : userId("author2");

          const state = getArticleState(
            number,
            article.status
          );

          const categoryId =
            categoryIds[article.category];

          if (!categoryId) {
            throw new Error(
              `Invalid fixture category: ${number}`
            );
          }

          const marker =
            `VB_BODY_${String(number).padStart(3, "0")}`;

          await tx.article.create({
            data: {
              id: articleId(number),
              authorId: owner,
              categoryId,

              title: article.title,
              summary: article.summary,

              body:
                article.body +
                "\n\nTestna oznaka: " +
                marker,

              status: article.status,
              everSubmitted: state.everSubmitted,
              version: state.version,

              createdAt: fixtureDate(number),

              updatedAt: fixtureDate(
                number,
                state.version
              ),

              publishedAt: state.wasPublished
                ? fixtureDate(number, 2)
                : null,
            },
          });

          for (const decision of state.decisions) {
            await tx.moderationDecision.create({
              data: {
                articleId: articleId(number),
                adminId: userId("admin"),

                type: decision.type,
                reason: decision.reason,
                fromStatus: decision.fromStatus,
                toStatus: decision.toStatus,

                createdAt: fixtureDate(
                  number,
                  decision.hour
                ),
              },
            });
          }
        }

        // Hidden and withdrawn articles were
        // saved while they were still published.
        for (const fixture of savedFixtures) {
          for (const number of fixture.articles) {
            await tx.savedArticle.create({
              data: {
                userId: userId(fixture.account),
                articleId: articleId(number),
                createdAt: fixtureDate(number, 2.5),
              },
            });
          }
        }

        return {
          users: await tx.user.count(),
          categories: await tx.category.count(),
          articles: await tx.article.count(),
          moderationDecisions:
            await tx.moderationDecision.count(),
          savedArticles:
            await tx.savedArticle.count(),
          sessions: await tx.session.count(),
          rateLimits: await tx.authRateLimit.count(),
        };
      },

      {
        timeout: 30000,
      }
    );

    console.log("Local VitaBlog database reset completed.");
    console.table(result);

    console.log(
      "Existing user accounts and passwords were preserved."
    );

    console.table(
      articles.map((article, index) => ({
        number: index + 1,
        id: articleId(index + 1),
        owner:
          (index + 1) % 2 === 1
            ? accounts.author1.email
            : accounts.author2.email,
        status: article.status,
        title: article.title,
      }))
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Local reset failed. Check the local configuration and test accounts."
  );

  if (error instanceof Error) {
    console.error(error.message);
  }

  process.exitCode = 1;
});
