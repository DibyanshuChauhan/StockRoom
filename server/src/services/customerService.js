import { pool } from "../db/pool.js";

export async function listCustomers() {
  const result = await pool.query(
    "SELECT id, name, email, city FROM customers ORDER BY name, id",
  );
  return result.rows;
}
