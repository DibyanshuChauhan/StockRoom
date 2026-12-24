import pg from "pg";
import { databaseUrl } from "../config/database.js";

const { Pool } = pg;
export const pool = new Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
});
pool.on("error", (error) =>
    console.error("Unexpected idle PostgreSQL client error:", error.message),
);
