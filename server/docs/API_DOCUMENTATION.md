# API documentation

All routes use JSON. Validation failures return 400, missing records 404, duplicate names/stock conflicts/invalid state transitions 409, read-only performance mode rejects writes with 403, and unexpected failures 500 without database details.

| Method and path | Behavior |
| --- | --- |
| `GET /health` | Process health probe. |
| `GET /api/products?search=&categoryId=&sortBy=name&sortOrder=asc&limit=20&offset=0` | Filter, whitelist-sort, and paginate products in PostgreSQL. Returns `{data,total,limit,offset}`. |
| `POST /api/products` | `{name, categoryId?, price, stock?}`; returns 201. |
| `PATCH /api/products/:id` | Patch supplied `name`, `categoryId`, `price`, and/or `stock`. |
| `GET /api/categories` | Category dropdown records. |
| `GET /api/customers?search=&limit=50&offset=0` | Search customers by name/email and return a page as `{data,total,limit,offset}`. Limit is 1–100; offset is nonnegative. |
| `POST /api/orders` | `{customerId, products:[{productId,quantity}]}`; price is read from the database, never accepted from the client. |
| `GET /api/orders?limit=50&offset=0` | Returns a page `{data,total,limit,offset}` of order/customer/status/totals/date rows. Limit is 1–100; offset is nonnegative. |
| `GET /api/orders/:id` | Customer details, item quantities and snapshot prices, and total. |
| `PATCH /api/orders/:id/status` | `{status:"paid"}` or `{status:"cancelled"}`; only pending orders transition. Cancellation restores stock transactionally. |
| `GET /api/reports/summary` | Paid monthly revenue, top five products by paid revenue, and products with stock below 10. |

Product sorting is limited to `price` and `name`; all user values use PostgreSQL parameters. Pagination limit is 1–100 and offset must be nonnegative.
