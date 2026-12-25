CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity_change INTEGER NOT NULL CHECK (quantity_change <> 0),
  reason TEXT NOT NULL CHECK (reason IN ('sale', 'cancel', 'restock')),
  order_id INTEGER REFERENCES orders(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (
      reason = 'sale'
      AND quantity_change < 0
      AND order_id IS NOT NULL
    )
    OR (
      reason = 'cancel'
      AND quantity_change > 0
      AND order_id IS NOT NULL
    )
    OR (
      reason = 'restock'
      AND quantity_change > 0
    )
  )
);

CREATE INDEX IF NOT EXISTS stock_movements_product_created_idx ON stock_movements (product_id, created_at DESC);
