-- ============================================================================
-- Garudakit / JerseyBola Original Store - Supabase Database Schema
-- Jalankan SQL ini di Supabase SQL Editor (Project -> SQL Editor -> New Query)
-- ============================================================================

-- Aktifkan ekstensi UUID jika belum aktif
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABEL PRODUCTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  club TEXT NOT NULL,
  league TEXT NOT NULL DEFAULT '',
  season TEXT NOT NULL DEFAULT '2024/2025',
  category TEXT NOT NULL DEFAULT 'Home', -- Home, Away, Third, Goalkeeper, Special
  price INTEGER NOT NULL CHECK (price >= 0),
  description TEXT NOT NULL DEFAULT '',
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  weight_grams INTEGER NOT NULL DEFAULT 250 CHECK (weight_grams > 0),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_club ON public.products (club);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products (is_active);

-- ============================================================================
-- 2. TABEL PRODUCT_VARIANTS (Ukuran + Stok)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size TEXT NOT NULL, -- S, M, L, XL, XXL
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sku TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, size)
);

CREATE INDEX IF NOT EXISTS idx_variants_product_id ON public.product_variants (product_id);

-- ============================================================================
-- 3. TABEL ORDERS
-- Status pesanan:
--   pending     -> menunggu bayar
--   paid        -> sudah dibayar (otomatis dari webhook Midtrans)
--   processing  -> diproses / dikemas
--   shipped     -> dikirim (sudah ada nomor resi)
--   completed   -> selesai
--   cancelled   -> dibatalkan / kadaluarsa
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL, -- disimpan dalam format ternormalisasi: 628xxxxxxxxxx
  customer_email TEXT NOT NULL,
  address TEXT NOT NULL,
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  shipping_cost INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  courier TEXT NOT NULL,
  courier_service TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled')
  ),
  payment_status TEXT NOT NULL DEFAULT 'pending',
  midtrans_snap_token TEXT,
  midtrans_order_id TEXT UNIQUE,
  stock_deducted BOOLEAN NOT NULL DEFAULT false,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders (order_number);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON public.orders (customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

-- ============================================================================
-- 4. TABEL ORDER_ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  total_price INTEGER NOT NULL CHECK (total_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- ============================================================================
-- 5. TABEL SHIPMENTS (Resi, Kurir, Status Pengiriman)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  waybill_number TEXT NOT NULL DEFAULT '',
  courier TEXT NOT NULL,
  courier_service TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, packed, in_transit, delivered
  tracking_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  shipped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shipments_waybill ON public.shipments (waybill_number);
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON public.shipments (order_id);

-- ============================================================================
-- TRIGGER UPDATED_AT OTOMATIS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_shipments_updated_at ON public.shipments;
CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- FUNGSI ATOMIK UNTUK KURANGI STOK SAAT PEMBAYARAN SUKSES (Dipanggil Webhook)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.deduct_order_stock(p_order_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_already_deducted BOOLEAN;
  v_item RECORD;
BEGIN
  SELECT stock_deducted INTO v_already_deducted
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF v_already_deducted THEN
    RETURN TRUE;
  END IF;

  FOR v_item IN
    SELECT variant_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
  LOOP
    UPDATE public.product_variants
    SET stock = GREATEST(0, stock - v_item.quantity)
    WHERE id = v_item.variant_id;
  END LOOP;

  UPDATE public.orders
  SET stock_deducted = TRUE
  WHERE id = p_order_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Data pesanan (orders, order_items, shipments) TIDAK bisa diakses dari browser.
-- Semua akses order hanya melalui API route server menggunakan SERVICE_ROLE_KEY.
-- ============================================================================
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

-- Policy Publik untuk Katalog (Hanya Baca Produk Aktif & Variannya)
DROP POLICY IF EXISTS "Public can read active products" ON public.products;
CREATE POLICY "Public can read active products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Public can read variants of active products" ON public.product_variants;
CREATE POLICY "Public can read variants of active products"
  ON public.product_variants
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id AND p.is_active = true
    )
  );

-- Tidak ada policy SELECT/INSERT/UPDATE/DELETE untuk anon/authenticated pada
-- tabel orders, order_items, dan shipments.
-- Service Role (server-side API routes) otomatis melewati RLS.

-- ============================================================================
-- STORAGE BUCKET UNTUK FOTO PRODUK (Opsional - otomatis dibuat saat upload)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;
