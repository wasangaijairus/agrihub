-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    phone TEXT,
    user_type TEXT CHECK (user_type IN ('farmer', 'buyer', 'admin')) NOT NULL DEFAULT 'buyer',
    avatar_url TEXT,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- REGIONS TABLE
CREATE TABLE IF NOT EXISTS public.regions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL,
    unit TEXT DEFAULT 'kg',
    quantity INTEGER DEFAULT 0,
    category_id UUID REFERENCES public.categories(id),
    region_id UUID REFERENCES public.regions(id),
    district TEXT,
    address TEXT,
    image_url TEXT,
    images TEXT[],
    status TEXT CHECK (status IN ('active', 'pending', 'rejected', 'sold')) DEFAULT 'pending',
    is_approved BOOLEAN DEFAULT false,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    buyer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    farmer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    status TEXT CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'rejected')) DEFAULT 'pending',
    delivery_method TEXT,
    delivery_address TEXT,
    delivery_phone TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CART ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key TEXT UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default regions
INSERT INTO public.regions (name, description) VALUES
    ('central', 'Central Region'),
    ('eastern', 'Eastern Region'),
    ('western', 'Western Region'),
    ('northern', 'Northern Region')
ON CONFLICT (name) DO NOTHING;

-- Insert default categories
INSERT INTO public.categories (name, description, icon) VALUES
    ('crops', 'Fresh crops', 'fa-seedling'),
    ('vegetables', 'Fresh vegetables', 'fa-carrot'),
    ('fruits', 'Fresh fruits', 'fa-apple-alt'),
    ('livestock', 'Animals', 'fa-cow'),
    ('poultry', 'Poultry', 'fa-drumstick-bite'),
    ('dairy', 'Dairy products', 'fa-cheese'),
    ('seeds', 'Seeds', 'fa-leaf'),
    ('other', 'Other', 'fa-box')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- Profile policies
DROP POLICY IF EXISTS "public_read_profiles" ON public.profiles;
CREATE POLICY "public_read_profiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "user_insert_profile" ON public.profiles;
CREATE POLICY "user_insert_profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "user_update_profile" ON public.profiles;
CREATE POLICY "user_update_profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Product policies
DROP POLICY IF EXISTS "public_read_products" ON public.products;
CREATE POLICY "public_read_products" ON public.products FOR SELECT USING (status = 'active' AND is_approved = true);

DROP POLICY IF EXISTS "user_insert_products" ON public.products;
CREATE POLICY "user_insert_products" ON public.products FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "user_update_products" ON public.products;
CREATE POLICY "user_update_products" ON public.products FOR UPDATE USING (farmer_id = auth.uid());

-- Order policies
DROP POLICY IF EXISTS "user_read_orders" ON public.orders;
CREATE POLICY "user_read_orders" ON public.orders FOR SELECT USING (buyer_id = auth.uid() OR farmer_id = auth.uid());

DROP POLICY IF EXISTS "user_insert_orders" ON public.orders;
CREATE POLICY "user_insert_orders" ON public.orders FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Notification policies
DROP POLICY IF EXISTS "user_read_notifications" ON public.notifications;
CREATE POLICY "user_read_notifications" ON public.notifications FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_insert_notifications" ON public.notifications;
CREATE POLICY "user_insert_notifications" ON public.notifications FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Cart policies
DROP POLICY IF EXISTS "user_cart" ON public.cart_items;
CREATE POLICY "user_cart" ON public.cart_items FOR ALL USING (user_id = auth.uid());

-- Trigger to create profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, user_type)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name',
        COALESCE(NEW.raw_user_meta_data->>'user_type', 'buyer')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
