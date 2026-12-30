"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingUpdateSchema = exports.subscriberUpdateSchema = exports.messageUpdateSchema = exports.updateUserSchema = exports.createUserSchema = exports.rejectSchema = exports.sdgUpdateSchema = exports.gallerySchema = exports.partnershipSchema = exports.eventSchema = exports.newsSchema = exports.publicationSchema = exports.projectSchema = exports.newsletterSchema = exports.contactSchema = exports.updateProfileSchema = exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.changePasswordSchema = exports.mfaDisableSchema = exports.mfaCodeSchema = exports.loginSchema = exports.isSafeUrl = exports.strongPasswordField = exports.emailField = void 0;
const zod_1 = require("zod");
// ────────────────────────── shared helpers ──────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
exports.emailField = zod_1.z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .regex(EMAIL_RE, "Enter a valid email address");
exports.strongPasswordField = zod_1.z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number");
const SAFE_URL_RE = /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i;
const isSafeUrl = (value) => SAFE_URL_RE.test(value);
exports.isSafeUrl = isSafeUrl;
const urlField = zod_1.z
    .string()
    .trim()
    .max(600)
    .refine((v) => v === "" || (0, exports.isSafeUrl)(v), {
    message: "Must be an http(s) URL or a site-relative path",
})
    .optional()
    .nullable();
const requiredUrlField = zod_1.z
    .string()
    .trim()
    .min(1, "A URL or path is required")
    .max(600)
    .refine(exports.isSafeUrl, { message: "Must be an http(s) URL or a site-relative path" });
const dateField = zod_1.z
    .string()
    .trim()
    .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), { message: "Invalid date" })
    .optional()
    .nullable();
const slugField = zod_1.z
    .string()
    .trim()
    .max(200)
    .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/, "Slug may only contain lowercase letters, numbers and hyphens")
    .optional();
const impactStatSchema = zod_1.z.object({
    label: zod_1.z.string().trim().min(1).max(80),
    value: zod_1.z.string().trim().min(1).max(80),
    note: zod_1.z.string().trim().max(200).optional().nullable(),
});
const impactStatsField = zod_1.z.array(impactStatSchema).max(12).optional().nullable();
const sdgIdsField = zod_1.z
    .array(zod_1.z.string().min(1).max(64))
    .min(1, "Select at least one SDG")
    .max(17, "A maximum of 17 SDGs can be selected");
const statusField = zod_1.z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"]).optional();
const SDG_ENUM = [
    "PLANNED",
    "ONGOING",
    "COMPLETED",
];
const PARTNERSHIP_TYPE_ENUM = [
    "GOVERNMENT",
    "NGO",
    "INTERNATIONAL",
    "RESEARCH",
    "PRIVATE_SECTOR",
    "UNIVERSITY",
    "OTHER",
];
const ROLE_ENUM = ["SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR"];
const endAfterStart = (data, ctx) => {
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
exports.loginSchema = zod_1.z.object({
    email: exports.emailField,
    password: zod_1.z.string().min(1, "Password is required").max(200),
});
exports.mfaCodeSchema = zod_1.z.object({
    code: zod_1.z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit authenticator code"),
});
exports.mfaDisableSchema = zod_1.z.object({
    password: zod_1.z.string().min(1).max(200),
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1).max(200),
    newPassword: exports.strongPasswordField,
});
exports.forgotPasswordSchema = zod_1.z.object({
    email: exports.emailField,
});
exports.resetPasswordSchema = zod_1.z.object({
    token: zod_1.z.string().trim().min(20).max(200),
    newPassword: exports.strongPasswordField,
});
exports.updateProfileSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(120),
});
// ───────────────────────── public forms ─────────────────────────
exports.contactSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(120),
    email: exports.emailField,
    phone: zod_1.z.string().trim().max(40).optional().nullable(),
    subject: zod_1.z.string().trim().min(3).max(200),
    message: zod_1.z.string().trim().min(10).max(5000),
    // honeypot field — must stay empty
    website: zod_1.z.string().max(0).optional(),
});
exports.newsletterSchema = zod_1.z.object({
    email: exports.emailField,
    name: zod_1.z.string().trim().max(120).optional().nullable(),
    website: zod_1.z.string().max(0).optional(),
});
// ───────────────────────── content CRUD ─────────────────────────
exports.projectSchema = zod_1.z
    .object({
    title: zod_1.z.string().trim().min(3).max(200),
    slug: slugField,
    summary: zod_1.z.string().trim().min(10).max(2000),
    description: zod_1.z.string().trim().min(10).max(50000),
    imageUrl: urlField,
    location: zod_1.z.string().trim().max(200).optional().nullable(),
    department: zod_1.z.string().trim().max(200).optional().nullable(),
    coordinator: zod_1.z.string().trim().max(200).optional().nullable(),
    startDate: dateField,
    endDate: dateField,
    stage: zod_1.z.enum(SDG_ENUM).default("PLANNED"),
    outcomes: zod_1.z.string().trim().max(20000).optional().nullable(),
    impact: zod_1.z.string().trim().max(20000).optional().nullable(),
    impactStats: impactStatsField,
    featured: zod_1.z.boolean().optional(),
    isDemo: zod_1.z.boolean().optional(),
    sdgIds: sdgIdsField,
    status: statusField,
})
    .superRefine(endAfterStart);
exports.publicationSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(5).max(300),
    abstract: zod_1.z.string().trim().min(20).max(20000),
    journal: zod_1.z.string().trim().max(200).optional().nullable(),
    publicationDate: dateField,
    pdfUrl: urlField,
    doi: zod_1.z.string().trim().max(200).optional().nullable(),
    featured: zod_1.z.boolean().optional(),
    isDemo: zod_1.z.boolean().optional(),
    sdgIds: sdgIdsField,
    authors: zod_1.z
        .array(zod_1.z.object({
        name: zod_1.z.string().trim().min(2).max(150),
        affiliation: zod_1.z.string().trim().max(200).optional().nullable(),
    }))
        .min(1, "Add at least one author")
        .max(30),
    status: statusField,
});
exports.newsSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(5).max(250),
    slug: slugField,
    excerpt: zod_1.z.string().trim().min(10).max(1000),
    content: zod_1.z.string().trim().min(20).max(50000),
    imageUrl: urlField,
    category: zod_1.z.string().trim().max(100).optional().nullable(),
    featured: zod_1.z.boolean().optional(),
    isDemo: zod_1.z.boolean().optional(),
    sdgIds: sdgIdsField,
    status: statusField,
});
exports.eventSchema = zod_1.z
    .object({
    title: zod_1.z.string().trim().min(5).max(250),
    slug: slugField,
    description: zod_1.z.string().trim().min(10).max(20000),
    location: zod_1.z.string().trim().max(250).optional().nullable(),
    startDate: zod_1.z.string().trim().min(1, "Start date is required").refine((v) => !Number.isNaN(Date.parse(v)), {
        message: "Invalid start date",
    }),
    endDate: dateField,
    imageUrl: urlField,
    category: zod_1.z.string().trim().max(100).optional().nullable(),
    isDemo: zod_1.z.boolean().optional(),
    sdgIds: sdgIdsField,
    status: statusField,
})
    .superRefine(endAfterStart);
exports.partnershipSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(200),
    type: zod_1.z.enum(PARTNERSHIP_TYPE_ENUM),
    description: zod_1.z.string().trim().min(10).max(10000),
    logoUrl: urlField,
    website: urlField,
    country: zod_1.z.string().trim().max(100).optional().nullable(),
    sortOrder: zod_1.z.coerce.number().int().min(0).max(999).optional(),
    isDemo: zod_1.z.boolean().optional(),
    status: statusField,
});
exports.gallerySchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(3).max(200),
    slug: slugField,
    description: zod_1.z.string().trim().max(5000).optional().nullable(),
    isDemo: zod_1.z.boolean().optional(),
    status: statusField,
    images: zod_1.z
        .array(zod_1.z.object({
        url: requiredUrlField,
        alt: zod_1.z.string().trim().max(200).optional().nullable(),
        caption: zod_1.z.string().trim().max(300).optional().nullable(),
    }))
        .max(60)
        .default([]),
});
exports.sdgUpdateSchema = zod_1.z.object({
    universityContribution: zod_1.z.string().trim().max(20000).optional().nullable(),
    longDescription: zod_1.z.string().trim().max(20000).optional().nullable(),
    impactStats: impactStatsField,
    isDemo: zod_1.z.boolean().optional(),
});
exports.rejectSchema = zod_1.z.object({
    note: zod_1.z.string().trim().min(3, "Provide a reason for rejection").max(2000),
});
// ───────────────────────── admin users ─────────────────────────
exports.createUserSchema = zod_1.z.object({
    email: exports.emailField,
    name: zod_1.z.string().trim().min(2).max(120),
    title: zod_1.z.string().trim().max(150).optional().nullable(),
    role: zod_1.z.enum(ROLE_ENUM),
    password: exports.strongPasswordField,
    isActive: zod_1.z.boolean().optional(),
    sdgIds: zod_1.z.array(zod_1.z.string().min(1)).max(17).optional(),
});
exports.updateUserSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(120).optional(),
    title: zod_1.z.string().trim().max(150).optional().nullable(),
    role: zod_1.z.enum(ROLE_ENUM).optional(),
    isActive: zod_1.z.boolean().optional(),
    password: exports.strongPasswordField.optional(),
    sdgIds: zod_1.z.array(zod_1.z.string().min(1)).max(17).optional(),
});
// ───────────────────── messages, subscribers, settings ─────────────────────
exports.messageUpdateSchema = zod_1.z.object({
    status: zod_1.z.enum(["NEW", "READ", "REPLIED", "ARCHIVED"]).optional(),
    adminNote: zod_1.z.string().trim().max(2000).optional().nullable(),
});
exports.subscriberUpdateSchema = zod_1.z.object({
    isActive: zod_1.z.boolean(),
});
exports.settingUpdateSchema = zod_1.z.object({
    value: zod_1.z.custom((v) => typeof v === "object" && v !== null && !Array.isArray(v), "Setting value must be a JSON object"),
});
//# sourceMappingURL=schemas.js.map