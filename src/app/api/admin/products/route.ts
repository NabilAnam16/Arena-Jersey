import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
  requireAdminUser,
} from "@/lib/supabase/server";

export async function GET() {
  const { user, error: authErr } = await requireAdminUser();
  if (!user) {
    return NextResponse.json({ error: authErr }, { status: 401 });
  }

  if (!hasSupabaseServiceConfig()) {
    return NextResponse.json(
      { error: "Supabase Service Role belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, product_variants(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data || [] });
}

export async function POST(request: Request) {
  const { user, error: authErr } = await requireAdminUser();
  if (!user) {
    return NextResponse.json({ error: authErr }, { status: 401 });
  }

  if (!hasSupabaseServiceConfig()) {
    return NextResponse.json(
      { error: "Supabase Service Role belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const club = String(body?.club || "").trim();
    const league = String(body?.league || "").trim();
    const season = String(body?.season || "2024/2025").trim();
    const category = String(body?.category || "Home").trim();
    const price = Math.max(0, Math.round(Number(body?.price || 0)));
    const description = String(body?.description || "").trim();
    const weightGrams = Math.max(100, Math.round(Number(body?.weight_grams || 250)));
    const isFeatured = Boolean(body?.is_featured);
    const images = Array.isArray(body?.images)
      ? body.images.filter((img: unknown) => typeof img === "string" && img.trim())
      : ["/images/jerseys/indonesia-home-1.svg"];
    const variants = Array.isArray(body?.variants) ? body.variants : [];

    if (!name || !club || price <= 0) {
      return NextResponse.json(
        { error: "Nama produk, klub, dan harga wajib diisi." },
        { status: 400 }
      );
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const supabase = createSupabaseServiceClient();
    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        club,
        league,
        season,
        category,
        price,
        description,
        images,
        weight_grams: weightGrams,
        is_featured: isFeatured,
        is_active: true,
      })
      .select()
      .single();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: prodErr?.message || "Gagal menambah produk." },
        { status: 500 }
      );
    }

    const variantRows =
      variants.length > 0
        ? variants.map((v: { size: string; stock: number }) => ({
            product_id: product.id,
            size: String(v.size).toUpperCase(),
            stock: Math.max(0, Math.floor(Number(v.stock || 0))),
            sku: `${club.replace(/[^A-Z0-9]/gi, "").slice(0, 3).toUpperCase()}-${product.id.slice(0, 4).toUpperCase()}-${String(v.size).toUpperCase()}`,
          }))
        : ["S", "M", "L", "XL"].map((size) => ({
            product_id: product.id,
            size,
            stock: 5,
            sku: `${club.replace(/[^A-Z0-9]/gi, "").slice(0, 3).toUpperCase()}-${product.id.slice(0, 4).toUpperCase()}-${size}`,
          }));

    await supabase.from("product_variants").insert(variantRows);

    const { data: fullProduct } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("id", product.id)
      .single();

    return NextResponse.json({ product: fullProduct }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat produk baru.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
