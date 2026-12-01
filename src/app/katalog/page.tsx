import { getActiveProducts } from "@/lib/products";
import { CatalogView } from "@/components/CatalogView";

export const dynamic = "force-dynamic";

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    klub?: string;
    ukuran?: string;
    q?: string;
    harga?: string;
  }>;
}) {
  const params = await searchParams;
  const { products } = await getActiveProducts();

  return (
    <CatalogView
      products={products}
      initialClub={params.klub || ""}
      initialSize={params.ukuran || ""}
      initialQuery={params.q || ""}
      initialPriceRange={params.harga || "all"}
    />
  );
}
