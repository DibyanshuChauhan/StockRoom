import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Resolve .env relative to this file so startup works from either the server
// directory or the repository root. Existing process environment wins.
dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const poolMax = Number.parseInt(process.env.DB_POOL_MAX ?? "10", 10);
if (!Number.isInteger(poolMax) || poolMax < 1) {
  throw new Error("DB_POOL_MAX must be a positive integer");
}

export const databaseConfig = {
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.PGHOST ?? "localhost",
        port: Number.parseInt(process.env.PGPORT ?? "5432", 10),
        database: process.env.PGDATABASE ?? "stockroom",
        user: process.env.PGUSER ?? "postgres",
        ...(process.env.PGPASSWORD ? { password: process.env.PGPASSWORD } : {}),
      }),
  max: poolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  keepAlive: true,
};
