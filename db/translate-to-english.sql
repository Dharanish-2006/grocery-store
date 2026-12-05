-- One-off: renames the original French sample products to English.
-- Keeps ids, prices, stock and order history. Safe to run more than once.
UPDATE products AS p SET name = v.name, category = v.category, unit = v.unit
FROM (VALUES
  ('Baguette tradition',       'Traditional baguette',    'Bakery',      'each'),
  ('Croissant pur beurre',     'Butter croissant',        'Bakery',      'each'),
  ('Pommes Gala',              'Gala apples',             'Fruit & veg', 'kg'),
  ('Bananes',                  'Bananas',                 'Fruit & veg', 'kg'),
  ('Tomates grappe',           'Vine tomatoes',           'Fruit & veg', 'kg'),
  ('Carottes',                 'Carrots',                 'Fruit & veg', 'kg'),
  ('Lait demi-écrémé 1 L',     'Semi-skimmed milk 1 L',   'Dairy',       'bottle'),
  ('Beurre doux 250 g',        'Salted butter 250 g',     'Dairy',       'block'),
  ('Camembert de Normandie',   'Camembert',               'Dairy',       'each'),
  ('Œufs plein air x6',        'Free-range eggs x6',      'Dairy',       'box'),
  ('Poulet fermier',           'Farm chicken',            'Butcher',     'kg'),
  ('Pâtes spaghetti 500 g',    'Spaghetti 500 g',         'Pantry',      'pack'),
  ('Riz basmati 1 kg',         'Basmati rice 1 kg',       'Pantry',      'bag'),
  ('Café moulu 250 g',         'Ground coffee 250 g',     'Pantry',      'pack'),
  ('Eau minérale 6 x 1,5 L',   'Mineral water 6 x 1.5 L', 'Drinks',      'pack')
) AS v(old_name, name, category, unit)
WHERE p.name = v.old_name;
