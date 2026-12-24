import { pool } from "../db/pool.js";
export async function getSummary() {
  const [monthly, top, lowStock] = await Promise.all([
    pool.query(
      "SELECT date_trunc('month', o.created_at) AS month, SUM(oi.quantity * oi.unit_price)::numeric(14,2) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.id WHERE o.status = 'paid' GROUP BY 1 ORDER BY 1 DESC LIMIT 12",
    ),
    pool.query(
      "SELECT p.id, p.name, SUM(oi.quantity * oi.unit_price)::numeric(14,2) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id WHERE o.status = 'paid' GROUP BY p.id ORDER BY SUM(oi.quantity * oi.unit_price) DESC, p.name LIMIT 5",
    ),
    pool.query(
      "SELECT id, name, stock FROM products WHERE stock < 10 ORDER BY stock ASC, name ASC",
    ),
  ]);
  return {
    monthlyRevenue: monthly.rows,
    topProducts: top.rows,
    lowStockProducts: lowStock.rows,
  };
}
