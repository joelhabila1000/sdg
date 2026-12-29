import path from "path";
import fs from "fs";
import EmbeddedPostgres from "embedded-postgres";

const dataDir = path.resolve(__dirname, "..", ".pgdata");
const port = Number(process.env.PG_PORT ?? 5432);
const dbName = process.env.PG_DB ?? "acu_sdg";

async function main() {
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port,
    persistent: true,
    autoRehydrateSymlinks: true,
  });

  const initialised = fs.existsSync(path.join(dataDir, "PG_VERSION"));
  if (!initialised) {
    console.log("[db] Initialising embedded PostgreSQL cluster in", dataDir);
    await pg.initialise();
  }

  await pg.start();
  console.log(`[db] PostgreSQL listening on localhost:${port}`);

  const client = pg.getPgClient("postgres");
  await client.connect();
  try {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    if ((existing.rowCount ?? 0) === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`[db] Created database "${dbName}"`);
    }
  } finally {
    await client.end();
  }

  console.log(
    `[db] Ready: postgresql://postgres:postgres@localhost:${port}/${dbName}`
  );
  console.log("[db] Press Ctrl+C to stop.");

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    console.log("\n[db] Stopping PostgreSQL...");
    try {
      await pg.stop();
    } catch (err) {
      console.error("[db] Error stopping:", err);
    }
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[db] Failed to start embedded PostgreSQL:", err);
  process.exit(1);
});
