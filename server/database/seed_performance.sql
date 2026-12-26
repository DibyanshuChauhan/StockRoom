-- StockRoom Day 5 performance dataset.
-- Run ONLY against a freshly initialized stockroom_performance database after
-- starter.sql and migration 001_stock_movements.sql. Never use the normal
-- development database for this exercise.
-- The guard makes a second/partial rerun fail before changing anything rather
-- than duplicating data or silently deleting prior rows.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM customers
    WHERE email LIKE 'bulk%@example.com'
  ) THEN
    RAISE EXCEPTION 'Performance customer rows already exist; refusing to duplicate data';
  END IF;
END $$;

-- Generate exactly 5,000 distinguishable customers. Identity values are
-- allocated by PostgreSQL; later statements locate rows by the unique email.
INSERT INTO customers (name, email, city)
SELECT
  'Customer ' || n,
  'bulk' || n || '@example.com',
  'Pune'
FROM generate_series(1, 5000) AS generated(n);

-- Each generated customer receives 40 pending orders: 5,000 x 40 = 200,000.
-- CROSS JOIN combines each customer with all 40 order positions.
INSERT INTO orders (customer_id, status)
SELECT c.id, 'pending'
FROM customers AS c
JOIN generate_series(1, 5000) AS generated_customer(n)
  ON c.email = 'bulk' || generated_customer.n || '@example.com'
CROSS JOIN generate_series(1, 40) AS generated_order(order_number);

-- The starter data inserts six products with IDs 1 through 6. Number the new
-- orders within each generated customer and choose two adjacent, distinct
-- product IDs in that range. Each order therefore gets exactly two lines.
-- Quantities are 1 and 2 so the records remain valid order-item examples;
-- this synthetic exercise intentionally does not reconcile stock movements.
WITH ranked_orders AS (
  SELECT
    o.id AS order_id,
    row_number() OVER (
      PARTITION BY o.customer_id
      ORDER BY o.id
    )::integer AS order_number
  FROM orders AS o
  JOIN customers AS c ON c.id = o.customer_id
  WHERE c.email LIKE 'bulk%@example.com'
)
INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT
  r.order_id,
  chosen.product_id,
  chosen.quantity,
  p.price
FROM ranked_orders AS r
CROSS JOIN LATERAL (
  VALUES
    (((r.order_number - 1) % 6 + 1)::bigint, 1),
    ((r.order_number % 6 + 1)::bigint, 2)
) AS chosen(product_id, quantity)
JOIN products AS p ON p.id = chosen.product_id;

-- Refresh planner statistics before the EXPLAIN ANALYZE comparison.
ANALYZE customers;
ANALYZE orders;
ANALYZE order_items;
ANALYZE products;

COMMIT;
