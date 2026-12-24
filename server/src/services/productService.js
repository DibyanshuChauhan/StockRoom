import { pool } from "../db/pool.js";

export async function listProducts(filters) {
  const values = [];
  const clauses = [];
  if (filters.search) {
    values.push(`%${filters.search}%`);
    clauses.push(`p.name ILIKE $${values.length}`);
  }
  if (filters.categoryId) {
    values.push(filters.categoryId);
    clauses.push(`p.category_id = $${values.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM products p ${where}`,
    values,
  );
  values.push(filters.limit, filters.offset);
  const rows = await pool.query(
    `SELECT p.id, p.category_id AS "categoryId", c.name AS "categoryName", p.name, p.price, p.stock FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where} ORDER BY p.${filters.sortBy} ${filters.sortOrder.toUpperCase()}, p.id ASC LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  return {
    data: rows.rows,
    total: count.rows[0].total,
    limit: filters.limit,
    offset: filters.offset,
  };
}
export async function createProduct(product) {
  try {
    const result = await pool.query(
      'INSERT INTO products (name, category_id, price, stock) VALUES ($1, $2, $3, $4) RETURNING id, name, category_id AS "categoryId", price, stock',
      [product.name, product.categoryId ?? null, product.price, product.stock],
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      const conflict = new Error("A product with this name already exists");
      conflict.status = 409;
      throw conflict;
    }
    if (error.code === "23503") {
      const invalid = new Error("Category does not exist");
      invalid.status = 400;
      throw invalid;
    }
    throw error;
  }
}
export async function patchProduct(id, patch) {
  const fields = {
    name: "name",
    categoryId: "category_id",
    price: "price",
    stock: "stock",
  };
  const values = [];
  const sets = [];
  for (const [key, column] of Object.entries(fields))
    if (patch[key] !== undefined) {
      values.push(patch[key]);
      sets.push(`${column} = $${values.length}`);
    }
  values.push(id);
  try {
    const result = await pool.query(
      `UPDATE products SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING id, name, category_id AS "categoryId", price, stock`,
      values,
    );
    if (!result.rowCount) {
      const error = new Error("Product not found");
      error.status = 404;
      throw error;
    }
    return result.rows[0];
  } catch (error) {
    if (error.status) throw error;
    if (error.code === "23505") {
      const conflict = new Error("A product with this name already exists");
      conflict.status = 409;
      throw conflict;
    }
    if (error.code === "23503") {
      const invalid = new Error("Category does not exist");
      invalid.status = 400;
      throw invalid;
    }
    if (error.code === "23514") {
      const invalid = new Error("Product fields violate database constraints");
      invalid.status = 400;
      throw invalid;
    }
    throw error;
  }
}
