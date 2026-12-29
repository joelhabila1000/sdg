import { Router } from "express";
import * as auth from "../controllers/authController";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { loginLimiter, passwordResetLimiter } from "../middleware/rateLimit";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "../validators/schemas";

export const authRouter = Router();

authRouter.post("/login", loginLimiter, validate(loginSchema), auth.login);
authRouter.post("/mfa/verify", loginLimiter, validate(mfaCodeSchema), auth.verifyMfaLogin);
authRouter.post("/logout", auth.logout);
authRouter.get("/me", auth.me);

authRouter.patch("/profile", requireAuth, validate(updateProfileSchema), auth.updateProfile);
authRouter.post(
  "/change-password",
  requireAuth,
  validate(changePasswordSchema),
  auth.changePassword
);

authRouter.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  auth.forgotPassword
);
authRouter.post(
  "/reset-password",
  passwordResetLimiter,
  validate(resetPasswordSchema),
  auth.resetPassword
);

authRouter.post("/mfa/setup", requireAuth, auth.mfaSetup);
authRouter.post("/mfa/enable", requireAuth, validate(mfaCodeSchema), auth.mfaEnable);
authRouter.post("/mfa/disable", requireAuth, validate(mfaDisableSchema), auth.mfaDisable);
