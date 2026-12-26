-- Supports newest-first paginated order lists without sorting the full table.
CREATE INDEX IF NOT EXISTS orders_created_id_idx
ON orders (created_at DESC, id DESC);
