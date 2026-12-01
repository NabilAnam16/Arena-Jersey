"use client";

import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah } from "@/lib/utils";

export default function KeranjangPage() {
  const {
    items,
    isHydrated,
    totalItems,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
        Memuat keranjang belanja...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Keranjang Belanja Kosong
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Belum ada jersey di keranjangmu. Yuk pilih jersey klub favoritmu
          sekarang!
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Lihat Katalog Jersey
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Keranjang Belanja
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {totalItems} item siap diproses ke checkout
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-bold text-red-600 hover:underline sm:text-sm"
        >
          Kosongkan Keranjang
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daftar Item */}
        <div className="space-y-3 lg:col-span-8">
          {items.map((item) => (
            <div
              key={item.variantId}
              className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <Link
                href={`/produk/${item.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-700">
                      {item.club}
                    </p>
                    <Link
                      href={`/produk/${item.slug}`}
                      className="text-sm font-bold text-slate-900 hover:text-emerald-700 sm:text-base"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Ukuran: <strong className="text-slate-800">{item.size}</strong>{" "}
                      • Maks. stok: {item.maxStock}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-xl border border-slate-300 bg-slate-50">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity - 1)
                      }
                      className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200 rounded-l-xl"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity + 1)
                      }
                      disabled={item.quantity >= item.maxStock}
                      className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-200 rounded-r-xl disabled:opacity-40"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {formatRupiah(item.price * item.quantity)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Ringkasan */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-28">
            <h2 className="text-base font-extrabold text-slate-900">
              Ringkasan Belanja
            </h2>

            <div className="mt-4 space-y-2 border-b border-slate-200 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Total Item</span>
                <span className="font-semibold text-slate-900">
                  {totalItems} pcs
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Produk</span>
                <span className="font-bold text-slate-900">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Ongkos Kirim</span>
                <span>Dihitung saat checkout</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Estimasi Subtotal
              </span>
              <span className="text-lg font-black text-emerald-700">
                {formatRupiah(subtotal)}
              </span>
            </div>

            <Link
              href="/checkout"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
            >
              Lanjut ke Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/katalog"
              className="mt-2.5 flex w-full items-center justify-center rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Tambah Jersey Lainnya
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
