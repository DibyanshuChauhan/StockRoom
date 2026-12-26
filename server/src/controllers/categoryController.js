import { pool } from "../db/pool.js";
export async function getCategories(_req, res) {
  const result = await pool.query(
    "SELECT id, name FROM categories ORDER BY name",
  );
  res.json(result.rows);
}
