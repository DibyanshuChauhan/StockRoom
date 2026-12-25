-- 1. Available products below 1,000, most expensive first.
SELECT
    id,
    name,
    price,
    stock
FROM
    products
WHERE
    stock > 0
    AND price < 1000
ORDER BY
    price DESC;

-- 2. Customers whose city is unknown (NULL is not an ordinary equality value).
SELECT
    id,
    name,
    email
FROM
    customers
WHERE
    city IS NULL
ORDER BY
    name;

-- 3. Every product with its category name (INNER JOIN excludes uncategorized products).
SELECT
    p.id,
    p.name,
    c.name AS category
FROM
    products p
    INNER JOIN categories c ON c.id = p.category_id
ORDER BY
    p.name;

-- 4. Categories that currently have no products.
SELECT
    c.id,
    c.name
FROM
    categories c
    LEFT JOIN products p ON p.category_id = c.id
WHERE
    p.id IS NULL
ORDER BY
    c.name;

-- COUNT(*) is 1 for Esha with no orders because LEFT JOIN still emits one NULL-extended customer row; COUNT(o.id) counts 0 non-NULL order IDs.
SELECT
    c.id,
    c.name,
    COUNT(o.id) AS order_count
FROM
    customers c
    LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY
    c.id,
    c.name
ORDER BY
    c.name;

-- 6. Total value for every order, including orders with no line items.
SELECT
    o.id,
    o.status,
    COALESCE(SUM(oi.quantity * oi.unit_price), 0) :: numeric(12, 2) AS order_total
FROM
    orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
GROUP BY
    o.id
ORDER BY
    o.id;

-- The 2,000 condition cannot go in WHERE because WHERE filters individual rows before SUM creates customer groups; aggregate filters belong in HAVING.
SELECT
    c.id,
    c.name,
    SUM(oi.quantity * oi.unit_price) :: numeric(12, 2) AS paid_spend
FROM
    customers c
    JOIN orders o ON o.customer_id = c.id
    JOIN order_items oi ON oi.order_id = o.id
WHERE
    o.status = 'paid'
GROUP BY
    c.id,
    c.name
HAVING
    SUM(oi.quantity * oi.unit_price) > 2000
ORDER BY
    paid_spend DESC;

-- 8. Products with no line item in any paid order.
SELECT
    p.id,
    p.name
FROM
    products p
WHERE
    NOT EXISTS (
        SELECT
            1
        FROM
            order_items oi
            JOIN orders o ON o.id = oi.order_id
        WHERE
            oi.product_id = p.id
            AND o.status = 'paid'
    )
ORDER BY
    p.name;

-- 9. Revenue by month, counting paid orders only.
SELECT
    date_trunc('month', o.created_at) AS month,
    SUM(oi.quantity * oi.unit_price) :: numeric(14, 2) AS revenue
FROM
    orders o
    JOIN order_items oi ON oi.order_id = o.id
WHERE
    o.status = 'paid'
GROUP BY
    1
ORDER BY
    1;

-- 10. Products priced above the average in their category.
WITH category_averages AS (
    SELECT
        category_id,
        AVG(price) AS average_price
    FROM
        products
    GROUP BY
        category_id
)
SELECT
    p.id,
    p.name,
    p.price,
    a.average_price
FROM
    products p
    JOIN category_averages a ON a.category_id = p.category_id
WHERE
    p.price > a.average_price
ORDER BY
    p.name;

-- 11. The latest order for each customer; customers without orders have no row in this result.
SELECT
    customer_id,
    customer_name,
    id AS order_id,
    status,
    created_at
FROM
    (
        SELECT
            c.id AS customer_id,
            c.name AS customer_name,
            o.id,
            o.status,
            o.created_at,
            ROW_NUMBER() OVER (
                PARTITION BY c.id
                ORDER BY
                    o.created_at DESC,
                    o.id DESC
            ) AS position
        FROM
            customers c
            JOIN orders o ON o.customer_id = c.id
    ) ranked
WHERE
    position = 1
ORDER BY
    customer_name;

-- 12. Running monthly paid revenue.
WITH monthly AS (
    SELECT
        date_trunc('month', o.created_at) AS month,
        SUM(oi.quantity * oi.unit_price) AS revenue
    FROM
        orders o
        JOIN order_items oi ON oi.order_id = o.id
    WHERE
        o.status = 'paid'
    GROUP BY
        1
)
SELECT
    month,
    revenue :: numeric(14, 2) AS revenue,
    SUM(revenue) OVER (
        ORDER BY
            month ROWS BETWEEN UNBOUNDED PRECEDING
            AND CURRENT ROW
    ) :: numeric(14, 2) AS running_revenue
FROM
    monthly
ORDER BY
    month;
