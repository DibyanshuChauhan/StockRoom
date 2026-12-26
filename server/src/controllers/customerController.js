import { pool } from "../db/pool.js";
import { z } from "zod";

const customerQuerySchema = z
  .object({
    search: z.string().trim().max(200).default(""),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export async function getCustomers(req, res) {
  const { search, limit, offset } = customerQuerySchema.parse(req.query);
  const values = search ? [`%${search}%`] : [];
  const where = search ? "WHERE name ILIKE $1 OR email ILIKE $1" : "";
  const [count, result] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total FROM customers ${where}`,
      values,
    ),
    pool.query(
      `SELECT id, name, email, city FROM customers ${where} ORDER BY name, id LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    ),
  ]);
  res.json({ data: result.rows, total: count.rows[0].total, limit, offset });
}
