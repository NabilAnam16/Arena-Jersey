import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const imageSrc =
    product.images[0] || "/images/jerseys/indonesia-home-1.svg";
  const totalStock = product.product_variants.reduce(
    (sum, v) => sum + v.stock,
    0
  );
  const availableSizes = product.product_variants
    .filter((v) => v.stock > 0)
    .map((v) => v.size);

  return (
    <Link
      href={`/produk/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <img
          src={imageSrc}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
            {product.category}
          </span>
          {product.is_featured && (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
              Unggulan
            </span>
          )}
        </div>
        {totalStock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55">
            <span className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white">
              Stok Habis
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-700">
          <span className="truncate">{product.club}</span>
          <span className="shrink-0 text-slate-400">{product.season}</span>
        </div>

        <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-emerald-700 sm:text-base">
          {product.name}
        </h3>

        <div className="mt-2 flex flex-wrap gap-1">
          {availableSizes.length > 0 ? (
            availableSizes.map((size) => (
              <span
                key={size}
                className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
              >
                {size}
              </span>
            ))
          ) : (
            <span className="text-[11px] font-medium text-red-600">
              Stok kosong
            </span>
          )}
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between">
          <span className="text-base font-extrabold text-slate-900 sm:text-lg">
            {formatRupiah(product.price)}
          </span>
          <span className="text-xs font-medium text-slate-500">
            Stok: {totalStock}
          </span>
        </div>
      </div>
    </Link>
  );
}
