# Performance exercise: customer order history

## Generate a representative dataset

The assignment PDF's page 9 dataset-generation SQL was not available as extractable text in this environment. The block below is a clearly labelled substitute for producing a representative local workload; replace it with the PDF's exact block when matching the submission literally.

```sql
-- REPRESENTATIVE SUBSTITUTE, NOT THE PDF'S ORIGINAL DATASET-GENERATION SQL.
-- Run only in a disposable database. Create customers through id 100 if needed.
INSERT INTO customers (name, email, city)
SELECT 'Performance Customer ' || n,
       'performance-' || n || '@example.test',
       'Test City'
FROM generate_series(4, 100) AS n
ON CONFLICT (email) DO NOTHING;

INSERT INTO orders (customer_id, status, created_at)
SELECT 100,
       CASE WHEN n % 2 = 0 THEN 'paid' ELSE 'pending' END,
       NOW() - n * INTERVAL '1 minute'
FROM generate_series(1, 100000) AS n;
```

## Before indexing

Run the dataset block once in a disposable database, then run the following query **before** applying migration `002_order_customer_created_index.sql`. Save the output from your own PostgreSQL version and machine in the placeholder below.

```sql
EXPLAIN ANALYZE
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

**Before-index EXPLAIN ANALYZE output (not captured here):**

```text
[PLACEHOLDER: run the query above before creating the index and paste the actual output here.]
```

## Create the composite index and rerun

```sql
CREATE INDEX IF NOT EXISTS orders_customer_created_idx
ON orders (customer_id, created_at DESC);
```

Run the same `EXPLAIN ANALYZE` query again and paste its actual output below.

**After-index EXPLAIN ANALYZE output (not captured here):**

```text
[PLACEHOLDER: run the query above after creating the index and paste the actual output here.]
```

## How to compare the plans

Compare the scan node, any explicit sort node, rows examined, buffers, and actual execution time. The composite B-tree can seek directly to a customer's entries in newest-first order and may avoid sorting, but PostgreSQL can still prefer a sequential scan on a small table or when many rows match. No execution plan or timing is asserted here because a usable database connection was not available for an actual run in this environment.

An index consumes storage and adds work to inserts, updates, and deletes because PostgreSQL must maintain it.
