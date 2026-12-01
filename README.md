# Arena Jersey — Toko Online Jersey Bola Original

Website e-commerce **Jersey Bola Original** berbahasa Indonesia dengan desain *mobile-first*, dibangun menggunakan **Next.js (App Router)**, **Tailwind CSS**, **Supabase**, **Midtrans Snap (Sandbox)**, dan **Biteship API**.

---

## Fitur Utama

### Halaman Publik
- **Beranda (`/`)**: Banner koleksi terbaru, filter cepat per klub, produk unggulan, dan 8 katalog jersey original.
- **Katalog (`/katalog`)**: Filter klub, ukuran (`S`–`XXL`), rentang harga, pencarian kata kunci, serta pengurutan harga.
- **Detail Produk (`/produk/[slug]`)**: Galeri foto produk, pilihan ukuran dengan info stok langsung, pemilih jumlah, dan tombol **Tambah ke Keranjang** / **Beli Langsung**.
- **Keranjang (`/keranjang`)**: Disimpan di `localStorage` browser, mendukung ubah jumlah dan hapus item.
- **Checkout (`/checkout`)**: Form alamat lengkap (nama, HP, email, alamat, provinsi, kota, kecamatan, kode pos), hitung ongkir otomatis via **Biteship**, dan pembayaran **Midtrans Snap** (QRIS, Virtual Account, e-wallet).
- **Sukses Pembayaran (`/checkout/sukses`)** & **Pesanan Saya (`/pesanan-saya`)**: Melihat status pesanan yang disimpan di browser melalui API server.
- **Cek Resi & Lacak Pesanan (`/lacak`)**:
  - **Mode 1 (Cek Resi Kurir)**: Input nomor resi + pilih kurir untuk melihat riwayat perjalanan paket lewat Biteship/BinderByte.
  - **Mode 2 (Lacak Pesanan)**: Input nomor pesanan + nomor HP (normalisasi otomatis `08xx`, `628xx`, `+628xx`), menampilkan status, resi, kurir, dan timeline. Data pribadi disensor otomatis (nama disingkat, alamat hanya kota/provinsi) dan dilindungi *rate limit* untuk mencegah tebak-tebakan.

### Keamanan Database & Backend
- **Row Level Security (RLS)** aktif di seluruh tabel (`products`, `product_variants`, `orders`, `order_items`, `shipments`).
- Data pesanan (`orders`, `order_items`, `shipments`) tidak dapat diakses langsung dari browser; seluruh query berjalan lewat **API Route server** dengan `SUPABASE_SERVICE_ROLE_KEY`.
- Webhook Midtrans memverifikasi signature SHA-512 sebelum mengubah status pesanan menjadi `paid` dan mengurangi stok varian secara atomik.

### Panel Admin (`/admin`)
- Autentikasi menggunakan **Supabase Auth**.
- Kelola produk, harga, dan stok per ukuran.
- Lihat daftar pesanan, filter status, ubah status pesanan, serta input nomor resi & kurir pengiriman.

---

## 1. Instalasi Lokal

```bash
npm install
cp .env.example .env.local
```

Jalankan server development:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

> **Catatan:** Tanpa konfigurasi Supabase/Biteship sekalipun, halaman Beranda, Katalog, Detail Produk, Keranjang, dan estimasi ongkir simulasi tetap dapat dipratinjau menggunakan 8 produk contoh bawaan. Untuk fitur Checkout, Webhook, Lacak Pesanan, dan Admin, ikuti langkah setup di bawah ini.

---

## 2. Setup Supabase (Database & Auth Admin)

1. Buka [Supabase Dashboard](https://supabase.com/dashboard) lalu klik **New Project**.
2. Masuk ke menu **SQL Editor** → **New Query**, lalu jalankan isi file [`supabase/schema.sql`](supabase/schema.sql).
   - File ini membuat 5 tabel: `products`, `product_variants`, `orders`, `order_items`, `shipments`, fungsi atomik `deduct_order_stock`, serta mengaktifkan **Row Level Security (RLS)**.
3. Jalankan juga isi file [`supabase/seed.sql`](supabase/seed.sql) di SQL Editor untuk mengisi **8 produk jersey contoh** beserta varian ukuran dan stoknya.
4. Masuk ke **Project Settings → API**, lalu salin ke `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` (Project URL)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`anon` / `public` key)
   - `SUPABASE_SERVICE_ROLE_KEY` (`service_role` secret key — **jangan pernah terekspos ke client**)
5. **Membuat Akun Admin**:
   - Buka menu **Authentication → Users → Add user → Create new user**.
   - Masukkan email & password admin (misal `admin@arenajersey.id`), centang *Auto Confirm User*.
   - Masukkan email tersebut ke `ADMIN_ALLOWED_EMAILS=admin@arenajersey.id` di `.env.local`.

---

## 3. Setup Midtrans (Mode Sandbox)

1. Daftar atau masuk ke [Midtrans Dashboard Sandbox](https://dashboard.sandbox.midtrans.com/).
2. Pastikan toggle environment berada pada mode **Sandbox**.
3. Masuk ke **Settings → Access Keys**, lalu salin ke `.env.local`:
   - `MIDTRANS_IS_PRODUCTION=false`
   - `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=false`
   - `MIDTRANS_SERVER_KEY=SB-Mid-server-...`
   - `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-...`
4. **Konfigurasi Webhook (Payment Notification URL)**:
   - Masuk ke **Settings → Configuration** (atau **Payment Notification URL**).
   - Isi Notification URL dengan URL publik endpoint webhook Anda:
     ```
     https://domain-anda.com/api/midtrans/webhook
     ```
   - Jika sedang menguji di komputer lokal (`localhost:3000`), gunakan tunnel seperti **ngrok** (`ngrok http 3000`) lalu tempelkan URL `https://xxxx.ngrok-free.app/api/midtrans/webhook`.
5. Untuk simulasi pembayaran Sandbox (VA, QRIS, GoPay, dll.), Anda dapat memakai [Midtrans Payment Simulator](https://simulator.sandbox.midtrans.com/).

---

## 4. Setup Biteship (Ongkir & Cek Resi)

1. Daftar atau masuk ke [Biteship Dashboard](https://biteship.com/).
2. Masuk ke menu **Integrations / API Key**, buat API Key baru, lalu masukkan ke `.env.local`:
   - `BITESHIP_API_KEY=biteship_...`
   - `BITESHIP_ORIGIN_POSTAL_CODE=10110` (sesuaikan dengan kode pos gudang/toko Anda)
   - `BITESHIP_COURIERS=jne,jnt,sicepat,anteraja,pos`
3. *(Opsional)* Jika ingin menggunakan **BinderByte** sebagai alternatif pelacakan resi pada Mode 1 (`/lacak`), isi juga:
   - `BINDERBYTE_API_KEY=...`

---

## Struktur API Route

| Endpoint | Metode | Fungsi |
|---|---|---|
| `/api/shipping/rates` | `POST` | Mengambil tarif ongkos kirim otomatis dari Biteship |
| `/api/checkout` | `POST` | Validasi stok, buat order & order_items, minta token Midtrans Snap |
| `/api/midtrans/webhook` | `POST` | Verifikasi signature Midtrans, ubah status ke `paid`, kurangi stok |
| `/api/track` | `GET` | Lacak resi (Mode 1) atau lacak pesanan + sensor PII + rate limit (Mode 2) |
| `/api/orders/status` | `POST` | Lookup status pesanan server-side untuk `/checkout/sukses` & `/pesanan-saya` |
| `/api/admin/products` | `GET`, `POST` | Kelola daftar produk & tambah jersey baru (khusus Admin) |
| `/api/admin/products/[id]` | `PATCH`, `DELETE` | Update harga & stok varian produk (khusus Admin) |
| `/api/admin/orders` | `GET` | Daftar pesanan lengkap untuk Admin |
| `/api/admin/orders/[id]` | `PATCH` | Update status pesanan, kurir, dan nomor resi |
