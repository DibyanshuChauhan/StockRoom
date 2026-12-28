-- Adds the 5,000 bulk customers to a dedicated StockRoom UI demo database.
-- Unlike the separate performance dataset, this script creates no synthetic orders or
-- order_items, so the user can create orders interactively in the UI.
-- Run only against stockroom_order_demo after starter.sql and migrations.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM customers WHERE email LIKE 'bulk%@example.com') THEN
    RAISE EXCEPTION 'UI demo customers already exist; refusing duplicate insertion';
  END IF;
END $$;

INSERT INTO customers (name, email, city)
SELECT
  'Customer ' || n,
  'bulk' || n || '@example.com',
  'Pune'
FROM generate_series(1, 5000) AS generated(n);

ANALYZE customers;

COMMIT;
