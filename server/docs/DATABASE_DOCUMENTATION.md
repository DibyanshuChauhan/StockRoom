# Database documentation

PostgreSQL is the only datastore; the application uses manual parameterized SQL through a single shared `pg.Pool`. Run `database/schema/starter.sql` for the initial five tables, then `database/migrations/001_stock_movements.sql` for movement history. The starter intentionally does not create the sixth table.

`categories` optionally classifies products. Customers place orders. Orders and products are many-to-many through `order_items`, which stores quantity and the unit price snapshot at order time. `stock_movements` is an append-oriented audit trail: sales are negative and tied to an order, cancellation restorations are positive and tied to an order, and restocks are positive and may omit an order.

`products.stock >= 0`, positive item quantities/prices, status/reason enums, foreign keys, uniqueness, and movement sign checks enforce database invariants. The order writer atomically decrements only when sufficient stock exists; transaction rollback removes the partially created order and its movements on any failed line. Cancellation locks the order row, making duplicate cancellation safe, then restores all items and updates status in one transaction.

Use `database/queries/drills.sql` for the 12 annotated SQL exercises. Monthly revenue and reports count paid orders only. Historical order totals use `order_items.unit_price`, not the current product price.
