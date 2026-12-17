import { z } from "zod";
import { SERVICES } from "@/config/site";

const validServiceSlugs = SERVICES.map((s) => s.slug);

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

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
  phone: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(6, "Ju lutemi shkruani një numër telefoni të vlefshëm.")
        .max(40, "Numri i telefonit është shumë i gjatë.")
        .regex(
          /^[+\d\s()\-/.]{6,40}$/,
          "Numri i telefonit mund të përmbajë vetëm shifra, hapësira dhe + - ( )."
        )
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
    .refine(
      (val) => validServiceSlugs.includes(val),
      "Ju lutemi zgjidhni një shërbim nga lista."
    ),
  areaSqm: z
    .string()
    .optional()
    .transform((val) => (val ? normalizeText(val) : ""))
    .pipe(
      z
        .string()
        .max(40, "Sipërfaqja nuk mund të kalojë 40 karaktere.")
    ),
  description: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(10, "Ju lutemi përshkruani shkurtimisht punën (minimum 10 karaktere).")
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
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug duhet të përmbajë vetëm shkronja të vogla, numra dhe viza (-)."
    )
    .min(3, "Slug duhet të ketë minimum 3 karaktere.")
    .max(160, "Slug nuk mund të kalojë 160 karaktere."),
  category: z
    .string()
    .trim()
    .refine(
      (val) => validServiceSlugs.includes(val),
      "Zgjidhni një kategori të vlefshme shërbimi."
    ),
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
    .max(new Date().getFullYear() + 1, "Viti nuk është i vlefshëm."),
  images: z.array(projectImageSchema).max(12, "Maksimumi 12 fotografi.").default([]),
  published: z.boolean().default(false),
});

export type ProjectInput = z.infer<typeof projectSchema>;

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Shkruani një email të vlefshëm.")
    .max(160),
  password: z
    .string()
    .min(1, "Shkruani fjalëkalimin.")
    .max(200),
});
