import fs from "fs";
import { createApp } from "./app";
import { config } from "./config/env";
import { prisma } from "./config/prisma";

fs.mkdirSync(config.uploadDir, { recursive: true });

const app = createApp();

const server = app.listen(config.PORT, () => {
  console.log(
    `[server] ACU SDG API listening on http://localhost:${config.PORT} (${config.NODE_ENV})`
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n[server] ${signal} received — shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => undefined);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
