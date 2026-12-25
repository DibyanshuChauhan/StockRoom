import { pool } from "../db/pool.js";

export async function listCategories() {
  const result = await pool.query(
    "SELECT id, name FROM categories ORDER BY name",
  );
  return result.rows;
}
