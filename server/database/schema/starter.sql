-- Initial five-table schema and small, repeatable demonstration dataset.
DROP TABLE IF EXISTS order_items CASCADE;

DROP TABLE IF EXISTS orders CASCADE;

DROP TABLE IF EXISTS products CASCADE;

DROP TABLE IF EXISTS customers CASCADE;

DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT REFERENCES categories(id) ON DELETE
  SET
    NULL,
    name TEXT NOT NULL UNIQUE CHECK (btrim(name) <> ''),
    price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE customers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (btrim(name) <> ''),
  email TEXT NOT NULL UNIQUE CHECK (btrim(email) <> ''),
  city TEXT
);

CREATE TABLE orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
  PRIMARY KEY (order_id, product_id)
);

INSERT INTO
  categories (name)
VALUES
  ('Furniture'),
  ('Electronics'),
  ('Stationery'),
  ('Accessories');

INSERT INTO
  products (category_id, name, price, stock)
VALUES
  (1, 'Office Chair', 8500.00, 2),
  (1, 'Standing Desk', 24500.00, 8),
  (2, 'USB-C Dock', 4200.00, 15),
  (2, 'Wireless Mouse', 850.00, 30),
  (3, 'Notebook', 120.00, 100),
  (4, 'Desk Lamp', 1500.00, 12);

INSERT INTO
  customers (name, email, city)
VALUES
  ('Asha Rao', 'asha@example.test', 'Bengaluru'),
  ('Ravi Shah', 'ravi@example.test', NULL),
  ('Mina Das', 'mina@example.test', 'Pune');

INSERT INTO
  orders (customer_id, status, created_at)
VALUES
  (1, 'paid', NOW() - INTERVAL '2 months'),
  (1, 'pending', NOW() - INTERVAL '3 days'),
  (2, 'paid', NOW() - INTERVAL '1 month');

INSERT INTO
  order_items (order_id, product_id, quantity, unit_price)
VALUES
  (1, 3, 1, 4200.00),
  (1, 5, 4, 120.00),
  (2, 1, 1, 8500.00),
  (3, 4, 2, 850.00);