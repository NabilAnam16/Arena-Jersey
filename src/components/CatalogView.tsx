"use client";

import { useMemo, useState } from "react";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types";

interface CatalogViewProps {
  products: Product[];
  initialClub?: string;
  initialSize?: string;
  initialQuery?: string;
  initialPriceRange?: string;
}

const PRICE_RANGES = [
  { id: "all", label: "Semua Harga", min: 0, max: Infinity },
  { id: "under-750", label: "Di bawah Rp 750.000", min: 0, max: 750000 },
  { id: "750-1400", label: "Rp 750.000 - Rp 1.400.000", min: 750000, max: 1400000 },
  { id: "above-1400", label: "Di atas Rp 1.400.000", min: 1400001, max: Infinity },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

export function CatalogView({
  products,
  initialClub = "",
  initialSize = "",
  initialQuery = "",
  initialPriceRange = "all",
}: CatalogViewProps) {
  const [search, setSearch] = useState(initialQuery);
  const [selectedClub, setSelectedClub] = useState(initialClub);
  const [selectedSize, setSelectedSize] = useState(initialSize);
  const [priceRange, setPriceRange] = useState(initialPriceRange || "all");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const clubs = useMemo(
    () => Array.from(new Set(products.map((p) => p.club))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rangeObj =
      PRICE_RANGES.find((r) => r.id === priceRange) || PRICE_RANGES[0];

    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.club} ${p.league} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedClub && p.club !== selectedClub) {
        return false;
      }

      if (selectedSize) {
        const hasSizeInStock = p.product_variants.some(
          (v) => v.size === selectedSize && v.stock > 0
        );
        if (!hasSizeInStock) return false;
      }

      if (p.price < rangeObj.min || p.price > rangeObj.max) {
        return false;
      }

      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, search, selectedClub, selectedSize, priceRange, sortBy]);

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(selectedClub) ||
    Boolean(selectedSize) ||
    priceRange !== "all";

  const resetFilters = () => {
    setSearch("");
    setSelectedClub("");
    setSelectedSize("");
    setPriceRange("all");
    setSortBy("featured");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Katalog Jersey Original
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Menampilkan {filteredProducts.length} dari {products.length} produk
            tersedia
          </p>
        </div>

        {/* Search & Mobile Filter Toggle */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari klub, nama jersey..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen((v) => !v)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filter
            </button>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "price-asc" | "price-desc"
                )
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
              aria-label="Urutkan produk"
            >
              <option value="featured">Urutkan: Unggulan</option>
              <option value="price-asc">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar Filter */}
        <aside
          className={`${
            mobileFilterOpen ? "block" : "hidden"
          } rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3 lg:block lg:self-start`}
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
              <Filter className="h-4 w-4 text-emerald-600" />
              Filter Produk
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          {/* Filter Klub */}
          <div className="mt-5">
            <label
              htmlFor="club-filter"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Klub / Tim
            </label>
            <select
              id="club-filter"
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="">Semua Klub</option>
              {clubs.map((club) => (
                <option key={club} value={club}>
                  {club}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Ukuran */}
          <div className="mt-5">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Ukuran Tersedia
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIZES.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(active ? "" : size)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Harga */}
          <div className="mt-5">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Rentang Harga
            </span>
            <div className="mt-2 space-y-2">
              {PRICE_RANGES.map((range) => (
                <label
                  key={range.id}
                  className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                >
                  <input
                    type="radio"
                    name="priceRange"
                    checked={priceRange === range.id}
                    onChange={() => setPriceRange(range.id)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span>{range.label}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Grid Produk */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-bold text-slate-900">
                Tidak ada jersey yang sesuai filter
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Coba ubah kata kunci pencarian atau reset filter di samping.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
