import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
  requireAdminUser,
} from "@/lib/supabase/server";

const ALLOWED_STATUSES = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];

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

    const status = typeof body.status === "string" ? body.status.trim() : "";
    const waybillNumber =
      typeof body.waybillNumber === "string" ? body.waybillNumber.trim() : undefined;
    const courier =
      typeof body.courier === "string"
        ? body.courier.trim().toLowerCase()
        : undefined;

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status pesanan tidak valid." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServiceClient();

    const orderUpdates: Record<string, unknown> = {};
    if (status) orderUpdates.status = status;
    if (courier) orderUpdates.courier = courier;

    if (Object.keys(orderUpdates).length > 0) {
      const { error: orderErr } = await supabase
        .from("orders")
        .update(orderUpdates)
        .eq("id", id);

      if (orderErr) {
        return NextResponse.json({ error: orderErr.message }, { status: 500 });
      }
    }

    if (waybillNumber !== undefined || courier !== undefined || status === "shipped") {
      const { data: existingShipment } = await supabase
        .from("shipments")
        .select("id, courier, waybill_number, shipped_at")
        .eq("order_id", id)
        .maybeSingle();

      const nextWaybill =
        waybillNumber !== undefined
          ? waybillNumber
          : existingShipment?.waybill_number || "";
      const nextCourier =
        courier !== undefined ? courier : existingShipment?.courier || "jne";
      const nextShippedAt =
        status === "shipped" || (nextWaybill && !existingShipment?.shipped_at)
          ? new Date().toISOString()
          : existingShipment?.shipped_at || null;

      const shipmentStatus =
        status === "completed"
          ? "delivered"
          : status === "shipped" || nextWaybill
          ? "in_transit"
          : status === "processing"
          ? "packed"
          : "pending";

      if (existingShipment) {
        await supabase
          .from("shipments")
          .update({
            waybill_number: nextWaybill,
            courier: nextCourier,
            status: shipmentStatus,
            shipped_at: nextShippedAt,
          })
          .eq("id", existingShipment.id);
      } else {
        await supabase.from("shipments").insert({
          order_id: id,
          waybill_number: nextWaybill,
          courier: nextCourier,
          status: shipmentStatus,
          shipped_at: nextShippedAt,
        });
      }
    }

    const { data: updatedOrder } = await supabase
      .from("orders")
      .select("*, order_items(*), shipments(*)")
      .eq("id", id)
      .single();

    return NextResponse.json({ order: updatedOrder });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui pesanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
