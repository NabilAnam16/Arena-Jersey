-- ============================================================================
-- Data Contoh: 8 Produk Jersey Bola Original + Varian Ukuran & Stok
-- Jalankan setelah supabase/schema.sql
-- ============================================================================

INSERT INTO public.products (id, name, slug, club, league, season, category, price, description, images, weight_grams, is_featured, is_active)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Jersey Timnas Indonesia Home 2024/25 Player Issue',
    'timnas-indonesia-home-2024-25',
    'Timnas Indonesia',
    'Internasional',
    '2024/2025',
    'Home',
    1299000,
    'Jersey resmi Timnas Indonesia Home edisi 2024/25 varian Player Issue dari Erspo. Menggunakan bahan jacquard breathable berteknologi quick-dry dengan emblem Garuda 3D heat-press resmi PSSI. Nyaman dipakai bertanding maupun koleksi suporter sejati.',
    '["/images/jerseys/indonesia-home-1.svg", "/images/jerseys/indonesia-home-2.svg"]'::jsonb,
    250,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Jersey Real Madrid Home 2024/25 Authentic',
    'real-madrid-home-2024-25',
    'Real Madrid',
    'La Liga',
    '2024/2025',
    'Home',
    1499000,
    'Jersey kandang resmi Real Madrid musim 2024/25 dengan warna putih ikonik dan pola houndstooth halus terinspirasi tradisi Madrid. Dilengkapi teknologi Adidas HEAT.RDY untuk sirkulasi udara maksimal serta logo klub woven autentik.',
    '["/images/jerseys/real-madrid-home-1.svg", "/images/jerseys/real-madrid-home-2.svg"]'::jsonb,
    260,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Jersey Manchester United Home 2024/25',
    'manchester-united-home-2024-25',
    'Manchester United',
    'Premier League',
    '2024/2025',
    'Home',
    1450000,
    'Jersey Manchester United Home 2024/25 original Adidas dengan gradasi merah menyala dan aksen garis merah cerah di bagian sisi. Bahan AEROREADY menyerap keringat dengan cepat, lengkap dengan detail kerah kru klasik Old Trafford.',
    '["/images/jerseys/man-united-home-1.svg", "/images/jerseys/man-united-home-2.svg"]'::jsonb,
    250,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Jersey FC Barcelona Home 2024/25 Stadium',
    'fc-barcelona-home-2024-25',
    'FC Barcelona',
    'La Liga',
    '2024/2025',
    'Home',
    1499000,
    'Merayakan 125 tahun sejarah Blaugrana, jersey FC Barcelona Home 2024/25 hadir dengan desain dual-tone biru dan merah marun klasik. Menggunakan kain Nike Dri-FIT original dengan emblem klub di tengah dada.',
    '["/images/jerseys/barcelona-home-1.svg", "/images/jerseys/barcelona-home-2.svg"]'::jsonb,
    250,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Jersey Arsenal Away 2024/25 Original',
    'arsenal-away-2024-25',
    'Arsenal',
    'Premier League',
    '2024/2025',
    'Away',
    1399000,
    'Jersey tandang Arsenal 2024/25 berwarna hitam elegan dengan aksen merah dan hijau hasil kolaborasi penghormatan kepada komunitas Afrika di London Utara. Material ringan Adidas AEROREADY dengan badge meriam ikonik.',
    '["/images/jerseys/arsenal-away-1.svg", "/images/jerseys/arsenal-away-2.svg"]'::jsonb,
    250,
    false,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Jersey Liverpool Home 2024/25 Nike Dri-FIT',
    'liverpool-home-2024-25',
    'Liverpool',
    'Premier League',
    '2024/2025',
    'Home',
    1399000,
    'Jersey Liverpool Home 2024/25 dengan motif pinstripe YNWA berwarna kuning emas di atas dasar merah khas Anfield. Dilengkapi teknologi Nike Dri-FIT original, potongan reguler yang nyaman untuk harian maupun olahraga.',
    '["/images/jerseys/liverpool-home-1.svg", "/images/jerseys/liverpool-home-2.svg"]'::jsonb,
    250,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'Jersey AC Milan Home 2024/25 Authentic',
    'ac-milan-home-2024-25',
    'AC Milan',
    'Serie A',
    '2024/2025',
    'Home',
    1349000,
    'Jersey Rossoneri AC Milan Home 2024/25 resmi Puma dengan garis vertikal merah-hitam klasik dan lis putih bersih pada kerah dan lengan. Menggunakan kain dryCELL yang menjaga tubuh tetap sejuk dan kering.',
    '["/images/jerseys/ac-milan-home-1.svg", "/images/jerseys/ac-milan-home-2.svg"]'::jsonb,
    250,
    false,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'Jersey Persib Bandung Home 2024/25 Official',
    'persib-bandung-home-2024-25',
    'Persib Bandung',
    'Liga 1 Indonesia',
    '2024/2025',
    'Home',
    649000,
    'Jersey resmi Maung Bandung Persib Home musim 2024/25 produksi Sportama dengan warna biru kebanggaan dan motif grafis Bandung Kota Juara. Dilengkapi hologram keaslian resmi klub dan bahan microfiber anti-UV.',
    '["/images/jerseys/persib-home-1.svg", "/images/jerseys/persib-home-2.svg"]'::jsonb,
    240,
    true,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- Varian ukuran & stok untuk masing-masing produk
INSERT INTO public.product_variants (product_id, size, stock, sku)
VALUES
  -- 1. Timnas Indonesia
  ('11111111-1111-4111-8111-111111111101', 'S', 8, 'IDN-HM24-S'),
  ('11111111-1111-4111-8111-111111111101', 'M', 15, 'IDN-HM24-M'),
  ('11111111-1111-4111-8111-111111111101', 'L', 12, 'IDN-HM24-L'),
  ('11111111-1111-4111-8111-111111111101', 'XL', 6, 'IDN-HM24-XL'),
  ('11111111-1111-4111-8111-111111111101', 'XXL', 3, 'IDN-HM24-XXL'),

  -- 2. Real Madrid
  ('11111111-1111-4111-8111-111111111102', 'S', 5, 'RMA-HM24-S'),
  ('11111111-1111-4111-8111-111111111102', 'M', 10, 'RMA-HM24-M'),
  ('11111111-1111-4111-8111-111111111102', 'L', 11, 'RMA-HM24-L'),
  ('11111111-1111-4111-8111-111111111102', 'XL', 4, 'RMA-HM24-XL'),
  ('11111111-1111-4111-8111-111111111102', 'XXL', 0, 'RMA-HM24-XXL'),

  -- 3. Manchester United
  ('11111111-1111-4111-8111-111111111103', 'S', 6, 'MUN-HM24-S'),
  ('11111111-1111-4111-8111-111111111103', 'M', 9, 'MUN-HM24-M'),
  ('11111111-1111-4111-8111-111111111103', 'L', 8, 'MUN-HM24-L'),
  ('11111111-1111-4111-8111-111111111103', 'XL', 5, 'MUN-HM24-XL'),

  -- 4. FC Barcelona
  ('11111111-1111-4111-8111-111111111104', 'S', 4, 'FCB-HM24-S'),
  ('11111111-1111-4111-8111-111111111104', 'M', 12, 'FCB-HM24-M'),
  ('11111111-1111-4111-8111-111111111104', 'L', 9, 'FCB-HM24-L'),
  ('11111111-1111-4111-8111-111111111104', 'XL', 3, 'FCB-HM24-XL'),

  -- 5. Arsenal Away
  ('11111111-1111-4111-8111-111111111105', 'S', 7, 'ARS-AW24-S'),
  ('11111111-1111-4111-8111-111111111105', 'M', 10, 'ARS-AW24-M'),
  ('11111111-1111-4111-8111-111111111105', 'L', 6, 'ARS-AW24-L'),
  ('11111111-1111-4111-8111-111111111105', 'XL', 2, 'ARS-AW24-XL'),

  -- 6. Liverpool Home
  ('11111111-1111-4111-8111-111111111106', 'S', 5, 'LIV-HM24-S'),
  ('11111111-1111-4111-8111-111111111106', 'M', 14, 'LIV-HM24-M'),
  ('11111111-1111-4111-8111-111111111106', 'L', 10, 'LIV-HM24-L'),
  ('11111111-1111-4111-8111-111111111106', 'XL', 5, 'LIV-HM24-XL'),

  -- 7. AC Milan Home
  ('11111111-1111-4111-8111-111111111107', 'S', 4, 'ACM-HM24-S'),
  ('11111111-1111-4111-8111-111111111107', 'M', 8, 'ACM-HM24-M'),
  ('11111111-1111-4111-8111-111111111107', 'L', 7, 'ACM-HM24-L'),
  ('11111111-1111-4111-8111-111111111107', 'XL', 4, 'ACM-HM24-XL'),

  -- 8. Persib Bandung Home
  ('11111111-1111-4111-8111-111111111108', 'S', 10, 'PSB-HM24-S'),
  ('11111111-1111-4111-8111-111111111108', 'M', 20, 'PSB-HM24-M'),
  ('11111111-1111-4111-8111-111111111108', 'L', 18, 'PSB-HM24-L'),
  ('11111111-1111-4111-8111-111111111108', 'XL', 9, 'PSB-HM24-XL'),
  ('11111111-1111-4111-8111-111111111108', 'XXL', 4, 'PSB-HM24-XXL')
ON CONFLICT (sku) DO NOTHING;
