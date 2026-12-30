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
exports.publicRouter = void 0;
const express_1 = require("express");
const publicController = __importStar(require("../controllers/publicController"));
const validate_1 = require("../middleware/validate");
const rateLimit_1 = require("../middleware/rateLimit");
const schemas_1 = require("../validators/schemas");
exports.publicRouter = (0, express_1.Router)();
exports.publicRouter.get("/site", publicController.getSite);
exports.publicRouter.get("/home", publicController.getHome);
exports.publicRouter.get("/sdgs", publicController.listSdgs);
exports.publicRouter.get("/sdgs/:slug", publicController.getSdgDetail);
exports.publicRouter.get("/projects", publicController.listProjects);
exports.publicRouter.get("/projects/:slug", publicController.getProject);
exports.publicRouter.get("/publications", publicController.listPublications);
exports.publicRouter.get("/publications/:id", publicController.getPublication);
exports.publicRouter.get("/news", publicController.listNews);
exports.publicRouter.get("/news/:slug", publicController.getNewsArticle);
exports.publicRouter.get("/events", publicController.listEvents);
exports.publicRouter.get("/events/:slug", publicController.getEvent);
exports.publicRouter.get("/partnerships", publicController.listPartnerships);
exports.publicRouter.get("/galleries", publicController.listGalleries);
exports.publicRouter.get("/galleries/:slug", publicController.getGallery);
exports.publicRouter.get("/search", publicController.globalSearch);
exports.publicRouter.post("/contact", rateLimit_1.formLimiter, (0, validate_1.validate)(schemas_1.contactSchema), publicController.submitContact);
exports.publicRouter.post("/newsletter", rateLimit_1.formLimiter, (0, validate_1.validate)(schemas_1.newsletterSchema), publicController.subscribeNewsletter);
//# sourceMappingURL=publicRoutes.js.map