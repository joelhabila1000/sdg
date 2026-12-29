import { Router } from "express";
import * as publicController from "../controllers/publicController";
import { validate } from "../middleware/validate";
import { formLimiter } from "../middleware/rateLimit";
import { contactSchema, newsletterSchema } from "../validators/schemas";

export const publicRouter = Router();

publicRouter.get("/site", publicController.getSite);
publicRouter.get("/home", publicController.getHome);

publicRouter.get("/sdgs", publicController.listSdgs);
publicRouter.get("/sdgs/:slug", publicController.getSdgDetail);

publicRouter.get("/projects", publicController.listProjects);
publicRouter.get("/projects/:slug", publicController.getProject);

publicRouter.get("/publications", publicController.listPublications);
publicRouter.get("/publications/:id", publicController.getPublication);

publicRouter.get("/news", publicController.listNews);
publicRouter.get("/news/:slug", publicController.getNewsArticle);

publicRouter.get("/events", publicController.listEvents);
publicRouter.get("/events/:slug", publicController.getEvent);

publicRouter.get("/partnerships", publicController.listPartnerships);

publicRouter.get("/galleries", publicController.listGalleries);
publicRouter.get("/galleries/:slug", publicController.getGallery);

publicRouter.get("/search", publicController.globalSearch);

publicRouter.post(
  "/contact",
  formLimiter,
  validate(contactSchema),
  publicController.submitContact
);
publicRouter.post(
  "/newsletter",
  formLimiter,
  validate(newsletterSchema),
  publicController.subscribeNewsletter
);
