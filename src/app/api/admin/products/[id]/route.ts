import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
  requireAdminUser,
} from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    const { id } = await context.params;
    const body = await request.json();
    const supabase = createSupabaseServiceClient();

    const updates: Record<string, unknown> = {};
    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.club === "string") updates.club = body.club.trim();
    if (typeof body.league === "string") updates.league = body.league.trim();
    if (typeof body.season === "string") updates.season = body.season.trim();
    if (typeof body.category === "string") updates.category = body.category.trim();
    if (typeof body.description === "string")
      updates.description = body.description.trim();
    if (typeof body.price === "number")
      updates.price = Math.max(0, Math.round(body.price));
    if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
    if (typeof body.is_featured === "boolean")
      updates.is_featured = body.is_featured;
    if (Array.isArray(body.images)) {
      updates.images = body.images.filter(
        (img: unknown) => typeof img === "string" && img.trim().length > 0
      );
    }

    if (Object.keys(updates).length > 0) {
      const { error: prodErr } = await supabase
        .from("products")
        .update(updates)
        .eq("id", id);

      if (prodErr) {
        return NextResponse.json({ error: prodErr.message }, { status: 500 });
      }
    }

    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (v.id) {
          await supabase
            .from("product_variants")
            .update({ stock: Math.max(0, Math.floor(Number(v.stock || 0))) })
            .eq("id", v.id)
            .eq("product_id", id);
        }
      }
    }

    const { data: updated } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("id", id)
      .single();

    return NextResponse.json({ product: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui produk.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const supabase = createSupabaseServiceClient();

  const { error } = await supabase
    .from("products")
    .update({ is_active: false })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
