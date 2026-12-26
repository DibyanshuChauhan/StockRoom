# Performance notes

Run the exercise against a representative dataset, not only the small starter seed:

```sql
EXPLAIN ANALYZE
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

Before indexing, PostgreSQL will commonly choose a `Seq Scan on orders` and sort matching rows. On a tiny table this can still be cheaper; always inspect actual rows, buffers, and timings on realistic data.

```sql
-- Apply database/migrations/002_order_customer_created_index.sql

EXPLAIN ANALYZE
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

The composite B-tree can seek to one customer's range and emit newest rows first, potentially avoiding a separate sort and stopping after 20 rows. A `Seq Scan` examines the table; an `Index Scan` walks the index and visits matching heap rows (an index-only scan is possible only when visibility/map conditions allow it). The planner may continue to prefer a sequential scan when the table is small or the predicate returns much of it.

Indexes consume disk and memory and add write/maintenance work to inserts, updates, and deletes. Add indexes for observed access patterns, not every column. Other indexes in this project support foreign-key joins and stock-movement history.
