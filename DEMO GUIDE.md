# StockRoom 15-minute demonstration guide

This runbook follows the implemented local application. Before the presentation, have PostgreSQL running, initialize the normal development database as described in [README.md](./README.md), and start the API and frontend in separate terminals. Do not run the performance seed against the development database.

To demonstrate the 5,000 generated customers and create your own orders on the regular ports, point local `server/.env` at `PGDATABASE=stockroom_order_demo` with `STOCKROOM_READ_ONLY=false`, then use the regular start commands below. This demo database contains the 5,000 generated customers and only three starter orders. Keep `stockroom_performance` for the separate indexing experiment.

## Start commands

From the repository root, use two PowerShell terminals:

```powershell
Set-Location server
npm run dev
```

```powershell
Set-Location frontend
npm run dev
```

Use the Vite URL printed in terminal 2 (normally `http://localhost:5173`). Confirm the backend responds at `http://localhost:8000/health` with `{"status":"ok"}`. The health route verifies the process, while screen/API operations verify database access.

## Minute-by-minute run of show

| Time | Topic and action | Screen/command | Expected observation / talking point |
| --- | --- | --- | --- |
| 0–2 min | Introduce the problem and architecture. | Start on Products; point to React UI, Express API, PostgreSQL. | Explain that PostgreSQL owns stock and order truth; the browser sends IDs/quantities, not authoritative prices. Mention this is a local assignment project without auth/deployment. |
| 2–4 min | Show relational schema and SQL exercises. | In psql, run the query below for product/category join, then name `orders` → `order_items` → `products`. | One category can have multiple products; orders/products are many-to-many through order_items. Historical unit price lives on the order line. |
| 4–6 min | Demonstrate catalog maintenance. | Products screen: search, choose category, sort, change page if available; edit a product field or add a disposable demonstration product. | Search/filter/sort/page state is in the URL; the API validates and parameterizes filters. Product name is unique; price must be positive and stock cannot be negative. |
| 6–9 min | Place a multi-product order and inspect inventory effects. | New Order: select customer, add two in-stock products, set quantities, show derived total, place order; then open Orders. | Server reads current price, conditionally decrements stock, inserts order header/lines/sale movements in one transaction, and returns the total. Refresh Products to show updated stock. |
| 9–11 min | Show payment and cancellation behavior. | In Orders, mark one pending order paid; cancel a different pending order, then open details. | Paid changes status only (no gateway). Cancellation restores its quantities and records positive cancel movements; the order status transition and restoration are atomic. Existing paid/cancelled orders cannot be changed again. |
| 11–12 min | Present dashboard. | Dashboard screen. | Monthly revenue and top products only include paid orders; low stock is fewer than 10 units. A starter dataset may make these lists small. |
| 12–14 min | Explain a harder SQL query and index experiment. | Run the monthly running-total query below; summarize measured before/after plan in `server/PERFORMANCE.md`. | `WITH` creates monthly aggregation; `SUM() OVER (ORDER BY month ...)` computes cumulative revenue without collapsing rows. In the dedicated performance DB, actual plan changed from parallel sequential scan plus sort to the composite index scan. |
| 14–15 min | Explain transactions/concurrency. | Point to conditional update and the order service. | For two units and ten simultaneous attempts, the atomic `stock >= quantity` update lets at most two succeed; the other attempts roll back with 409. One checked-out client is used for the full transaction. |

### SQL snippets for the demonstration

Product/category relationship (corresponds to Drill 3):

```sql
SELECT p.id, p.name, c.name AS category
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
ORDER BY p.name;
```

Monthly paid revenue with a running total (Drill 12):

```sql
WITH monthly AS (
  SELECT date_trunc('month', o.created_at) AS month,
         SUM(oi.quantity * oi.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.id
  WHERE o.status = 'paid'
  GROUP BY 1
)
SELECT month,
       revenue::numeric(14,2) AS revenue,
       SUM(revenue) OVER (
         ORDER BY month
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       )::numeric(14,2) AS running_revenue
FROM monthly
ORDER BY month;
```

Atomic stock update discussed during the concurrency segment:

```sql
UPDATE products
SET stock = stock - $1
WHERE id = $2 AND stock >= $1
RETURNING id, name, price, stock;
```

Performance query: use `stockroom_performance` explicitly, not `stockroom`:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

## Six viva questions and answers

### 1. Why does `order_items` store `unit_price` when `products` already has `price`?

`products.price` is the current catalog price and can change. `order_items.unit_price` is the transaction-time snapshot. For example, if a product is ₹850 when an order is placed and later becomes ₹900, the saved order still totals using ₹850 per item. This preserves historical receipts and makes paid revenue stable when catalog prices change.

### 2. Why must the order workflow use a PostgreSQL transaction and one client?

Creating an order changes several related records: an order header, multiple order lines, stock balances, and stock movement history. A failure after only some writes must not leave a partial order or a stock change without an audit record. `pool.connect()` checks out one client; `BEGIN`, every query in the workflow, and `COMMIT`/`ROLLBACK` all use that client. Separate calls to `pool.query()` can use different connections and therefore do not share a transaction.

### 3. How does the stock update prevent overselling under concurrent requests?

The update subtracts quantity only when the same SQL statement finds `stock >= quantity`. PostgreSQL takes the row lock for the update and rechecks a concurrent updater against the current row version. If two chairs remain and ten requests each need one, at most two updates return a row. A zero-row result is turned into a 409 stock conflict and the surrounding order transaction rolls back. A JavaScript read, later check, and later write would allow multiple requests to act on the same stale stock value.

### 4. What is the purpose of a composite index, and why is `customer_id` first?

The index `orders(customer_id, created_at DESC)` contains two ordered keys. `customer_id` is first because the query applies equality on that field; the second key arranges each customer's matching range newest-first. This can avoid scanning unrelated orders and may avoid a separate sort. The query planner still chooses a plan based on statistics and estimated costs. The actual run documented in `server/PERFORMANCE.md` chose a parallel sequential scan and sort before the index, then an Index Scan without a sort after it.

### 5. Why is a stock movement table useful if `products.stock` already stores a balance?

The product row gives the current balance, while `stock_movements` records why and when a balance changed. Sale movements are negative and linked to the order; cancellation movements are positive and linked to the order; restocks are positive and can be unlinked. This makes order-related inventory changes auditable. The current UI does not implement a restock workflow, and direct product stock edits are not automatically recorded as restock movements.

### 6. What do `EXPLAIN`, `EXPLAIN ANALYZE`, and `ANALYZE` each do?

`EXPLAIN` returns the planner's estimated operations without running the query. `EXPLAIN ANALYZE` executes the statement and adds actual row counts and timing (plus buffer details when requested). `ANALYZE` samples table data and refreshes statistics used by the planner. `EXPLAIN ANALYZE` has instrumentation overhead, and its timings depend on cache, hardware, data, and load. The documented before/after results are one captured local run, not a universal guarantee.

## Demo readiness checklist

- Confirm the API and frontend are running; do not expose the unauthenticated API publicly.
- Have a customer and at least two products with sufficient stock available.
- Keep one pending order available for cancellation and another for payment, or create them during the demo.
- Use the development database for the UI workflow and the isolated performance database only for the plan exercise.
- Keep [README.md](./README.md), [API documentation](./server/docs/API_DOCUMENTATION.md), [database documentation](./server/docs/DATABASE_DOCUMENTATION.md), and [performance results](./server/PERFORMANCE.md) open for follow-up questions.
