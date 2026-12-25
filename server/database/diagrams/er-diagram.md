# StockRoom ER diagram

```mermaid
erDiagram
  CATEGORIES ||--o{ PRODUCTS : categorizes
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : appears_in
  PRODUCTS ||--o{ STOCK_MOVEMENTS : records
  ORDERS o|--o{ STOCK_MOVEMENTS : explains
  CATEGORIES { int id PK text name UK }
  PRODUCTS { int id PK int category_id FK text name UK numeric price int stock }
  CUSTOMERS { int id PK text name text email UK text city }
  ORDERS { int id PK int customer_id FK text status timestamptz created_at }
  ORDER_ITEMS { int order_id PK_FK int product_id PK_FK int quantity numeric unit_price }
  STOCK_MOVEMENTS { int id PK int product_id FK int quantity_change text reason int order_id FK timestamptz created_at }
```

Each `||--o{` relation means one record on the left can relate to zero or many records on the right; the crow's-foot side contains multiple records. Every product has zero or one category; a category can have zero or many products. An order has one or more order-item rows; each order item refers to exactly one order and one product. Orders and products therefore have a many-to-many relationship resolved by `order_items`. A product has zero or many stock movements; each movement belongs to exactly one product. An order has zero or many movements, while a movement belongs to zero or one order (restocks may be unlinked).
