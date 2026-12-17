import { getDb, isDatabaseConfigured } from "./index";
import { projects, quoteRequests } from "./schema";

/**
 * Skript seed VETËM për zhvillim dhe testim lokal.
 * Të dhënat e mëposhtme janë të shënuara si DEMO dhe nuk përfaqësojnë
 * punë reale ose klientë realë të Diti Ndërtim.
 */
async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    !process.argv.includes("--force")
  ) {
    console.error(
      "Ndalohet ekzekutimi i seed-it në prodhim pa --force. Të dhënat demo nuk duhet të dalin si përmbajtje reale."
    );
    process.exit(1);
  }

  if (!isDatabaseConfigured()) {
    console.error("DATABASE_URL mungon. Vendoseni në .env.local para seed-it.");
    process.exit(1);
  }

  const db = getDb();

  await db
    .insert(projects)
    .values([
      {
        slug: "demo-fasadim-termik-objekt-banimi",
        title: "[DEMO] Fasadim dhe izolim termik i objektit të banimit",
        category: "fasadim-dhe-izolim",
        location: "Lokacion testues (DEMO)",
        description:
          "Shembull testues për zhvillim: punime izolimi me lesh guri dhe finiturë fasade. Zëvendësojeni ose fshijeni këtë hyrje nga paneli /admin para publikimit.",
        completionYear: 2025,
        images: [],
        operationalStatus: "COMPLETED",
        publicationStatus: "DRAFT",
      },
      {
        slug: "demo-renovimi-i-brendshem-banese",
        title: "[DEMO] Renovim i brendshëm dhe vendosje pllakash",
        category: "renovime-dhe-pune-ndertimore-te-plota",
        location: "Lokacion testues (DEMO)",
        description:
          "Shembull testues për zhvillim: rikonstruktim i ambienteve të brendshme, gletim, ngjyrosje dhe vendosje pllakash qeramike. Mbajeni të papublikuar në prodhim.",
        completionYear: 2025,
        images: [],
        operationalStatus: "COMPLETED",
        publicationStatus: "DRAFT",
      },
    ])
    .onConflictDoNothing({ target: projects.slug });

  await db.insert(quoteRequests).values({
    name: "Klient Testues (DEMO)",
    phone: "+383 00 000 000",
    location: "Qytet Testues",
    serviceType: "zidim-dhe-murature",
    areaSqm: "120 m²",
    description:
      "Kërkesë testuese e krijuar nga seed për verifikimin e panelit admin.",
    status: "NEW",
  });

  console.log(
    "Seed-i demo u përfundua me sukses (projektet janë vendosur si DRAFT/të papublikuara)."
  );
}

main().catch((err) => {
  console.error("Gabim gjatë seed-it:", err);
  process.exit(1);
});
