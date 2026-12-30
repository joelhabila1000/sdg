"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimit_1 = require("../middleware/rateLimit");
const upload_1 = require("../middleware/upload");
const validate_1 = require("../middleware/validate");
const schemas_1 = require("../validators/schemas");
const overview = __importStar(require("../controllers/admin/overviewController"));
const sdgAdmin = __importStar(require("../controllers/admin/sdgAdminController"));
const projects = __importStar(require("../controllers/admin/contentController"));
const misc = __importStar(require("../controllers/admin/miscContentController"));
const workflow = __importStar(require("../controllers/admin/workflowController"));
const media = __importStar(require("../controllers/admin/mediaController"));
const inbox = __importStar(require("../controllers/admin/settingsAndInboxController"));
const users = __importStar(require("../controllers/admin/userController"));
const settings = __importStar(require("../controllers/admin/settingsController"));
exports.adminRouter = (0, express_1.Router)();
// Every admin endpoint requires an authenticated session.
exports.adminRouter.use(auth_1.requireAuth);
const ALL_STAFF = (0, auth_1.requireRole)("SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR");
const CONTENT_STAFF = (0, auth_1.requireRole)("SUPER_ADMIN", "ADMIN", "EDITOR");
const ADMIN_ONLY = (0, auth_1.requireRole)("SUPER_ADMIN", "ADMIN");
const SUPER_ADMIN_ONLY = (0, auth_1.requireRole)("SUPER_ADMIN");
// ───────────────────────────── overview ─────────────────────────────
exports.adminRouter.get("/overview", overview.getOverview);
// ─────────────────────────────── sdgs ───────────────────────────────
exports.adminRouter.get("/sdgs", ALL_STAFF, sdgAdmin.listAdminSdgs);
exports.adminRouter.get("/sdgs/:id", ALL_STAFF, sdgAdmin.getAdminSdg);
exports.adminRouter.patch("/sdgs/:id", ALL_STAFF, (0, validate_1.validate)(schemas_1.sdgUpdateSchema), sdgAdmin.updateSdg);
// ───────────────────────────── projects ─────────────────────────────
exports.adminRouter.get("/projects", ALL_STAFF, projects.listAdminProjects);
exports.adminRouter.post("/projects", ALL_STAFF, (0, validate_1.validate)(schemas_1.projectSchema), projects.createProject);
exports.adminRouter.get("/projects/:id", ALL_STAFF, projects.getAdminProject);
exports.adminRouter.patch("/projects/:id", ALL_STAFF, (0, validate_1.validate)(schemas_1.projectSchema), projects.updateProject);
exports.adminRouter.delete("/projects/:id", ADMIN_ONLY, projects.deleteProject);
// ─────────────────────────── publications ───────────────────────────
exports.adminRouter.get("/publications", ALL_STAFF, projects.listAdminPublications);
exports.adminRouter.post("/publications", ALL_STAFF, (0, validate_1.validate)(schemas_1.publicationSchema), projects.createPublication);
exports.adminRouter.get("/publications/:id", ALL_STAFF, projects.getAdminPublication);
exports.adminRouter.patch("/publications/:id", ALL_STAFF, (0, validate_1.validate)(schemas_1.publicationSchema), projects.updatePublication);
exports.adminRouter.delete("/publications/:id", ADMIN_ONLY, projects.deletePublication);
// ─────────────────────────────── news ───────────────────────────────
exports.adminRouter.get("/news", ALL_STAFF, projects.listAdminNews);
exports.adminRouter.post("/news", ALL_STAFF, (0, validate_1.validate)(schemas_1.newsSchema), projects.createNews);
exports.adminRouter.get("/news/:id", ALL_STAFF, projects.getAdminNews);
exports.adminRouter.patch("/news/:id", ALL_STAFF, (0, validate_1.validate)(schemas_1.newsSchema), projects.updateNews);
exports.adminRouter.delete("/news/:id", ADMIN_ONLY, projects.deleteNews);
// ─────────────────────────────── events ─────────────────────────────
exports.adminRouter.get("/events", ALL_STAFF, projects.listAdminEvents);
exports.adminRouter.post("/events", ALL_STAFF, (0, validate_1.validate)(schemas_1.eventSchema), projects.createEvent);
exports.adminRouter.get("/events/:id", ALL_STAFF, projects.getAdminEvent);
exports.adminRouter.patch("/events/:id", ALL_STAFF, (0, validate_1.validate)(schemas_1.eventSchema), projects.updateEvent);
exports.adminRouter.delete("/events/:id", ADMIN_ONLY, projects.deleteEvent);
// ──────────────────────────── partnerships ────────────────────────────
exports.adminRouter.get("/partnerships", CONTENT_STAFF, misc.listAdminPartnerships);
exports.adminRouter.post("/partnerships", CONTENT_STAFF, (0, validate_1.validate)(schemas_1.partnershipSchema), misc.createPartnership);
exports.adminRouter.get("/partnerships/:id", CONTENT_STAFF, misc.getAdminPartnership);
exports.adminRouter.patch("/partnerships/:id", CONTENT_STAFF, (0, validate_1.validate)(schemas_1.partnershipSchema), misc.updatePartnership);
exports.adminRouter.delete("/partnerships/:id", ADMIN_ONLY, misc.deletePartnership);
// ────────────────────────────── galleries ──────────────────────────────
exports.adminRouter.get("/galleries", CONTENT_STAFF, misc.listAdminGalleries);
exports.adminRouter.post("/galleries", CONTENT_STAFF, (0, validate_1.validate)(schemas_1.gallerySchema), misc.createGallery);
exports.adminRouter.get("/galleries/:id", CONTENT_STAFF, misc.getAdminGallery);
exports.adminRouter.patch("/galleries/:id", CONTENT_STAFF, (0, validate_1.validate)(schemas_1.gallerySchema), misc.updateGallery);
exports.adminRouter.delete("/galleries/:id", ADMIN_ONLY, misc.deleteGallery);
// ─────────────────────── approval workflow actions ───────────────────────
exports.adminRouter.post("/workflow/:resource/:id/submit", ALL_STAFF, workflow.submitForReview);
exports.adminRouter.post("/workflow/:resource/:id/approve", ADMIN_ONLY, workflow.approveContent);
exports.adminRouter.post("/workflow/:resource/:id/reject", ADMIN_ONLY, (0, validate_1.validate)(schemas_1.rejectSchema), workflow.rejectContent);
// ──────────────────────────────── media ────────────────────────────────
exports.adminRouter.get("/media", ALL_STAFF, media.listMedia);
exports.adminRouter.post("/media", ALL_STAFF, rateLimit_1.uploadLimiter, upload_1.uploadSingleFile, media.uploadMedia);
exports.adminRouter.delete("/media/:id", ADMIN_ONLY, media.deleteMedia);
// ─────────────────────── messages & subscribers ───────────────────────
exports.adminRouter.get("/messages", ADMIN_ONLY, inbox.listMessages);
exports.adminRouter.get("/messages/:id", ADMIN_ONLY, inbox.getMessage);
exports.adminRouter.patch("/messages/:id", ADMIN_ONLY, (0, validate_1.validate)(schemas_1.messageUpdateSchema), inbox.updateMessage);
exports.adminRouter.delete("/messages/:id", ADMIN_ONLY, inbox.deleteMessage);
exports.adminRouter.get("/subscribers", ADMIN_ONLY, inbox.listSubscribers);
exports.adminRouter.patch("/subscribers/:id", ADMIN_ONLY, (0, validate_1.validate)(schemas_1.subscriberUpdateSchema), inbox.updateSubscriber);
exports.adminRouter.delete("/subscribers/:id", ADMIN_ONLY, inbox.deleteSubscriber);
// ──────────────────────────────── users ────────────────────────────────
exports.adminRouter.get("/users", SUPER_ADMIN_ONLY, users.listUsers);
exports.adminRouter.post("/users", SUPER_ADMIN_ONLY, (0, validate_1.validate)(schemas_1.createUserSchema), users.createUser);
exports.adminRouter.get("/users/:id", SUPER_ADMIN_ONLY, users.getUser);
exports.adminRouter.patch("/users/:id", SUPER_ADMIN_ONLY, (0, validate_1.validate)(schemas_1.updateUserSchema), users.updateUser);
exports.adminRouter.delete("/users/:id", SUPER_ADMIN_ONLY, users.deleteUser);
// ────────────────────────── settings & audit ──────────────────────────
exports.adminRouter.get("/settings", SUPER_ADMIN_ONLY, settings.getAdminSettings);
exports.adminRouter.put("/settings/:key", SUPER_ADMIN_ONLY, (0, validate_1.validate)(schemas_1.settingUpdateSchema), settings.updateSetting);
exports.adminRouter.get("/activity-logs", ADMIN_ONLY, settings.listActivityLogs);
exports.adminRouter.get("/activity-logs/meta", ADMIN_ONLY, settings.getLogMeta);
//# sourceMappingURL=adminRoutes.js.map