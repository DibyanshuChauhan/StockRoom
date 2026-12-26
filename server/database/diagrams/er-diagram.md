# StockRoom ER diagram

```mermaid
erDiagram
  CATEGORIES ||--o{ PRODUCTS : categorizes
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : appears_in
  PRODUCTS ||--o{ STOCK_MOVEMENTS : records
  ORDERS o|--o{ STOCK_MOVEMENTS : explains
  CATEGORIES { bigint id PK text name UK }
  PRODUCTS { bigint id PK bigint category_id FK text name UK numeric price int stock }
  CUSTOMERS { bigint id PK text name text email UK text city }
  ORDERS { bigint id PK bigint customer_id FK text status timestamptz created_at }
  ORDER_ITEMS { bigint order_id PK_FK bigint product_id PK_FK int quantity numeric unit_price }
  STOCK_MOVEMENTS { bigint id PK bigint product_id FK int quantity_change text reason bigint order_id FK timestamptz created_at }
```

`orders` and `products` have a many-to-many relationship resolved by `order_items`. An order may have zero or more stock movement entries; a movement belongs to one product and optionally one order.
