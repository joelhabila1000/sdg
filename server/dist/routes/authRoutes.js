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
exports.authRouter = void 0;
const express_1 = require("express");
const auth = __importStar(require("../controllers/authController"));
const auth_1 = require("../middleware/auth");
const validate_1 = require("../middleware/validate");
const rateLimit_1 = require("../middleware/rateLimit");
const schemas_1 = require("../validators/schemas");
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post("/login", rateLimit_1.loginLimiter, (0, validate_1.validate)(schemas_1.loginSchema), auth.login);
exports.authRouter.post("/mfa/verify", rateLimit_1.loginLimiter, (0, validate_1.validate)(schemas_1.mfaCodeSchema), auth.verifyMfaLogin);
exports.authRouter.post("/logout", auth.logout);
exports.authRouter.get("/me", auth.me);
exports.authRouter.patch("/profile", auth_1.requireAuth, (0, validate_1.validate)(schemas_1.updateProfileSchema), auth.updateProfile);
exports.authRouter.post("/change-password", auth_1.requireAuth, (0, validate_1.validate)(schemas_1.changePasswordSchema), auth.changePassword);
exports.authRouter.post("/forgot-password", rateLimit_1.passwordResetLimiter, (0, validate_1.validate)(schemas_1.forgotPasswordSchema), auth.forgotPassword);
exports.authRouter.post("/reset-password", rateLimit_1.passwordResetLimiter, (0, validate_1.validate)(schemas_1.resetPasswordSchema), auth.resetPassword);
exports.authRouter.post("/mfa/setup", auth_1.requireAuth, auth.mfaSetup);
exports.authRouter.post("/mfa/enable", auth_1.requireAuth, (0, validate_1.validate)(schemas_1.mfaCodeSchema), auth.mfaEnable);
exports.authRouter.post("/mfa/disable", auth_1.requireAuth, (0, validate_1.validate)(schemas_1.mfaDisableSchema), auth.mfaDisable);
//# sourceMappingURL=authRoutes.js.map