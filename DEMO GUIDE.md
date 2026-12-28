# StockRoom demo guide

A simple 15-minute walkthrough of the current StockRoom application.

## Before the demo

- PostgreSQL is running.
- The local `server/.env` uses `PGDATABASE=stockroom_order_demo` and `STOCKROOM_READ_ONLY=false`.
- The demo database contains 5,000 generated customers, six products, and three starter orders. The 200,000-order benchmark data is kept separately in `stockroom_performance`.
- The API uses port **8000**. The frontend usually uses **5173**.

Start the API and frontend in two terminals from the repository root:

```powershell
Set-Location server
npm run dev
```

```powershell
Set-Location frontend
npm run dev
```

Open the Vite URL printed in the frontend terminal, usually `http://localhost:5173`. Check `http://localhost:8000/health`; it should return `{"status":"ok"}`.

## 15-minute walkthrough

| Time | Demonstration | What to explain |
| --- | --- | --- |
| 0–2 min | Open Products and introduce the app. | React sends API requests to Express; Express uses PostgreSQL for products, customers, orders, and stock. The app has no authentication or payment gateway. |
| 2–4 min | Show the schema and run the product/category query below. | A category can have many products. Orders and products are related through `order_items`, which stores the order-time price. |
| 4–6 min | On Products, search, filter, sort, and edit a product. | Product search/filter/pagination are reflected in the URL. The API validates input; PostgreSQL enforces constraints such as unique product names and nonnegative stock. |
| 6–9 min | Open New Order. Search for `Customer 5000`, choose the customer, add an in-stock product such as Notebook, and submit. | The customer picker loads 50 results at a time. The backend gets the product price from PostgreSQL and creates the order, order item, stock change, and sale movement in one transaction. |
| 9–11 min | Open Orders. Mark the new order paid; cancel a pending order if available. | Paid changes the order status. Cancelling a pending order restores its stock and records a cancel movement. Only pending orders can change status. The list displays 50 orders per page. |
| 11–12 min | Open Dashboard. | Monthly revenue and top products use paid orders. Low stock means fewer than 10 units. |
| 12–14 min | Run the running-revenue query below. | The CTE groups revenue by month; the windowed `SUM` adds a cumulative total while retaining one row per month. The full index experiment is documented in `server/PERFORMANCE.md` and uses `stockroom_performance`. |
| 14–15 min | Explain the transaction and stock check below. | The conditional update prevents overselling. All statements in an order transaction use the same checked-out PostgreSQL client, then commit together or roll back together. |

## SQL to show

Product and category names:

```sql
SELECT p.id, p.name, c.name AS category
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
ORDER BY p.name;
```

Monthly paid revenue and running total:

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
       SUM(revenue) OVER (ORDER BY month)::numeric(14,2) AS running_revenue
FROM monthly
ORDER BY month;
```

Atomic stock update used during order creation:

```sql
UPDATE products
SET stock = stock - $1
WHERE id = $2 AND stock >= $1
RETURNING id, name, price, stock;
```

For the indexing exercise, connect explicitly to the benchmark database with `psql -d stockroom_performance`, then run:

```sql
EXPLAIN ANALYZE
SELECT id, status, created_at
FROM orders
WHERE customer_id = 100
ORDER BY created_at DESC
LIMIT 20;
```

Do not load the performance dataset into `stockroom` or `stockroom_order_demo`.

## Six viva questions

### 1. Why does `order_items` store `unit_price`?

It preserves the price at order time. If a product price changes later, old order totals still use the original price.

### 2. Why use a transaction to create an order?

An order changes several records. A transaction ensures the order, lines, stock updates, and movement records all succeed together or all roll back.

### 3. How does the stock update prevent overselling?

The database subtracts stock only when enough stock remains. Concurrent requests cannot both successfully subtract more units than are available; an unsuccessful request returns a conflict and rolls back.

### 4. Why use a composite index on `(customer_id, created_at DESC)`?

It supports filtering order history by customer and reading that customer’s orders newest-first. The planner may still choose another plan based on data and cost estimates.

### 5. Why keep `stock_movements`?

`products.stock` stores the current balance. `stock_movements` records why it changed: sale, cancellation, or restock.

### 6. What is the difference between `EXPLAIN` and `EXPLAIN ANALYZE`?

`EXPLAIN` shows the estimated plan. `EXPLAIN ANALYZE` runs the query and reports actual execution details. `ANALYZE` refreshes statistics used by the planner.

## Useful references

- [README and setup](./README.md)
- [API documentation](./server/docs/API_DOCUMENTATION.md)
- [Database documentation](./server/docs/DATABASE_DOCUMENTATION.md)
- [Performance experiment](./server/PERFORMANCE.md)
