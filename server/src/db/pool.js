import pg from "pg";
import { databaseConfig } from "../config/database.js";

const { Pool } = pg;
export const pool = new Pool(databaseConfig);
pool.on("error", (error) =>
  console.error("Unexpected idle PostgreSQL client error:", error.message),
);
