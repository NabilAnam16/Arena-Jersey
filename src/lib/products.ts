import { SAMPLE_PRODUCTS } from "@/lib/sample-products";
import {
  createSupabaseServiceClient,
  hasSupabaseAnonConfig,
  hasSupabaseServiceConfig,
} from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import type { Product } from "@/types";

const SIZE_ORDER: Record<string, number> = {
  S: 1,
  M: 2,
  L: 3,
  XL: 4,
  XXL: 5,
};

function normalizeProduct(raw: Product): Product {
  const variants = [...(raw.product_variants ?? [])].sort(
    (a, b) => (SIZE_ORDER[a.size] ?? 99) - (SIZE_ORDER[b.size] ?? 99)
  );
  return {
    ...raw,
    images: Array.isArray(raw.images) ? raw.images : [],
    product_variants: variants,
  };
}

function getCatalogSupabaseClient() {
  if (hasSupabaseServiceConfig()) {
    return createSupabaseServiceClient();
  }
  if (hasSupabaseAnonConfig()) {
    return createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } }
    );
  }
  return null;
}

export async function getActiveProducts(): Promise<{
  products: Product[];
  usingSampleFallback: boolean;
}> {
  const client = getCatalogSupabaseClient();
  if (!client) {
    return { products: SAMPLE_PRODUCTS.map(normalizeProduct), usingSampleFallback: true };
  }

  try {
    const { data, error } = await client
      .from("products")
      .select("*, product_variants(*)")
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { products: SAMPLE_PRODUCTS.map(normalizeProduct), usingSampleFallback: true };
    }

    return {
      products: (data as Product[]).map(normalizeProduct),
      usingSampleFallback: false,
    };
  } catch {
    return { products: SAMPLE_PRODUCTS.map(normalizeProduct), usingSampleFallback: true };
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  usingSampleFallback: boolean;
}> {
  const client = getCatalogSupabaseClient();
  if (!client) {
    const found = SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
    return {
      product: found ? normalizeProduct(found) : null,
      usingSampleFallback: true,
    };
  }

  try {
    const { data, error } = await client
      .from("products")
      .select("*, product_variants(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      const fallback = SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
      return {
        product: fallback ? normalizeProduct(fallback) : null,
        usingSampleFallback: true,
      };
    }

    if (!data) {
      const fallback = SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
      return {
        product: fallback ? normalizeProduct(fallback) : null,
        usingSampleFallback: Boolean(fallback),
      };
    }

    return {
      product: normalizeProduct(data as Product),
      usingSampleFallback: false,
    };
  } catch {
    const fallback = SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
    return {
      product: fallback ? normalizeProduct(fallback) : null,
      usingSampleFallback: true,
    };
  }
}
