-- ============================================================
--  WHITRAY EMPIRE — Supabase Database Setup
--  Paste this entire file into your Supabase SQL Editor and run.
-- ============================================================

-- ── 1. PROFILES (extends auth.users) ──────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL DEFAULT '',
  email      TEXT NOT NULL DEFAULT '',
  phone      TEXT DEFAULT '',
  address    TEXT DEFAULT '',
  is_admin   BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile row whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name',  ''),
    COALESCE(NEW.email,                         ''),
    COALESCE(NEW.raw_user_meta_data->>'phone',  '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 2. PRODUCTS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.products (
  id          TEXT PRIMARY KEY DEFAULT 'p_' || substr(gen_random_uuid()::text, 1, 8),
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  price       NUMERIC NOT NULL DEFAULT 0,
  stock       INTEGER NOT NULL DEFAULT 0,
  sizes       TEXT[] DEFAULT '{}',
  image       TEXT DEFAULT '',
  description TEXT DEFAULT '',
  featured    BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. ORDERS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.orders (
  id             TEXT PRIMARY KEY,
  customer_id    UUID REFERENCES auth.users(id),
  customer_name  TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  customer_phone TEXT NOT NULL,
  address        TEXT NOT NULL,
  total          NUMERIC NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT DEFAULT 'whatsapp',
  currency       TEXT DEFAULT 'NGN',
  notes          TEXT DEFAULT '',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. ORDER ITEMS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_items (
  id         BIGSERIAL PRIMARY KEY,
  order_id   TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT,
  name       TEXT NOT NULL,
  price      NUMERIC NOT NULL,
  qty        INTEGER NOT NULL DEFAULT 1,
  size       TEXT DEFAULT '',
  image      TEXT DEFAULT ''
);

-- ============================================================
--  ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Helper: check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- PROFILES
DROP POLICY IF EXISTS "Users view own profile"   ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins view all profiles" ON public.profiles;
CREATE POLICY "Users view own profile"   ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins view all profiles" ON public.profiles FOR SELECT USING (public.is_admin());

-- PRODUCTS (public read, admin write)
DROP POLICY IF EXISTS "Anyone can read products"   ON public.products;
DROP POLICY IF EXISTS "Admins insert products"     ON public.products;
DROP POLICY IF EXISTS "Admins update products"     ON public.products;
DROP POLICY IF EXISTS "Admins delete products"     ON public.products;
CREATE POLICY "Anyone can read products"   ON public.products FOR SELECT USING (true);
CREATE POLICY "Admins insert products"     ON public.products FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins update products"     ON public.products FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins delete products"     ON public.products FOR DELETE USING (public.is_admin());

-- ORDERS (guests and users can insert; users see own; admins see all)
DROP POLICY IF EXISTS "Anyone can place order"     ON public.orders;
DROP POLICY IF EXISTS "Users view own orders"      ON public.orders;
DROP POLICY IF EXISTS "Admins update orders"       ON public.orders;
CREATE POLICY "Anyone can place order"     ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Users view own orders"      ON public.orders FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());
CREATE POLICY "Admins update orders"       ON public.orders FOR UPDATE USING (public.is_admin());

-- ORDER ITEMS
DROP POLICY IF EXISTS "Anyone can insert items"    ON public.order_items;
DROP POLICY IF EXISTS "Users view own items"       ON public.order_items;
CREATE POLICY "Anyone can insert items"    ON public.order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Users view own items"       ON public.order_items FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.orders
    WHERE orders.id = order_items.order_id
      AND (orders.customer_id = auth.uid() OR public.is_admin())
  )
);

-- ============================================================
--  STORAGE BUCKET FOR PRODUCT IMAGES
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images"   ON storage.objects;
DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete product images" ON storage.objects;
CREATE POLICY "Public read product images"   ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "Admins upload product images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
CREATE POLICY "Admins update product images" ON storage.objects FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());
CREATE POLICY "Admins delete product images" ON storage.objects FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

-- ============================================================
--  SEED PRODUCTS  (safe to re-run — uses ON CONFLICT DO NOTHING)
-- ============================================================
INSERT INTO public.products (id, name, category, price, stock, sizes, image, description, featured) VALUES
('p1',  'Classic White Kaftan',  'mens-kaftan', 25000, 12, ARRAY['S','M','L','XL','XXL'], 'https://images.unsplash.com/photo-1603217039863-aa0c865404f7?w=500&auto=format&fit=crop&q=75',  'Crafted from premium airy cotton blend, this timeless white kaftan bridges formal and semi-formal occasions with effortless authority.', true),
('p2',  'Black Edition Kaftan',  'mens-kaftan', 28000,  8, ARRAY['S','M','L','XL'],        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=75',  'The quintessential black kaftan — bold, elegant, and commanding. Perfect for evening occasions.', false),
('p3',  'Brown Luxury Kaftan',   'mens-kaftan', 22000, 15, ARRAY['M','L','XL','XXL'],       'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=400&auto=format&fit=crop&q=75',  'Rich earthy brown tones in a semi-formal kaftan that speaks of refinement.', false),
('p4',  'Ankara Elegance Dress', 'ladies-wear', 18000, 10, ARRAY['XS','S','M','L','XL'],    'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=500&auto=format&fit=crop&q=75',  'Vibrant African print dress that celebrates every woman''s elegance.', true),
('p5',  'Casual Chic Dress',     'ladies-wear', 15000, 20, ARRAY['XS','S','M','L'],         'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400&auto=format&fit=crop&q=75',  'Effortless daytime chic — a versatile dress that transitions from brunch to business.', false),
('p6',  'Evening Gown',          'ladies-wear', 35000,  5, ARRAY['S','M','L','XL'],         'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&auto=format&fit=crop&q=75',  'Breathtaking evening gown crafted for the woman who commands attention.', false),
('p7',  'Remy Clip-In 18"',      'luxury-hair', 45000, 18, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&auto=format&fit=crop&q=75',  '100% Remy human-hair clip-ins — natural, seamless, and breathtakingly beautiful.', true),
('p8',  'Volume Bundle Pack',    'luxury-hair', 38000, 22, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400&auto=format&fit=crop&q=75',  'Full-bodied volume bundle for the ultimate transformation.', false),
('p9',  'Signature Rose',        'perfume',     12000, 30, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1588514741020-e2f61e9a1e0d?w=500&auto=format&fit=crop&q=75',  'Sultry floral notes that leave a memorable trail. Long-lasting luxury fragrance.', true),
('p10', 'Oud Mystique',          'perfume',     15000, 25, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&auto=format&fit=crop&q=75',  'Warm oriental oud accord layered with amber and musk.', false),
('p11', 'Floral Breeze',         'perfume',      9500, 40, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1547887538-047f01e65f9f?w=400&auto=format&fit=crop&q=75',  'Light, airy florals perfect for daytime wear.', false),
('p12', 'Heat-Friendly Bundle',  'luxury-hair', 42000, 14, ARRAY[]::TEXT[],                 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=400&auto=format&fit=crop&q=75',  'Premium heat-styled bundle that holds shape beautifully.', false)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
--  MAKE FIRST ADMIN USER
--  After running the above, sign up on the site with your
--  admin email, then run THIS line (replace the email):
-- ============================================================
-- UPDATE public.profiles SET is_admin = true
-- WHERE email = 'your-admin-email@example.com';
