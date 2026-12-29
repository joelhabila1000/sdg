import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { uploadLimiter } from "../middleware/rateLimit";
import { uploadSingleFile } from "../middleware/upload";
import { validate } from "../middleware/validate";
import {
  createUserSchema,
  eventSchema,
  gallerySchema,
  messageUpdateSchema,
  newsSchema,
  partnershipSchema,
  projectSchema,
  publicationSchema,
  rejectSchema,
  sdgUpdateSchema,
  settingUpdateSchema,
  subscriberUpdateSchema,
  updateUserSchema,
} from "../validators/schemas";

import * as overview from "../controllers/admin/overviewController";
import * as sdgAdmin from "../controllers/admin/sdgAdminController";
import * as projects from "../controllers/admin/contentController";
import * as misc from "../controllers/admin/miscContentController";
import * as workflow from "../controllers/admin/workflowController";
import * as media from "../controllers/admin/mediaController";
import * as inbox from "../controllers/admin/settingsAndInboxController";
import * as users from "../controllers/admin/userController";
import * as settings from "../controllers/admin/settingsController";

export const adminRouter = Router();

// Every admin endpoint requires an authenticated session.
adminRouter.use(requireAuth);

const ALL_STAFF = requireRole("SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR");
const CONTENT_STAFF = requireRole("SUPER_ADMIN", "ADMIN", "EDITOR");
const ADMIN_ONLY = requireRole("SUPER_ADMIN", "ADMIN");
const SUPER_ADMIN_ONLY = requireRole("SUPER_ADMIN");

// ───────────────────────────── overview ─────────────────────────────
adminRouter.get("/overview", overview.getOverview);

// ─────────────────────────────── sdgs ───────────────────────────────
adminRouter.get("/sdgs", ALL_STAFF, sdgAdmin.listAdminSdgs);
adminRouter.get("/sdgs/:id", ALL_STAFF, sdgAdmin.getAdminSdg);
adminRouter.patch("/sdgs/:id", ALL_STAFF, validate(sdgUpdateSchema), sdgAdmin.updateSdg);

// ───────────────────────────── projects ─────────────────────────────
adminRouter.get("/projects", ALL_STAFF, projects.listAdminProjects);
adminRouter.post("/projects", ALL_STAFF, validate(projectSchema), projects.createProject);
adminRouter.get("/projects/:id", ALL_STAFF, projects.getAdminProject);
adminRouter.patch("/projects/:id", ALL_STAFF, validate(projectSchema), projects.updateProject);
adminRouter.delete("/projects/:id", ADMIN_ONLY, projects.deleteProject);

// ─────────────────────────── publications ───────────────────────────
adminRouter.get("/publications", ALL_STAFF, projects.listAdminPublications);
adminRouter.post("/publications", ALL_STAFF, validate(publicationSchema), projects.createPublication);
adminRouter.get("/publications/:id", ALL_STAFF, projects.getAdminPublication);
adminRouter.patch("/publications/:id", ALL_STAFF, validate(publicationSchema), projects.updatePublication);
adminRouter.delete("/publications/:id", ADMIN_ONLY, projects.deletePublication);

// ─────────────────────────────── news ───────────────────────────────
adminRouter.get("/news", ALL_STAFF, projects.listAdminNews);
adminRouter.post("/news", ALL_STAFF, validate(newsSchema), projects.createNews);
adminRouter.get("/news/:id", ALL_STAFF, projects.getAdminNews);
adminRouter.patch("/news/:id", ALL_STAFF, validate(newsSchema), projects.updateNews);
adminRouter.delete("/news/:id", ADMIN_ONLY, projects.deleteNews);

// ─────────────────────────────── events ─────────────────────────────
adminRouter.get("/events", ALL_STAFF, projects.listAdminEvents);
adminRouter.post("/events", ALL_STAFF, validate(eventSchema), projects.createEvent);
adminRouter.get("/events/:id", ALL_STAFF, projects.getAdminEvent);
adminRouter.patch("/events/:id", ALL_STAFF, validate(eventSchema), projects.updateEvent);
adminRouter.delete("/events/:id", ADMIN_ONLY, projects.deleteEvent);

// ──────────────────────────── partnerships ────────────────────────────
adminRouter.get("/partnerships", CONTENT_STAFF, misc.listAdminPartnerships);
adminRouter.post("/partnerships", CONTENT_STAFF, validate(partnershipSchema), misc.createPartnership);
adminRouter.get("/partnerships/:id", CONTENT_STAFF, misc.getAdminPartnership);
adminRouter.patch("/partnerships/:id", CONTENT_STAFF, validate(partnershipSchema), misc.updatePartnership);
adminRouter.delete("/partnerships/:id", ADMIN_ONLY, misc.deletePartnership);

// ────────────────────────────── galleries ──────────────────────────────
adminRouter.get("/galleries", CONTENT_STAFF, misc.listAdminGalleries);
adminRouter.post("/galleries", CONTENT_STAFF, validate(gallerySchema), misc.createGallery);
adminRouter.get("/galleries/:id", CONTENT_STAFF, misc.getAdminGallery);
adminRouter.patch("/galleries/:id", CONTENT_STAFF, validate(gallerySchema), misc.updateGallery);
adminRouter.delete("/galleries/:id", ADMIN_ONLY, misc.deleteGallery);

// ─────────────────────── approval workflow actions ───────────────────────
adminRouter.post("/workflow/:resource/:id/submit", ALL_STAFF, workflow.submitForReview);
adminRouter.post("/workflow/:resource/:id/approve", ADMIN_ONLY, workflow.approveContent);
adminRouter.post(
  "/workflow/:resource/:id/reject",
  ADMIN_ONLY,
  validate(rejectSchema),
  workflow.rejectContent
);

// ──────────────────────────────── media ────────────────────────────────
adminRouter.get("/media", ALL_STAFF, media.listMedia);
adminRouter.post(
  "/media",
  ALL_STAFF,
  uploadLimiter,
  uploadSingleFile,
  media.uploadMedia
);
adminRouter.delete("/media/:id", ADMIN_ONLY, media.deleteMedia);

// ─────────────────────── messages & subscribers ───────────────────────
adminRouter.get("/messages", ADMIN_ONLY, inbox.listMessages);
adminRouter.get("/messages/:id", ADMIN_ONLY, inbox.getMessage);
adminRouter.patch(
  "/messages/:id",
  ADMIN_ONLY,
  validate(messageUpdateSchema),
  inbox.updateMessage
);
adminRouter.delete("/messages/:id", ADMIN_ONLY, inbox.deleteMessage);

adminRouter.get("/subscribers", ADMIN_ONLY, inbox.listSubscribers);
adminRouter.patch(
  "/subscribers/:id",
  ADMIN_ONLY,
  validate(subscriberUpdateSchema),
  inbox.updateSubscriber
);
adminRouter.delete("/subscribers/:id", ADMIN_ONLY, inbox.deleteSubscriber);

// ──────────────────────────────── users ────────────────────────────────
adminRouter.get("/users", SUPER_ADMIN_ONLY, users.listUsers);
adminRouter.post("/users", SUPER_ADMIN_ONLY, validate(createUserSchema), users.createUser);
adminRouter.get("/users/:id", SUPER_ADMIN_ONLY, users.getUser);
adminRouter.patch("/users/:id", SUPER_ADMIN_ONLY, validate(updateUserSchema), users.updateUser);
adminRouter.delete("/users/:id", SUPER_ADMIN_ONLY, users.deleteUser);

// ────────────────────────── settings & audit ──────────────────────────
adminRouter.get("/settings", SUPER_ADMIN_ONLY, settings.getAdminSettings);
adminRouter.put(
  "/settings/:key",
  SUPER_ADMIN_ONLY,
  validate(settingUpdateSchema),
  settings.updateSetting
);

adminRouter.get("/activity-logs", ADMIN_ONLY, settings.listActivityLogs);
adminRouter.get("/activity-logs/meta", ADMIN_ONLY, settings.getLogMeta);
