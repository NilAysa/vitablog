
import "dotenv/config";

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const initialCategories = [
  {
    name: "Njega kože",
    description:
      "Rutine njege, tipovi kože, svakodnevni savjeti.",
  },
  {
    name: "Prehrana",
    description:
      "Prehrambene navike, namirnice, uravnoteženi obroci.",
  },
  {
    name: "Sport i rekreacija",
    description:
      "Fizička aktivnost, oporavak, aktivne navike.",
  },
  {
    name: "Prehlada i imunitet",
    description:
      "Sezonsko zdravlje, prevencija, opće informacije.",
  },
  {
    name: "Mentalno zdravlje",
    description:
      "Stres, odmor, emocionalno blagostanje.",
  },
  {
    name: "San i zdrave navike",
    description:
      "Spavanje, dnevna rutina, kvalitet života.",
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (
    !databaseUrl ||
    process.env.ALLOW_CATEGORY_SEED !== "true"
  ) {
    throw new Error(
      "Category seed is not explicitly enabled."
    );
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  const db = new PrismaClient({ adapter });

  try {
    await db.$transaction(
      initialCategories.map((category) =>
        db.category.upsert({
          where: {
            name: category.name,
          },
          create: {
            ...category,
            isActive: true,
          },
          update: {},
        })
      )
    );

    console.log(
      "Initial VitaBlog categories are available."
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch(() => {
  console.error("Category seed failed.");
  process.exitCode = 1;
});
