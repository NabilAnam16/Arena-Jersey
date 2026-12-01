"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah } from "@/lib/utils";
import type { Product } from "@/types";

export function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();

  const images =
    product.images.length > 0
      ? product.images
      : ["/images/jerseys/indonesia-home-1.svg"];
  const [activeImage, setActiveImage] = useState(images[0]);

  const firstAvailableVariant =
    product.product_variants.find((v) => v.stock > 0) ||
    product.product_variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(
    firstAvailableVariant?.id || ""
  );
  const [quantity, setQuantity] = useState(1);

  const selectedVariant = product.product_variants.find(
    (v) => v.id === selectedVariantId
  );

  const maxStock = selectedVariant?.stock ?? 0;

  const handleSelectVariant = (variantId: string, stock: number) => {
    setSelectedVariantId(variantId);
    setQuantity((q) => Math.max(1, Math.min(q, stock || 1)));
  };

  const handleAddToCart = (redirectCheckout = false) => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;

    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      slug: product.slug,
      name: product.name,
      club: product.club,
      size: selectedVariant.size,
      price: product.price,
      weightGrams: product.weight_grams || 250,
      image: images[0],
      quantity: Math.min(quantity, selectedVariant.stock),
      maxStock: selectedVariant.stock,
    });

    if (redirectCheckout) {
      router.push("/checkout");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
      >
        <ChevronLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Galeri Gambar */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <img
              src={activeImage}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`overflow-hidden rounded-xl border-2 bg-white transition-all ${
                    activeImage === img
                      ? "border-emerald-600 ring-2 ring-emerald-200"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} gambar ${idx + 1}`}
                    className="aspect-square w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info Produk & Varian */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
              {product.club}
            </span>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-slate-700">
              {product.league}
            </span>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-slate-700">
              {product.category} • {product.season}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 text-2xl font-black text-emerald-700 sm:text-3xl">
            {formatRupiah(product.price)}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
            {product.description}
          </p>

          {/* Pilihan Ukuran */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Pilih Ukuran
              </span>
              {selectedVariant && (
                <span className="text-xs font-semibold text-slate-500">
                  SKU: {selectedVariant.sku} •{" "}
                  <strong
                    className={
                      selectedVariant.stock > 0
                        ? "text-emerald-700"
                        : "text-red-600"
                    }
                  >
                    Stok: {selectedVariant.stock} pcs
                  </strong>
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2">
              {product.product_variants.map((variant) => {
                const isSelected = variant.id === selectedVariantId;
                const isOut = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => handleSelectVariant(variant.id, variant.stock)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-sm font-bold transition-all ${
                      isOut
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                        : isSelected
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-slate-300 bg-white text-slate-800 hover:border-emerald-500"
                    }`}
                  >
                    <span>{variant.size}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? "text-emerald-100" : "text-slate-400"
                      }`}
                    >
                      {isOut ? "Habis" : `${variant.stock} pcs`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Jumlah & Tombol Aksi */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center justify-between rounded-xl border border-slate-300 bg-white px-2 py-1.5 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || maxStock <= 0}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold text-slate-900">
                {maxStock > 0 ? quantity : 0}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                disabled={quantity >= maxStock || maxStock <= 0}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || maxStock <= 0}
              onClick={() => handleAddToCart(false)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
            >
              <ShoppingCart className="h-4 w-4" />
              {maxStock > 0 ? "Tambah ke Keranjang" : "Stok Habis"}
            </button>

            <button
              type="button"
              disabled={!selectedVariant || maxStock <= 0}
              onClick={() => handleAddToCart(true)}
              className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
            >
              Beli Langsung
            </button>
          </div>

          {/* Info Keaslian & Pengiriman */}
          <div className="mt-6 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Jaminan 100% Original BNWT (uang kembali 2x lipat jika terbukti
                palsu).
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Berat kemasan {product.weight_grams} gram • Dikirim dengan
                kardus pelindung rapi.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Pembayaran aman via Midtrans (QRIS, Transfer VA, GoPay,
                ShopeePay).
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
