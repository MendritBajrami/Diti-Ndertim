export interface ServiceItem {
  slug: string;
  code: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  scope: string[];
  suitableFor: string;
}

export const SERVICES: ServiceItem[] = [
  {
    slug: "zidim-dhe-murature",
    code: "01",
    title: "Zidim dhe muraturë",
    shortDescription:
      "Ndërtim strukturash dhe muresh mbajtëse e ndarëse me tullë, bllok termik dhe beton të armuar.",
    fullDescription:
      "Realizojmë punime të plota të muraturës dhe strukturës së vrazhdë për shtëpi banimi, shtesa, mure rrethuese dhe objekte ndihmëse, duke ndjekur projektin teknik dhe nivelimet e sakta.",
    scope: [
      "Ndërtim i mureve mbajtëse dhe mureve ndarëse të brendshme",
      "Përgatitje dhe derdhje e themeleve, shtyllave dhe trarëve",
      "Mure rrethuese dhe punime betoni në oborr",
      "Hapje dhe mbyllje e kalimeve ekzistuese sipas nevojës së objektit",
    ],
    suitableFor:
      "Ndërtime të reja, shtesa objektesh, mure ndarëse dhe rregullime strukturore.",
  },
  {
    slug: "fasadim-dhe-izolim",
    code: "02",
    title: "Fasadim dhe izolim",
    shortDescription:
      "Sistemet e izolimit termik të jashtëm dhe suvatimit të fasadës për mbrojtje afatgjatë të objektit.",
    fullDescription:
      "Kryejmë veshjen termike dhe përfundimin e jashtëm të objekteve me materiale izoluese të përshtatura sipas gjendjes së murit, duke u kujdesur për detajet rreth dritareve, qosheve dhe bazamentit.",
    scope: [
      "Përgatitje dhe pastrim i sipërfaqes së jashtme para vendosjes",
      "Vendosje e pllakave izoluese (stiropor ose lesh guri) me ngjitës dhe tipla",
      "Armim me rrjetë dhe shtresë bazë me nivelim të rregullt",
      "Aplikim i shtresës përfundimtare dekorative dhe mbrojtëse të fasadës",
    ],
    suitableFor:
      "Objekte të reja para banimit dhe shtëpi ekzistuese që kërkojnë izolim termik.",
  },
  {
    slug: "ngjyrosje-gletim-dhe-finitura",
    code: "03",
    title: "Ngjyrosje, gletim dhe finitura",
    shortDescription:
      "Rrafshim i mureve, gletim me disa shtresa, lëmim dhe ngjyrosje e brendshme ose e jashtme.",
    fullDescription:
      "Përgatisim sipërfaqet e brendshme dhe të jashtme për një pamje të pastër dhe të njëtrajtshme, duke mbuluar papërsosmëritë, duke rregulluar qoshet dhe duke aplikuar bojëra të përshtatshme për çdo ambient.",
    scope: [
      "Suvatim korrigjues dhe riparim i çarjeve ose dëmtimeve në mure",
      "Gletim i plotë me shtresa të holla dhe lëmim me ndriçim kontrollues",
      "Vendosje e profileve mbrojtëse në qoshe dhe bashkime",
      "Astarim dhe ngjyrosje e mureve dhe tavaneve me bojëra cilësore",
    ],
    suitableFor:
      "Banesa të reja, rifreskim i ambienteve të brendshme dhe riparime pas punimeve teknike.",
  },
  {
    slug: "vendosje-pllakash",
    code: "04",
    title: "Vendosje pllakash",
    shortDescription:
      "Shtrim i saktë i pllakave qeramike, granitit dhe porcelanit për dysheme, mure dhe ambiente të jashtme.",
    fullDescription:
      "Punojmë shtrimin e pllakave në banjo, kuzhina, korridore, shkallë dhe terasa, me fokus të veçantë te rrafshësia, pjerrësia e duhur për kullim dhe fugat e rregullta.",
    scope: [
      "Përgatitje dhe nivelim i bazës (estrik/shpahtell) para shtrimit",
      "Hidroizolim i zonave me lagështi si banjot dhe terasat",
      "Shtrim i pllakave të formateve të ndryshme me sistem nivelimi",
      "Prerje e saktë në kënde, rreth instalimeve dhe fugim i plotë",
    ],
    suitableFor:
      "Banjo, kuzhina, dysheme të brendshme, shkallë dhe sipërfaqe të jashtme.",
  },
  {
    slug: "pune-hidraulike",
    code: "05",
    title: "Punë hidraulike",
    shortDescription:
      "Instalime të furnizimit me ujë, shkarkimit dhe montim i pajisjeve sanitare për objekte banimi.",
    fullDescription:
      "Realizojmë rrjetin e brendshëm të ujit të pijshëm dhe kanalizimit, zëvendësimin e gypave të vjetër dhe montimin e elementeve sanitare në bashkëpunim me punimet e tjera të banjos dhe kuzhinës.",
    scope: [
      "Shtrirje e gypave të ujit të ftohtë dhe të ngrohtë",
      "Instalim dhe rregullim i linjave të shkarkimit dhe kanalizimit",
      "Testim i presionit dhe kontroll i rrjedhjeve para mbylljes së mureve",
      "Montim i elementeve sanitare, rubinetave, bojlerëve dhe sifoneve",
    ],
    suitableFor:
      "Ndërtime të reja, renovime të banjove dhe zëvendësim i instalimeve ekzistuese.",
  },
  {
    slug: "renovime-dhe-pune-ndertimore-te-plota",
    code: "06",
    title: "Renovime dhe punë ndërtimore të plota",
    shortDescription:
      "Koordinim dhe realizim i plotë i renovimeve nga prishja fillestare deri te finitura përfundimtare.",
    fullDescription:
      "Kur një objekt ka nevojë për ndërhyrje të kombinuar — muraturë, hidraulikë, pllaka, gletim dhe ngjyrosje — e organizojmë punën hap pas hapi në mënyrë që fazat të pasojnë njëra-tjetrën pa vonesa të panevojshme.",
    scope: [
      "Prishje e kontrolluar, pastrim dhe përgatitje e hapësirës",
      "Riorganizim i mureve ndarëse dhe përshtatje e instalimeve",
      "Koordinim i punimeve të hidraulikës, pllakave dhe finiturave",
      "Dorëzim i objektit të pastruar dhe të gatshëm për përdorim",
    ],
    suitableFor:
      "Renovime të plota të banesave, shtëpive ekzistuese dhe lokaleve.",
  },
  {
    slug: "pune-dhe-rregullime-te-vogla",
    code: "07",
    title: "Punë dhe rregullime të vogla",
    shortDescription:
      "Ndërhyrje të shpejta dhe mirëmbajtje të përditshme për shtëpi, banesa dhe lokale.",
    fullDescription:
      "Realizojmë ndërhyrje të shpejta dhe mirëmbajtje të përditshme në shtëpi, banesa dhe lokale. Nuk nevojitet një projekt i madh për të na kontaktuar — merremi me po të njëjtin kujdes edhe me riparime të vogla dhe korrigjime teknike.",
    scope: [
      "Riparim i çarjeve, suvatimeve të dëmtuara dhe mbyllje e hapjeve pas punimeve teknike",
      "Zëvendësim i pllakave të thyera, ri-fugim dhe silikonim i banjove e kuzhinave",
      "Ndërrim i rubinetave, sifoneve, mekanizmave të WC-së dhe eliminim i rrjedhjeve të vogla",
      "Rregullime të vogla murature, gletimi dhe lyerje lokale e mureve ose tavaneve",
      "Punime të tjera të vogla dhe rregullime të ndryshme sipas nevojave konkrete të objektit",
    ],
    suitableFor:
      "Riparime të shpejta shtëpiake, mirëmbajtje të banesave, dëmtime pas instalimeve dhe punë të vogla ditore.",
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

export function getServiceTitle(slug: string): string {
  return getServiceBySlug(slug)?.title ?? slug;
}

function cleanEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function getSiteConfig() {
  const siteUrl =
    cleanEnv(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000";
  const phone = cleanEnv(process.env.NEXT_PUBLIC_COMPANY_PHONE);
  const whatsappRaw = cleanEnv(process.env.NEXT_PUBLIC_COMPANY_WHATSAPP);
  const email = cleanEnv(process.env.NEXT_PUBLIC_COMPANY_EMAIL);
  const location = cleanEnv(process.env.NEXT_PUBLIC_COMPANY_LOCATION);
  const serviceAreas = cleanEnv(process.env.NEXT_PUBLIC_SERVICE_AREAS);
  const hours = cleanEnv(process.env.NEXT_PUBLIC_COMPANY_HOURS);
  const mapsUrl = cleanEnv(process.env.NEXT_PUBLIC_MAPS_URL);

  const phoneHref = phone
    ? `tel:${phone.replace(/[^\d+]/g, "")}`
    : null;
  const whatsappDigits = whatsappRaw
    ? whatsappRaw.replace(/[^\d]/g, "")
    : null;
  const whatsappHref =
    whatsappDigits && whatsappDigits.length >= 6
      ? `https://wa.me/${whatsappDigits}`
      : null;
  const emailHref = email ? `mailto:${email}` : null;

  return {
    companyName: "Diti Ndërtim",
    ownerName: "Safet Bajrami",
    siteUrl,
    contact: {
      phone,
      phoneHref,
      whatsappRaw,
      whatsappHref,
      email,
      emailHref,
      location,
      serviceAreas,
      hours,
      mapsUrl,
    },
    missingContactFields: [
      !phone && "Numri i telefonit",
      !whatsappHref && "Numri i WhatsApp",
      !email && "Emaili i kompanisë",
      !location && "Lokacioni / Adresa",
      !serviceAreas && "Zonat e shërbimit",
      !hours && "Orari i punës",
    ].filter((item): item is string => Boolean(item)),
  };
}
