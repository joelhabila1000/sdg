"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const app_1 = require("./app");
const env_1 = require("./config/env");
const prisma_1 = require("./config/prisma");
fs_1.default.mkdirSync(env_1.config.uploadDir, { recursive: true });
const app = (0, app_1.createApp)();
const server = app.listen(env_1.config.PORT, () => {
    console.log(`[server] ACU SDG API listening on http://localhost:${env_1.config.PORT} (${env_1.config.NODE_ENV})`);
});
async function shutdown(signal) {
    console.log(`\n[server] ${signal} received — shutting down gracefully...`);
    server.close(async () => {
        await prisma_1.prisma.$disconnect().catch(() => undefined);
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
//# sourceMappingURL=index.js.map