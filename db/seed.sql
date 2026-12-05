INSERT INTO products (name, category, price_cents, unit, emoji, stock, low_stock_threshold)
SELECT * FROM (VALUES
  ('Traditional baguette', 'Bakery', 130, 'each', '🥖', 40, 10),
  ('Butter croissant', 'Bakery', 115, 'each', '🥐', 30, 8),
  ('Gala apples', 'Fruit & veg', 299, 'kg', '🍎', 25, 6),
  ('Bananas', 'Fruit & veg', 189, 'kg', '🍌', 20, 6),
  ('Vine tomatoes', 'Fruit & veg', 349, 'kg', '🍅', 18, 5),
  ('Carrots', 'Fruit & veg', 159, 'kg', '🥕', 30, 8),
  ('Semi-skimmed milk 1 L', 'Dairy', 109, 'bottle', '🥛', 60, 12),
  ('Salted butter 250 g', 'Dairy', 235, 'block', '🧈', 35, 8),
  ('Camembert', 'Dairy', 289, 'each', '🧀', 22, 5),
  ('Free-range eggs x6', 'Dairy', 275, 'box', '🥚', 45, 10),
  ('Farm chicken', 'Butcher', 899, 'kg', '🍗', 12, 4),
  ('Spaghetti 500 g', 'Pantry', 139, 'pack', '🍝', 50, 10),
  ('Basmati rice 1 kg', 'Pantry', 249, 'bag', '🍚', 28, 6),
  ('Ground coffee 250 g', 'Pantry', 399, 'pack', '☕', 4, 6),
  ('Mineral water 6 x 1.5 L', 'Drinks', 399, 'pack', '💧', 24, 6)
) AS v(name, category, price_cents, unit, emoji, stock, low_stock_threshold)
WHERE NOT EXISTS (SELECT 1 FROM products);
