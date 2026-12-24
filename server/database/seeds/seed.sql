-- Optional safe development additions; starter.sql already has the core sample records.
INSERT INTO
    categories (name)
VALUES
    ('Consumables') ON CONFLICT (name) DO NOTHING;

INSERT INTO
    customers (name, email, city)
VALUES
    (
        'Test Customer',
        'test-customer@example.test',
        'Hyderabad'
    ) ON CONFLICT (email) DO NOTHING;