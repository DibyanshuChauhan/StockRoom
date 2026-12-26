# StockRoom ER diagram

```mermaid
erDiagram
  CATEGORIES o|--o{ PRODUCTS : classifies
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : included_in
  PRODUCTS ||--o{ STOCK_MOVEMENTS : changes
  ORDERS o|--o{ STOCK_MOVEMENTS : may_explain

  CATEGORIES {
    bigint id PK
    text name UK
  }
  PRODUCTS {
    bigint id PK
    bigint category_id FK
    text name UK
    numeric price
    integer stock
  }
  CUSTOMERS {
    bigint id PK
    text name
    text email UK
    text city
  }
  ORDERS {
    bigint id PK
    bigint customer_id FK
    text status
    timestamptz created_at
  }
  ORDER_ITEMS {
    bigint order_id PK
    bigint product_id PK
    integer quantity
    numeric unit_price
  }
  STOCK_MOVEMENTS {
    bigint id PK
    bigint product_id FK
    integer quantity_change
    text reason
    bigint order_id FK
    timestamptz created_at
  }
```

`orders` and `products` have a many-to-many relationship resolved by `order_items`, whose composite primary key is `(order_id, product_id)`. An order may have zero or more stock movement entries; a movement belongs to one product and optionally one order (`stock_movements.order_id` is nullable). A product can have no category or one category.
