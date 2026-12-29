import { z } from "zod";

// ────────────────────────── shared helpers ──────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .regex(EMAIL_RE, "Enter a valid email address");

export const strongPasswordField = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(200)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

const SAFE_URL_RE = /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i;

export const isSafeUrl = (value: string): boolean => SAFE_URL_RE.test(value);

const urlField = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === "" || isSafeUrl(v), {
    message: "Must be an http(s) URL or a site-relative path",
  })
  .optional()
  .nullable();

const requiredUrlField = z
  .string()
  .trim()
  .min(1, "A URL or path is required")
  .max(600)
  .refine(isSafeUrl, { message: "Must be an http(s) URL or a site-relative path" });

const dateField = z
  .string()
  .trim()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), { message: "Invalid date" })
  .optional()
  .nullable();

const slugField = z
  .string()
  .trim()
  .max(200)
  .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/, "Slug may only contain lowercase letters, numbers and hyphens")
  .optional();

const impactStatSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(80),
  note: z.string().trim().max(200).optional().nullable(),
});

const impactStatsField = z.array(impactStatSchema).max(12).optional().nullable();

const sdgIdsField = z
  .array(z.string().min(1).max(64))
  .min(1, "Select at least one SDG")
  .max(17, "A maximum of 17 SDGs can be selected");

const statusField = z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"]).optional();

const SDG_ENUM = [
  "PLANNED",
  "ONGOING",
  "COMPLETED",
] as const;
const PARTNERSHIP_TYPE_ENUM = [
  "GOVERNMENT",
  "NGO",
  "INTERNATIONAL",
  "RESEARCH",
  "PRIVATE_SECTOR",
  "UNIVERSITY",
  "OTHER",
] as const;
const ROLE_ENUM = ["SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR"] as const;

const endAfterStart = (data: {
  startDate?: string | null;
  endDate?: string | null;
  startDateRequired?: string;
}, ctx: z.RefinementCtx) => {
  const s = data.startDate ?? data.startDateRequired;
  const e = data.endDate;
  if (s && e) {
    const sd = Date.parse(s);
    const ed = Date.parse(e);
    if (!Number.isNaN(sd) && !Number.isNaN(ed) && ed < sd) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the start date" });
    }
  }
};

// ─────────────────────────── auth ───────────────────────────

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(200),
});

export const mfaCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit authenticator code"),
});

export const mfaDisableSchema = z.object({
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: strongPasswordField,
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  newPassword: strongPasswordField,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

// ───────────────────────── public forms ─────────────────────────

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailField,
  phone: z.string().trim().max(40).optional().nullable(),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(5000),
  // honeypot field — must stay empty
  website: z.string().max(0).optional(),
});

export const newsletterSchema = z.object({
  email: emailField,
  name: z.string().trim().max(120).optional().nullable(),
  website: z.string().max(0).optional(),
});

// ───────────────────────── content CRUD ─────────────────────────

export const projectSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    slug: slugField,
    summary: z.string().trim().min(10).max(2000),
    description: z.string().trim().min(10).max(50000),
    imageUrl: urlField,
    location: z.string().trim().max(200).optional().nullable(),
    department: z.string().trim().max(200).optional().nullable(),
    coordinator: z.string().trim().max(200).optional().nullable(),
    startDate: dateField,
    endDate: dateField,
    stage: z.enum(SDG_ENUM).default("PLANNED"),
    outcomes: z.string().trim().max(20000).optional().nullable(),
    impact: z.string().trim().max(20000).optional().nullable(),
    impactStats: impactStatsField,
    featured: z.boolean().optional(),
    isDemo: z.boolean().optional(),
    sdgIds: sdgIdsField,
    status: statusField,
  })
  .superRefine(endAfterStart);

export const publicationSchema = z.object({
  title: z.string().trim().min(5).max(300),
  abstract: z.string().trim().min(20).max(20000),
  journal: z.string().trim().max(200).optional().nullable(),
  publicationDate: dateField,
  pdfUrl: urlField,
  doi: z.string().trim().max(200).optional().nullable(),
  featured: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  sdgIds: sdgIdsField,
  authors: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(150),
        affiliation: z.string().trim().max(200).optional().nullable(),
      })
    )
    .min(1, "Add at least one author")
    .max(30),
  status: statusField,
});

export const newsSchema = z.object({
  title: z.string().trim().min(5).max(250),
  slug: slugField,
  excerpt: z.string().trim().min(10).max(1000),
  content: z.string().trim().min(20).max(50000),
  imageUrl: urlField,
  category: z.string().trim().max(100).optional().nullable(),
  featured: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  sdgIds: sdgIdsField,
  status: statusField,
});

export const eventSchema = z
  .object({
    title: z.string().trim().min(5).max(250),
    slug: slugField,
    description: z.string().trim().min(10).max(20000),
    location: z.string().trim().max(250).optional().nullable(),
    startDate: z.string().trim().min(1, "Start date is required").refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Invalid start date",
    }),
    endDate: dateField,
    imageUrl: urlField,
    category: z.string().trim().max(100).optional().nullable(),
    isDemo: z.boolean().optional(),
    sdgIds: sdgIdsField,
    status: statusField,
  })
  .superRefine(endAfterStart);

export const partnershipSchema = z.object({
  name: z.string().trim().min(2).max(200),
  type: z.enum(PARTNERSHIP_TYPE_ENUM),
  description: z.string().trim().min(10).max(10000),
  logoUrl: urlField,
  website: urlField,
  country: z.string().trim().max(100).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isDemo: z.boolean().optional(),
  status: statusField,
});

export const gallerySchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: slugField,
  description: z.string().trim().max(5000).optional().nullable(),
  isDemo: z.boolean().optional(),
  status: statusField,
  images: z
    .array(
      z.object({
        url: requiredUrlField,
        alt: z.string().trim().max(200).optional().nullable(),
        caption: z.string().trim().max(300).optional().nullable(),
      })
    )
    .max(60)
    .default([]),
});

export const sdgUpdateSchema = z.object({
  universityContribution: z.string().trim().max(20000).optional().nullable(),
  longDescription: z.string().trim().max(20000).optional().nullable(),
  impactStats: impactStatsField,
  isDemo: z.boolean().optional(),
});

export const rejectSchema = z.object({
  note: z.string().trim().min(3, "Provide a reason for rejection").max(2000),
});

// ───────────────────────── admin users ─────────────────────────

export const createUserSchema = z.object({
  email: emailField,
  name: z.string().trim().min(2).max(120),
  title: z.string().trim().max(150).optional().nullable(),
  role: z.enum(ROLE_ENUM),
  password: strongPasswordField,
  isActive: z.boolean().optional(),
  sdgIds: z.array(z.string().min(1)).max(17).optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().max(150).optional().nullable(),
  role: z.enum(ROLE_ENUM).optional(),
  isActive: z.boolean().optional(),
  password: strongPasswordField.optional(),
  sdgIds: z.array(z.string().min(1)).max(17).optional(),
});

// ───────────────────── messages, subscribers, settings ─────────────────────

export const messageUpdateSchema = z.object({
  status: z.enum(["NEW", "READ", "REPLIED", "ARCHIVED"]).optional(),
  adminNote: z.string().trim().max(2000).optional().nullable(),
});

export const subscriberUpdateSchema = z.object({
  isActive: z.boolean(),
});

export const settingUpdateSchema = z.object({
  value: z.custom<Record<string, unknown>>(
    (v) => typeof v === "object" && v !== null && !Array.isArray(v),
    "Setting value must be a JSON object"
  ),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type PublicationInput = z.infer<typeof publicationSchema>;
export type NewsInput = z.infer<typeof newsSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type PartnershipInput = z.infer<typeof partnershipSchema>;
export type GalleryInput = z.infer<typeof gallerySchema>;
export type SdgUpdateInput = z.infer<typeof sdgUpdateSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
