-- INTENTIONAL BENCHMARK FIXTURE — DO NOT DEPLOY

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL
);

CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INT,
  total FLOAT,
  stock_qty INT,
  status TEXT,
  created_at TIMESTAMP
);
