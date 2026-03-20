import { Pool } from "pg";
import fs from "fs";
import path from "path";

const pool = new Pool({
  host: process.env.POSTGRES_HOST || "localhost",
  port: parseInt(process.env.POSTGRES_PORT || "5432"),
  user: process.env.POSTGRES_USER || "postgres",
  password: process.env.POSTGRES_PASSWORD || "postgres",
  database: process.env.POSTGRES_DB || "zkrollup",
});

export async function runMigrations() {
  const client = await pool.connect();
  try {
    const migrationPath = path.join(
      __dirname,
      "../migrations/001_initial_schema.sql",
    );
    const sql = fs.readFileSync(migrationPath, "utf-8");
    await client.query(sql);
    console.log("Migrations ran successfully");
  } catch (err) {
    console.error("Migration error:", err);
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
