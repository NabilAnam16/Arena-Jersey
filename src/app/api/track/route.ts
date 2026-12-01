import { NextResponse } from "next/server";
import { trackWaybillExternal } from "@/lib/biteship";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
} from "@/lib/supabase/server";
import {
  maskCustomerName,
  maskPhone,
  normalizePhone,
} from "@/lib/utils";
import type { OrderStatus, TrackingEvent } from "@/types";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

function buildOrderTimeline(params: {
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  courier: string;
  waybill: string;
  courierHistory: TrackingEvent[];
}): TrackingEvent[] {
  const events: TrackingEvent[] = [
    {
      note: "Pesanan dibuat dan menunggu pembayaran.",
      updated_at: params.createdAt,
      status: "pending",
    },
  ];

  if (params.paidAt || ["paid", "processing", "shipped", "completed"].includes(params.status)) {
    events.push({
      note: "Pembayaran terkonfirmasi. Pesanan diteruskan ke gudang untuk dikemas.",
      updated_at: params.paidAt || params.createdAt,
      status: "paid",
    });
  }

  if (["processing", "shipped", "completed"].includes(params.status)) {
    events.push({
      note: "Jersey sedang diperiksa keaslian & dikemas rapi oleh tim kami.",
      updated_at: params.paidAt || params.createdAt,
      status: "processing",
    });
  }

  if (["shipped", "completed"].includes(params.status)) {
    events.push({
      note: params.waybill
        ? `Paket diserahkan ke kurir ${params.courier.toUpperCase()} (Resi: ${params.waybill}).`
        : `Paket diserahkan ke kurir ${params.courier.toUpperCase()}.`,
      updated_at: params.shippedAt || params.paidAt || params.createdAt,
      status: "shipped",
    });
  }

  for (const h of params.courierHistory) {
    events.push(h);
  }

  if (params.status === "completed") {
    events.push({
      note: "Pesanan selesai dan telah diterima pelanggan.",
      updated_at: params.shippedAt || params.createdAt,
      status: "completed",
    });
  }

  if (params.status === "cancelled") {
    events.push({
      note: "Pesanan dibatalkan atau masa pembayaran berakhir.",
      updated_at: params.createdAt,
      status: "cancelled",
    });
  }

  return events;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ip = getClientIp(request);

  const waybill = searchParams.get("waybill")?.trim() || "";
  const courier = searchParams.get("courier")?.trim() || "";
  const orderNumber = searchParams.get("orderNumber")?.trim().toUpperCase() || "";
  const phone = searchParams.get("phone")?.trim() || "";

  // Mode 1: Cek Resi langsung (waybill + courier)
  if (waybill && courier) {
    const rate = checkRateLimit(`track-waybill:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak permintaan cek resi. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const result = await trackWaybillExternal(waybill, courier);
    return NextResponse.json({
      mode: "waybill",
      ...result,
    });
  }

  // Mode 2: Lacak Pesanan (nomor HP + nomor pesanan)
  if (orderNumber && phone) {
    // Rate limit ketat untuk mencegah tebak-tebakan nomor pesanan & HP
    const rate = checkRateLimit(`track-order:${ip}`, 6, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan pelacakan. Demi keamanan data, tunggu ${rate.retryAfterSeconds} detik sebelum mencoba lagi.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    if (!hasSupabaseServiceConfig()) {
      return NextResponse.json(
        { error: "Database belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: "Nomor HP tidak valid." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServiceClient();

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_phone, city, province, subtotal, shipping_cost, total, courier, courier_service, status, payment_status, paid_at, created_at"
      )
      .eq("order_number", orderNumber)
      .eq("customer_phone", normalizedPhone)
      .maybeSingle();

    if (orderErr) {
      return NextResponse.json(
        { error: "Gagal mengambil data pesanan." },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        {
          error:
            "Pesanan tidak ditemukan. Pastikan nomor pesanan dan nomor HP sesuai saat checkout.",
        },
        { status: 404 }
      );
    }

    const [{ data: items }, { data: shipment }] = await Promise.all([
      supabase
        .from("order_items")
        .select("product_name, size, quantity, unit_price, total_price")
        .eq("order_id", order.id),
      supabase
        .from("shipments")
        .select("waybill_number, courier, courier_service, status, tracking_history, shipped_at")
        .eq("order_id", order.id)
        .maybeSingle(),
    ]);

    const waybillNumber = shipment?.waybill_number || "";
    const activeCourier = shipment?.courier || order.courier;
    let courierHistory: TrackingEvent[] = Array.isArray(shipment?.tracking_history)
      ? (shipment.tracking_history as TrackingEvent[])
      : [];

    // Jika resi sudah diisi, ambil histori terbaru dari Biteship/BinderByte
    if (waybillNumber && activeCourier) {
      const externalTrack = await trackWaybillExternal(waybillNumber, activeCourier);
      if (externalTrack.success && externalTrack.history.length > 0) {
        courierHistory = externalTrack.history;
      }
    }

    const timeline = buildOrderTimeline({
      status: order.status as OrderStatus,
      createdAt: order.created_at,
      paidAt: order.paid_at,
      shippedAt: shipment?.shipped_at || null,
      courier: activeCourier,
      waybill: waybillNumber,
      courierHistory,
    });

    // Sensor data pribadi sebelum dikirim ke browser
    return NextResponse.json({
      mode: "order",
      order: {
        orderNumber: order.order_number,
        customerNameMasked: maskCustomerName(order.customer_name),
        customerPhoneMasked: maskPhone(order.customer_phone),
        cityOnly: `${order.city}, ${order.province}`,
        subtotal: order.subtotal,
        shippingCost: order.shipping_cost,
        total: order.total,
        courier: activeCourier.toUpperCase(),
        courierService: shipment?.courier_service || order.courier_service,
        waybillNumber: waybillNumber || null,
        status: order.status as OrderStatus,
        createdAt: order.created_at,
        paidAt: order.paid_at,
        items: items || [],
        timeline,
      },
    });
  }

  return NextResponse.json(
    {
      error:
        "Parameter tidak lengkap. Gunakan (waybill & courier) atau (orderNumber & phone).",
    },
    { status: 400 }
  );
}
