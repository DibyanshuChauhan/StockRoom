import { pool } from "../db/pool.js";
export async function getCustomers(_req, res) {
  const result = await pool.query(
    "SELECT id, name, email, city FROM customers ORDER BY name, id",
  );
  res.json(result.rows);
}
