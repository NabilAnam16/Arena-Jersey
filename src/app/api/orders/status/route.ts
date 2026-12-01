import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
} from "@/lib/supabase/server";
import { maskCustomerName, normalizePhone } from "@/lib/utils";

/**
 * Endpoint server untuk halaman /checkout/sukses dan /pesanan-saya.
 * Data pesanan tidak pernah diakses langsung dari browser ke Supabase.
 */
export async function POST(request: Request) {
  try {
    if (!hasSupabaseServiceConfig()) {
      return NextResponse.json({ orders: [] });
    }

    const body = await request.json();

    // Lookup tunggal untuk halaman sukses pembayaran
    if (body?.orderNumber && !Array.isArray(body?.lookups)) {
      const orderNumber = String(body.orderNumber).trim().toUpperCase();
      const supabase = createSupabaseServiceClient();

      const { data: order } = await supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, city, province, subtotal, shipping_cost, total, courier, courier_service, status, payment_status, midtrans_snap_token, created_at, paid_at"
        )
        .eq("order_number", orderNumber)
        .maybeSingle();

      if (!order) {
        return NextResponse.json({ order: null }, { status: 404 });
      }

      const [{ data: items }, { data: shipment }] = await Promise.all([
        supabase
          .from("order_items")
          .select("product_name, size, quantity, unit_price, total_price")
          .eq("order_id", order.id),
        supabase
          .from("shipments")
          .select("waybill_number, courier, status")
          .eq("order_id", order.id)
          .maybeSingle(),
      ]);

      return NextResponse.json({
        order: {
          orderNumber: order.order_number,
          customerNameMasked: maskCustomerName(order.customer_name),
          cityOnly: `${order.city}, ${order.province}`,
          subtotal: order.subtotal,
          shippingCost: order.shipping_cost,
          total: order.total,
          courier: order.courier.toUpperCase(),
          courierService: order.courier_service,
          status: order.status,
          paymentStatus: order.payment_status,
          snapToken: order.status === "pending" ? order.midtrans_snap_token : null,
          waybillNumber: shipment?.waybill_number || null,
          createdAt: order.created_at,
          paidAt: order.paid_at,
          items: items || [],
        },
      });
    }

    // Lookup batch untuk halaman "Pesanan Saya" (berdasarkan riwayat orderNumber + phone di browser)
    const lookups = Array.isArray(body?.lookups) ? body.lookups.slice(0, 20) : [];
    if (lookups.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const supabase = createSupabaseServiceClient();
    const orderNumbers = lookups.map((l: { orderNumber?: string }) =>
      String(l.orderNumber || "").trim().toUpperCase()
    );

    const { data: orders } = await supabase
      .from("orders")
      .select(
        "id, order_number, customer_phone, city, province, subtotal, shipping_cost, total, courier, courier_service, status, payment_status, midtrans_snap_token, created_at, paid_at"
      )
      .in("order_number", orderNumbers)
      .order("created_at", { ascending: false });

    if (!orders || orders.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    // Cocokkan pasangan orderNumber + normalizedPhone
    const lookupPhoneMap = new Map<string, string>();
    for (const l of lookups) {
      if (l.orderNumber && l.customerPhone) {
        lookupPhoneMap.set(
          String(l.orderNumber).trim().toUpperCase(),
          normalizePhone(String(l.customerPhone))
        );
      }
    }

    const verifiedOrders = orders.filter((o) => {
      const expectedPhone = lookupPhoneMap.get(o.order_number);
      return expectedPhone && expectedPhone === o.customer_phone;
    });

    const orderIds = verifiedOrders.map((o) => o.id);
    const [{ data: allItems }, { data: allShipments }] = await Promise.all([
      supabase
        .from("order_items")
        .select("order_id, product_name, size, quantity, unit_price, total_price")
        .in("order_id", orderIds),
      supabase
        .from("shipments")
        .select("order_id, waybill_number, courier, status")
        .in("order_id", orderIds),
    ]);

    const result = verifiedOrders.map((o) => {
      const ship = allShipments?.find((s) => s.order_id === o.id);
      const items = allItems?.filter((i) => i.order_id === o.id) || [];
      return {
        orderNumber: o.order_number,
        cityOnly: `${o.city}, ${o.province}`,
        subtotal: o.subtotal,
        shippingCost: o.shipping_cost,
        total: o.total,
        courier: o.courier.toUpperCase(),
        courierService: o.courier_service,
        status: o.status,
        paymentStatus: o.payment_status,
        snapToken: o.status === "pending" ? o.midtrans_snap_token : null,
        waybillNumber: ship?.waybill_number || null,
        createdAt: o.created_at,
        paidAt: o.paid_at,
        items,
      };
    });

    return NextResponse.json({ orders: result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar pesanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
