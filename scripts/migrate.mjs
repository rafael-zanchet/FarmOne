import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { getPostgresPool } from "../lib/postgres.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(projectRoot, process.env.NODE_ENV !== "production");

const migrationPaths = [
  "db/migrations/001_users_and_sessions.sql",
  "db/migrations/002_access_profiles.sql",
  "db/migrations/003_financial_transactions.sql",
  "db/migrations/004_financial_counterparties.sql",
  "db/migrations/005_financial_catalogs.sql",
  "db/migrations/006_financial_document_number.sql",
  "db/migrations/007_financial_audit.sql",
  "db/migrations/008_financial_transaction_status.sql",
  "db/migrations/009_financial_counterparty_details.sql",
];
const pool = getPostgresPool();
const client = await pool.connect();

try {
  await client.query("BEGIN");
  for (const path of migrationPaths) {
    const migration = await readFile(resolve(projectRoot, path), "utf8");
    await client.query(migration);
  }
  await client.query("COMMIT");
  console.info("Application tables are ready.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Failed to run database migrations:", error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
