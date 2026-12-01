import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
  requireAdminUser,
} from "@/lib/supabase/server";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status")?.trim() || "";

  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("orders")
    .select("*, order_items(*), shipments(*)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data || [] });
}
