import { z } from "zod";

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const kosovoMobilePrefixes = "43|44|45|46|48|49";
const kosovoLocalPhoneRegex = new RegExp(`^0(?:${kosovoMobilePrefixes})\\d{6}$`);
const kosovoInternationalPhoneRegex = new RegExp(`^\\+383(?:${kosovoMobilePrefixes})\\d{6}$`);
const internationalPhoneRegex = /^\+(?!383)\d{8,15}$/;

function normalizeKosovoPhoneNumber(value: string): string {
  let compact = value.trim().replace(/[\s()./-]/g, "");
  if (compact.startsWith("00")) compact = `+${compact.slice(2)}`;
  if (compact.startsWith("383")) compact = `+${compact}`;
  if (/^\+3830(?:43|44|45|46|48|49)\d{6}$/.test(compact)) {
    compact = `${compact.slice(0, 4)}${compact.slice(5)}`;
  }
  if (kosovoLocalPhoneRegex.test(compact))
    return `${compact.slice(0, 3)} ${compact.slice(3, 6)} ${compact.slice(6)}`;
  if (kosovoInternationalPhoneRegex.test(compact))
    return `+383 ${compact.slice(4, 6)} ${compact.slice(6, 9)} ${compact.slice(9)}`;
  return compact;
}

export function isValidKosovoPhoneNumber(value: string): boolean {
  const compact = normalizeKosovoPhoneNumber(value).replace(/[\s()-]/g, "");
  return kosovoLocalPhoneRegex.test(compact)
    || kosovoInternationalPhoneRegex.test(compact)
    || internationalPhoneRegex.test(compact);
}

export const userRoleSchema = z.enum(["SUPERADMIN", "MENAGJERI", "PUNETORET"]);

export const quoteRequestSchema = z.object({
  name: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Ju lutemi shkruani emrin (minimum 2 karaktere).")
        .max(120, "Emri nuk mund të kalojë 120 karaktere.")
    ),
  email: z.union([
    z.literal(""),
    z.string().trim().toLowerCase().email("Shkruani një email të vlefshëm.").max(160),
  ]).optional().default(""),
  phone: z
    .string()
    .trim()
    .min(1, "Ju lutemi shkruani numrin e telefonit.")
    .max(40, "Numri i telefonit është shumë i gjatë.")
    .transform(normalizeKosovoPhoneNumber)
    .refine(
      isValidKosovoPhoneNumber,
      "Përdorni një nga prefikset mobile të Kosovës (043, 044, 045, 046, 048, 049) me 6 shifra pas tij, ose numër ndërkombëtar me + dhe 8–15 shifra."
    ),
  location: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Ju lutemi shkruani qytetin ose lokacionin.")
        .max(140, "Lokacioni nuk mund të kalojë 140 karaktere.")
    ),
  serviceType: z
    .string()
    .trim()
    .min(2, "Ju lutemi zgjidhni një shërbim nga lista.")
    .max(100, "Shërbimi nuk është i vlefshëm.")
    .regex(slugRegex, "Shërbimi nuk është i vlefshëm."),
  areaSqm: z
    .string()
    .optional()
    .transform((val) => (val ? normalizeText(val) : ""))
    .pipe(
      z.string().max(40, "Sipërfaqja nuk mund të kalojë 40 karaktere.")
    ),
  description: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(
          10,
          "Ju lutemi përshkruani shkurtimisht punën (minimum 10 karaktere)."
        )
        .max(2000, "Përshkrimi nuk mund të kalojë 2000 karaktere.")
    ),
  website: z.string().max(100).optional(),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;

export const quoteStatusSchema = z.enum([
  "NEW",
  "CONTACTED",
  "QUOTED",
  "COMPLETED",
  "APPROVED",
  "REJECTED",
]);

export const projectOperationalStatusSchema = z.enum([
  "PLANNED",
  "ACTIVE",
  "ON_HOLD",
  "READY_FOR_REVIEW",
  "COMPLETED",
]);

export const projectPublicationStatusSchema = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "ARCHIVED",
]);

export const projectImageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL e fotografisë është e detyrueshme.")
    .max(500, "URL e fotografisë është shumë e gjatë.")
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("/"),
      "URL duhet të fillojë me https:// ose /."
    ),
  alt: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Teksti alternativ (alt) është i detyrueshëm.")
        .max(180, "Teksti alternativ nuk mund të kalojë 180 karaktere.")
    ),
  isIllustration: z.boolean().optional().default(false),
});

export const projectSchema = z.object({
  title: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(3, "Titulli duhet të ketë minimum 3 karaktere.")
        .max(160, "Titulli nuk mund të kalojë 160 karaktere.")
    ),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      slugRegex,
      "Slug duhet të përmbajë vetëm shkronja të vogla, numra dhe viza (-)."
    )
    .min(3, "Slug duhet të ketë minimum 3 karaktere.")
    .max(160, "Slug nuk mund të kalojë 160 karaktere."),
  category: z
    .string()
    .trim()
    .min(2, "Zgjidhni një kategori të vlefshme shërbimi.")
    .max(100)
    .regex(slugRegex, "Kategoria nuk është e vlefshme."),
  location: z
    .string()
    .optional()
    .transform((val) => (val ? normalizeText(val) : ""))
    .pipe(z.string().max(140, "Lokacioni nuk mund të kalojë 140 karaktere.")),
  description: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(10, "Përshkrimi duhet të ketë minimum 10 karaktere.")
        .max(3000, "Përshkrimi nuk mund të kalojë 3000 karaktere.")
    ),
  completionYear: z.coerce
    .number()
    .int("Viti duhet të jetë numër i plotë.")
    .min(1990, "Viti duhet të jetë pas 1990.")
    .max(new Date().getFullYear() + 2, "Viti nuk është i vlefshëm."),
  images: z
    .array(projectImageSchema)
    .max(12, "Maksimumi 12 fotografi.")
    .default([]),
  operationalStatus: projectOperationalStatusSchema.default("PLANNED"),
  publicationStatus: projectPublicationStatusSchema.default("DRAFT"),
});

export type ProjectInput = z.infer<typeof projectSchema>;

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Shkruani një email të vlefshëm.")
    .max(160),
  password: z.string().min(1, "Shkruani fjalëkalimin.").max(200),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
});

export const passwordResetCompleteSchema = z.object({
  token: z.string().min(40).max(200),
  password: z.string().min(10, "Fjalëkalimi duhet të ketë minimum 10 karaktere.").max(200),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(2, "Emri duhet të ketë minimum 2 karaktere.")
        .max(120)
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Shkruani një email të vlefshëm.")
    .max(160),
  password: z
    .string()
    .min(10, "Fjalëkalimi duhet të ketë minimum 10 karaktere.")
    .max(200),
  role: userRoleSchema,
  active: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  name: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(2).max(120))
    .optional(),
  role: userRoleSchema.optional(),
  active: z.boolean().optional(),
  password: z
    .string()
    .min(10, "Fjalëkalimi duhet të ketë minimum 10 karaktere.")
    .max(200)
    .optional()
    .or(z.literal("")),
});

export const siteSettingsSchema = z.object({
  phone: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeText(v) : ""))
    .pipe(z.string().max(60)),
  whatsapp: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeText(v) : ""))
    .pipe(z.string().max(60)),
  email: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim() : ""))
    .pipe(
      z
        .string()
        .max(160)
        .refine(
          (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
          "Emaili nuk është i vlefshëm."
        )
    ),
  location: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeText(v) : ""))
    .pipe(z.string().max(200)),
  serviceAreas: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeText(v) : ""))
    .pipe(z.string().max(240)),
  hours: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeText(v) : ""))
    .pipe(z.string().max(160)),
  mapsUrl: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim() : ""))
    .pipe(
      z
        .string()
        .max(400)
        .refine(
          (val) => val === "" || val.startsWith("https://"),
          "Linku i hartës duhet të fillojë me https://"
        )
    ),
});

export const serviceSchema = z.object({
  code: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(1, "Kodi është i detyrueshëm.").max(10)),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug duhet të ketë vetëm shkronja të vogla, numra dhe -.")
    .min(2)
    .max(100),
  title: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(2, "Titulli është i detyrueshëm.").max(140)),
  shortDescription: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(10, "Përshkrimi i shkurtër është i detyrueshëm.").max(600)),
  fullDescription: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(10, "Përshkrimi i plotë është i detyrueshëm.").max(2000)),
  scope: z
    .array(
      z
        .string()
        .transform(normalizeText)
        .pipe(z.string().min(2).max(240))
    )
    .min(1, "Shtoni të paktën një pikë në fushëveprimin e punës.")
    .max(15),
  suitableFor: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(3, "Plotësoni fushën 'E përshtatshme për'.").max(400)),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

export const projectAssignmentSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  workerId: z.coerce.number().int().positive(),
  active: z.boolean().default(true),
});

export const createWorkerRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ADD"),
    name: z
      .string()
      .transform(normalizeText)
      .pipe(z.string().min(2).max(120)),
    email: z.string().trim().toLowerCase().email().max(160),
    password: z.string().min(10).max(200),
  }),
  z.object({
    action: z.literal("REMOVE"),
    workerId: z.coerce.number().int().positive(),
  }),
]);

export const reviewWorkerRequestSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

const calendarDateRange = {
  startDate: z.iso.date(),
  endDate: z.iso.date(),
};

export const projectCalendarRangeSchema = z.object(calendarDateRange).refine(
  ({ startDate, endDate }) => startDate <= endDate,
  { message: "Data e përfundimit duhet të jetë pas datës së fillimit.", path: ["endDate"] }
);

export const projectCalendarRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ADD"), ...calendarDateRange }),
  z.object({ action: z.literal("UPDATE"), entryId: z.coerce.number().int().positive(), ...calendarDateRange }),
  z.object({ action: z.literal("REMOVE"), entryId: z.coerce.number().int().positive() }),
]);

export const taskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "READY_FOR_REVIEW",
  "DONE",
]);

export const workerTaskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "READY_FOR_REVIEW",
]);

export const projectTaskSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  title: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(2, "Titulli është i detyrueshëm.").max(160)),
  description: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(3, "Përshkrimi është i detyrueshëm.").max(2000)),
  status: taskStatusSchema.default("TODO"),
  assignedToId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateTypeSchema = z.enum([
  "DAILY_REPORT",
  "BLOCKER",
  "MATERIAL_REQUEST",
  "MANAGER_NOTE",
]);

export const workerUpdateTypeSchema = z.enum([
  "DAILY_REPORT",
  "BLOCKER",
  "MATERIAL_REQUEST",
]);

const dataImageSchema = z
  .string()
  .trim()
  .max(3_000_000, "Fotoja është shumë e madhe (max ~2MB).")
  .refine(
    (val) => /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val),
    "Formati i fotos nuk është i vlefshëm."
  );

export const projectUpdateSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive().nullable().optional(),
  type: updateTypeSchema,
  content: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(3, "Përmbajtja duhet të ketë minimum 3 karaktere.")
        .max(2000)
    ),
  images: z.array(dataImageSchema).max(4, "Maksimumi 4 foto për raport.").default([]),
});
