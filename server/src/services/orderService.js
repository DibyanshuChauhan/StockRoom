import { pool } from "../db/pool.js";

export async function createOrder({ customerId, products }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const customer = await client.query(
      "SELECT id FROM customers WHERE id = $1",
      [customerId],
    );
    if (!customer.rowCount) {
      const error = new Error("Customer not found");
      error.status = 404;
      throw error;
    }
    const order = await client.query(
      "INSERT INTO orders (customer_id, status) VALUES ($1, 'pending') RETURNING id, created_at",
      [customerId],
    );
    for (const item of products) {
      const updated = await client.query(
        "UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING id, name, price",
        [item.quantity, item.productId],
      );
      if (!updated.rowCount) {
        const found = await client.query(
          "SELECT name FROM products WHERE id = $1",
          [item.productId],
        );
        const error = new Error(
          found.rowCount
            ? `Insufficient stock for ${found.rows[0].name}`
            : `Product ${item.productId} not found`,
        );
        error.status = found.rowCount ? 409 : 404;
        throw error;
      }
      const product = updated.rows[0];
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)",
        [order.rows[0].id, product.id, item.quantity, product.price],
      );
      await client.query(
        "INSERT INTO stock_movements (product_id, quantity_change, reason, order_id) VALUES ($1, $2, 'sale', $3)",
        [product.id, -item.quantity, order.rows[0].id],
      );
    }
    const totalResult = await client.query(
      "SELECT COALESCE(SUM(quantity * unit_price), 0)::numeric(12,2) AS total FROM order_items WHERE order_id = $1",
      [order.rows[0].id],
    );
    await client.query("COMMIT");
    return {
      id: order.rows[0].id,
      status: "pending",
      createdAt: order.rows[0].created_at,
      total: totalResult.rows[0].total,
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback failed:", rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}
export async function listOrders({ limit, offset }) {
  const [count, result] = await Promise.all([
    pool.query("SELECT COUNT(*)::int AS total FROM orders"),
    pool.query(
      `WITH page AS (
        SELECT id, customer_id, status, created_at
        FROM orders
        ORDER BY created_at DESC, id DESC
        LIMIT $1 OFFSET $2
      )
      SELECT page.id, c.name AS "customerName", page.status,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12,2) AS total,
        page.created_at AS "createdAt"
      FROM page
      JOIN customers c ON c.id = page.customer_id
      LEFT JOIN order_items oi ON oi.order_id = page.id
      GROUP BY page.id, page.status, page.created_at, c.name
      ORDER BY page.created_at DESC, page.id DESC`,
      [limit, offset],
    ),
  ]);
  return { data: result.rows, total: count.rows[0].total, limit, offset };
}
export async function getOrder(id) {
  const result = await pool.query(
    `SELECT o.id, o.status, o.created_at AS "createdAt", c.id AS "customerId", c.name AS "customerName", c.email, c.city, COALESCE(json_agg(json_build_object('productId', p.id, 'productName', p.name, 'quantity', oi.quantity, 'unitPrice', oi.unit_price) ORDER BY p.name) FILTER (WHERE p.id IS NOT NULL), '[]') AS products, COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12,2) AS total FROM orders o JOIN customers c ON c.id = o.customer_id LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id WHERE o.id = $1 GROUP BY o.id, c.id`,
    [id],
  );
  return result.rows[0] || null;
}
export async function changeOrderStatus(id, status) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query(
      "SELECT id, status FROM orders WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!locked.rowCount) {
      const error = new Error("Order not found");
      error.status = 404;
      throw error;
    }
    if (locked.rows[0].status !== "pending") {
      const error = new Error(
        `Cannot change an order from ${locked.rows[0].status} to ${status}`,
      );
      error.status = 409;
      throw error;
    }
    if (status === "cancelled") {
      const items = await client.query(
        "SELECT product_id, quantity FROM order_items WHERE order_id = $1 ORDER BY product_id FOR UPDATE",
        [id],
      );
      for (const item of items.rows) {
        await client.query(
          "UPDATE products SET stock = stock + $1 WHERE id = $2",
          [item.quantity, item.product_id],
        );
        await client.query(
          "INSERT INTO stock_movements (product_id, quantity_change, reason, order_id) VALUES ($1, $2, 'cancel', $3)",
          [item.product_id, item.quantity, id],
        );
      }
    }
    const result = await client.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status, created_at AS "createdAt"',
      [status, id],
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback failed:", rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}
