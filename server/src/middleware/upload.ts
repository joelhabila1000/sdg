import multer from "multer";
import { config } from "../config/env";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(config.maxImageBytes, config.maxPdfBytes),
    files: 1,
    fields: 20,
    fieldSize: 1024 * 32,
  },
});

/** Accepts a single multipart file under the field name `file`. */
export const uploadSingleFile = upload.single("file");
