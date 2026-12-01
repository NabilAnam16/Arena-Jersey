import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  PackageSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { getActiveProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products, usingSampleFallback } = await getActiveProducts();
  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 4);
  const allClubs = Array.from(new Set(products.map((p) => p.club)));

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.22),_transparent_55%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-16 lg:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                <BadgeCheck className="h-4 w-4" />
                Koleksi Musim 2024/2025 • 100% Original
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.12]">
                Jersey Bola Original{" "}
                <span className="text-emerald-400">Resmi & Berlisensi</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Lengkapi koleksi jersey kebanggaanmu mulai dari Timnas Indonesia,
                Liga 1, hingga klub top Eropa. Dijamin autentik BNWT dengan
                pembayaran QRIS, Virtual Account, & E-Wallet serta cek ongkir
                otomatis ke seluruh Indonesia.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/katalog"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-colors"
                >
                  Jelajahi Katalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/lacak"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
                >
                  <PackageSearch className="h-4 w-4 text-emerald-400" />
                  Cek Resi / Lacak Pesanan
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              {products.slice(0, 2).map((item) => (
                <Link
                  key={item.id}
                  href={`/produk/${item.slug}`}
                  className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-2.5 transition-transform hover:-translate-y-1"
                >
                  <div className="aspect-square overflow-hidden rounded-xl bg-slate-800">
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-bold text-white">
                    {item.club}
                  </p>
                  <p className="text-[11px] text-emerald-400">{item.season}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {usingSampleFallback && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
          Mode pratinjau lokal aktif (menggunakan 8 produk contoh). Hubungkan
          Supabase di <code className="font-mono">.env.local</code> untuk
          menyimpan data ke database.
        </div>
      )}

      {/* Trust Features */}
      <section className="mx-auto max-w-6xl px-4 pt-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Garansi 100% Original
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Produk resmi berlabel BNWT (Brand New With Tag), bukan KW atau
                grade ori.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Ongkir Otomatis Biteship
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Pilih JNE, J&T, SiCepat, atau AnterAja dengan tarif real-time.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pembayaran Midtrans Aman
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Dukung QRIS, Virtual Account Bank, GoPay, ShopeePay & lainnya.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Cepat Klub */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Pilih Berdasarkan Klub
          </h2>
          <Link
            href="/katalog"
            className="text-xs font-bold text-emerald-700 hover:underline sm:text-sm"
          >
            Lihat Semua →
          </Link>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {allClubs.map((club) => (
            <Link
              key={club}
              href={`/katalog?klub=${encodeURIComponent(club)}`}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors sm:text-sm"
            >
              {club}
            </Link>
          ))}
        </div>
      </section>

      {/* Produk Unggulan */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-2xl">
              Jersey Unggulan
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Pilihan terpopuler yang paling banyak diburu kolektor
            </p>
          </div>
          <Link
            href="/katalog"
            className="text-xs font-bold text-emerald-700 hover:underline sm:text-sm"
          >
            Semua Produk →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Katalog Terbaru */}
      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-2xl">
              Semua Koleksi Terbaru
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              8 jersey original siap kirim dari gudang Jakarta
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
