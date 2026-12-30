"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadSingleFile = void 0;
const multer_1 = __importDefault(require("multer"));
const env_1 = require("../config/env");
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: Math.max(env_1.config.maxImageBytes, env_1.config.maxPdfBytes),
        files: 1,
        fields: 20,
        fieldSize: 1024 * 32,
    },
});
/** Accepts a single multipart file under the field name `file`. */
exports.uploadSingleFile = upload.single("file");
//# sourceMappingURL=upload.js.map