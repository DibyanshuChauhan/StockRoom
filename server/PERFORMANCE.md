# PostgreSQL performance exercise

## 1. Introduction

This exercise examines the customer order-history query in a dedicated PostgreSQL database. It compares the planner's observed execution before and after the composite index in [`database/migrations/002_order_customer_created_index.sql`](./database/migrations/002_order_customer_created_index.sql). No timings or scan types are assumed: fill the result tables from the actual `EXPLAIN ANALYZE` output on your machine.

## 2. Objective of performance testing

The goal is to observe how data volume and an index affect a query that filters by customer, requests newest orders first, and returns only a small page. The large dataset makes row-access work easier to observe than the small starter seed. Wall-clock times are environment-specific and should not be compared across machines without controlling hardware, cache state, PostgreSQL configuration, and concurrent load.

## 3. Performance database setup

**Never run this exercise against the regular `stockroom` development database.** The performance setup uses the independent database `stockroom_performance`.

From the repository root in PowerShell, using a local PostgreSQL role permitted to create databases:

```powershell
createdb -h localhost -p 5432 -U postgres stockroom_performance
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -f server/database/schema/starter.sql
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -f server/database/migrations/001_stock_movements.sql
```

`starter.sql` deliberately drops/recreates the starter tables. Its command above is safe only because its explicit target is the separately created performance database. The schema creates categories, products, customers, orders, and order_items; migration 001 adds stock_movements. Migration 002 is deliberately delayed until after the baseline measurement.

## 4. Large dataset generation

Populate the performance database only:

```powershell
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -f server/database/seed_performance.sql
```

The script adds 5,000 customers (`Customer 1` … `Customer 5000`, `bulk1@example.com` … `bulk5000@example.com`, all in Pune), then crosses each with 40 generated order positions. `generate_series()` produces an integer set without a procedural loop; the `CROSS JOIN` produces one order per customer/position pair: 5,000 × 40 = 200,000 orders. Two order lines are generated for every synthetic order, for 400,000 order_items. Product IDs 1–6 and their current prices come from the starter data; adjacent product IDs are selected cyclically and are distinct. The sample orders remain pending. This is synthetic query-volume data, not a claim that corresponding inventory was physically sold, so it does not create stock movements or decrement starter stock.

The script runs in a transaction and refuses to proceed when bulk customer rows already exist. This prevents a rerun from silently duplicating or deleting data; to repeat the exercise, initialize a fresh performance database using the commands above. It ends by running `ANALYZE` on the relevant tables so the planner has current statistics.

### Dataset statistics and verification

The intended added-row counts are 5,000 customers, 200,000 orders, and 400,000 order_items. Verify actual counts (do not treat intended counts as measured results):

```sql
SELECT COUNT(*) AS bulk_customers
FROM customers
WHERE email LIKE 'bulk%@example.com';

SELECT COUNT(*) AS bulk_orders
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE c.email LIKE 'bulk%@example.com';

SELECT COUNT(*) AS bulk_order_items
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
JOIN customers c ON c.id = o.customer_id
WHERE c.email LIKE 'bulk%@example.com';
```

There are also the small starter rows, so whole-table counts will be higher. Every synthetic order should have exactly two lines:

```sql
SELECT COUNT(*) AS orders_with_unexpected_line_count
FROM (
  SELECT o.id
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  LEFT JOIN order_items oi ON oi.order_id = o.id
  WHERE c.email LIKE 'bulk%@example.com'
  GROUP BY o.id
  HAVING COUNT(oi.product_id) <> 2
) AS unexpected;
```

Expected verification: 5,000, 200,000, 400,000, and zero unexpected orders respectively. Replace with the results observed in the actual database if they differ.

## 5. Original SQL query

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

- `EXPLAIN ANALYZE` executes the statement and reports the actual plan and runtime; `BUFFERS` adds block hit/read counters.
- `SELECT` projects only the order ID, status, and timestamp.
- `WHERE customer_id = 100` selects one customer's orders.
- `ORDER BY created_at DESC` requests newest-first order.
- `LIMIT 20` caps the returned rows. It does not necessarily cap rows examined if the plan must scan/filter or sort first.

With a much larger orders table, scanning unrelated rows and sorting matching history can cost more. The planner may still choose a sequential scan if table size, data distribution, cache state, or estimated cost makes it cheaper.

## 6. Before-index execution plan

On a newly initialized `stockroom_performance` database, run the query **before** applying migration 002 and save the full output. An explicit database target is important:

```powershell
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -c "EXPLAIN (ANALYZE, BUFFERS) SELECT id, status, created_at FROM orders WHERE customer_id = 100 ORDER BY created_at DESC LIMIT 20;"
```

### Actual baseline results

| Observation | Value from this run |
| --- | --- |
| Scan node | `Parallel Seq Scan on orders` (2 loops: leader and one worker) |
| Rows examined / rows removed by filter | 20 returned per loop; 99,982 removed per loop (approx. 199,964 removed across loops) |
| Sort node and method, if any | `Sort` with quicksort, 27 kB leader / 25 kB worker, followed by `Gather Merge` |
| Planning time | 3.812 ms |
| Execution time | 75.365 ms |
| Buffers | 1,509 shared hits total (1,471 at scan) |

Do not label this a sequential scan unless the captured plan says `Seq Scan`. In a sequential scan PostgreSQL reads table pages and checks rows against the predicate; `Rows Removed by Filter` helps show discarded tuples. If a sort node appears, it orders qualifying rows before `LIMIT` can return the top rows.

## 7. Composite index implementation

The existing migration creates:

```sql
CREATE INDEX IF NOT EXISTS orders_customer_created_idx
ON orders (customer_id, created_at DESC);
```

A composite index stores keys for more than one column. `customer_id` comes first because it is the equality filter; `created_at DESC` follows to supply that customer's requested order. The index can seek to the customer range and walk entries newest-first, potentially avoiding a separate sort and stopping after 20 matches. PostgreSQL can still choose another plan when its cost estimate favors it. The migration is already part of the repository and is not duplicated or changed for this exercise.

Apply it to the isolated performance database after recording the baseline:

```powershell
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -f server/database/migrations/002_order_customer_created_index.sql
psql -h localhost -p 5432 -U postgres -d stockroom_performance -c "ANALYZE orders;"
```

## 8. After-index execution plan

Repeat the exact same query and capture the complete output:

```powershell
psql -h localhost -p 5432 -U postgres -d stockroom_performance -v ON_ERROR_STOP=1 -c "EXPLAIN (ANALYZE, BUFFERS) SELECT id, status, created_at FROM orders WHERE customer_id = 100 ORDER BY created_at DESC LIMIT 20;"
```

| Observation | Value from this run |
| --- | --- |
| Scan node | `Index Scan using orders_customer_created_idx` |
| Rows examined / rows removed by filter | 20 rows returned; index condition `customer_id = 100`; no rows removed by filter |
| Sort node and method, if any | No sort node |
| Planning time | 6.681 ms |
| Execution time | 1.233 ms |
| Buffers | 25 shared blocks at scan (23 hit, 2 read); 116 total in plan (115 hit, 1 read) |

An `Index Scan` walks index entries and visits the corresponding table rows. An `Index Only Scan` may avoid heap visits when the selected columns are available in the index and visibility-map state permits it; this index does not include `status`, so an index-only scan is not generally expected for this projection. Report only what the actual plan shows.

## 9. Before-and-after comparison

| Metric | Before index | After index |
| --- | --- | --- |
| Scan type | Parallel sequential scan | Index Scan |
| Rows examined / filtered | 20 returned per worker loop; 99,982 filtered per loop | 20 returned, no filter-removal rows |
| Sort work | Quicksort and Gather Merge | No sort node |
| Planning time | 3.812 ms | 6.681 ms |
| Execution time | 75.365 ms | 1.233 ms |
| Buffers | 1,509 shared hits | 23 hit + 2 read at scan; 115 hit + 1 read across plan |

Compare plans from the same database and machine. Small timing differences can be noise; consider buffers, actual rows, sort behavior, and repeated runs as well as elapsed time. `EXPLAIN ANALYZE` adds instrumentation overhead.

## 10. Why indexes help—and their costs

An index gives PostgreSQL an ordered search structure so it can locate relevant rows without checking every table row. The best index follows a real predicate/order pattern; column order matters because leading keys determine which ranges can be efficiently searched. An index is not automatically beneficial for every query, and a planner decision is based on estimated cost rather than a promise to use an index.

Indexes occupy disk and cache, must be maintained, and add work to `INSERT`, `DELETE`, and updates to indexed columns. Excess indexes can reduce write throughput and increase maintenance. This is why the project keeps the narrowly targeted customer/date index and the stock-movement lookup index instead of indexing every field.

## 11. Final observations

The experiment was run against `stockroom_performance` after applying the starter schema and migration 001, with migration 002 applied only between the two query runs. The verified synthetic counts were 5,000 bulk customers, 200,000 bulk orders, and 400,000 bulk order_items; all six expected tables were present. In this captured run the measured execution time decreased from 75.365 ms to 1.233 ms, while planning time increased from 3.812 ms to 6.681 ms. These are single-run, local observations—not a general performance guarantee. The baseline had one planned/launched parallel worker, and `Rows Removed by Filter` is reported per loop in PostgreSQL's plan output. The application's normal `stockroom` database was not used or modified by this experiment.
