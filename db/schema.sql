CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  price_cents INT NOT NULL CHECK (price_cents >= 0),
  unit TEXT NOT NULL DEFAULT 'each',
  emoji TEXT NOT NULL DEFAULT '🛒',
  -- The CHECK is what makes overselling impossible: a concurrent order that
  -- would push stock below zero fails and the whole order rolls back.
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_threshold INT NOT NULL DEFAULT 5,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  fulfilment TEXT NOT NULL CHECK (fulfilment IN ('pickup', 'delivery')),
  address TEXT,
  note TEXT,
  total_cents INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'preparing', 'ready', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  unit_cents INT NOT NULL,
  qty INT NOT NULL CHECK (qty > 0)
);

CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (password_hash IS NOT NULL OR google_sub IS NOT NULL)
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id);

ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Product photos live in Cloudinary. products.image_url is the delivery URL,
-- image_public_id lets the app replace or delete the file later.
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_public_id TEXT;

-- Admin password once it has been changed in the app (scrypt hash). One row only.
-- No row means ADMIN_PASSWORD from the environment is the password.
CREATE TABLE IF NOT EXISTS admin_credentials (
  id            INT PRIMARY KEY CHECK (id = 1),
  password_hash TEXT NOT NULL,
  changed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
