CREATE TABLE public.menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT NOT NULL DEFAULT '',
  calories INTEGER NOT NULL DEFAULT 0,
  spice INTEGER NOT NULL DEFAULT 1,
  image TEXT NOT NULL DEFAULT '',
  available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;

ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view menu" ON public.menu_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can add menu items" ON public.menu_items FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Anyone can edit menu items" ON public.menu_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Anyone can delete menu items" ON public.menu_items FOR DELETE TO anon, authenticated USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;

INSERT INTO public.menu_items (id, name, category, price, description, ingredients, calories, spice, image, available) VALUES
('m1', 'Angaara Paneer Tikka', 'Angaara Grills', 189, 'Charcoal-charred paneer in a fiery red masala marinade.', 'Paneer, curd, red chilli, garlic, capsicum, onion, mustard oil', 420, 2, '', true),
('m2', 'Tandoori Chicken Angaar', 'Angaara Grills', 259, 'Half bird flame-grilled with our signature angaara rub.', 'Chicken, curd, kashmiri chilli, ginger-garlic, garam masala, lemon', 610, 3, '', true),
('m3', 'Dahi Puri Chaat', 'Chaat', 99, 'Crisp puris loaded with chilled dahi, chutneys and pomegranate.', 'Puri, curd, potato, tamarind chutney, mint chutney, sev, pomegranate', 280, 1, '', true),
('m4', 'Tawa Aloo Tikki Chaat', 'Chaat', 89, 'Griddle-crisped potato tikki smothered in chutney and curd.', 'Potato, peas, chaat masala, curd, chutneys, onion, coriander', 340, 2, '', true),
('m5', 'Angaara Chicken Roll', 'Rolls', 159, 'Smoky chicken tikka rolled in flaky paratha with onion salad.', 'Chicken, paratha, onion, green chutney, chilli sauce, lemon', 520, 3, '', true),
('m6', 'Paneer Kathi Roll', 'Rolls', 139, 'Masala paneer and capsicum wrapped hot off the tawa.', 'Paneer, paratha, capsicum, onion, tikka masala, mint chutney', 480, 2, '', true),
('m7', 'Butter Pav Bhaji', 'Street Mains', 129, 'Slow-mashed bhaji with a generous butter melt and toasted pav.', 'Potato, tomato, peas, capsicum, pav bhaji masala, butter, pav', 560, 2, '', true),
('m8', 'Kulhad Masala Chai', 'Drinks', 35, 'Strong ginger-cardamom chai served in a clay kulhad.', 'Milk, assam tea, ginger, cardamom, sugar', 120, 1, '', true);