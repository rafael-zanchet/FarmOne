import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { getPostgresPool } from "../lib/postgres.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(projectRoot, process.env.NODE_ENV !== "production");

const migrationPath = resolve(
  projectRoot,
  "db/migrations/001_users_and_sessions.sql",
);
const migration = await readFile(migrationPath, "utf8");
const pool = getPostgresPool();
const client = await pool.connect();

try {
  await client.query("BEGIN");
  await client.query(migration);
  await client.query("COMMIT");
  console.info("User tables are ready.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Failed to create user tables:", error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
