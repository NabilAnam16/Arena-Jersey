import { NextResponse } from "next/server";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
} from "@/lib/supabase/server";
import {
  generateOrderNumber,
  isValidIndonesianPhone,
  normalizePhone,
} from "@/lib/utils";
import {
  createMidtransSnapTransaction,
  isMidtransConfigured,
} from "@/lib/midtrans";

interface CheckoutItemInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export async function POST(request: Request) {
  try {
    if (!hasSupabaseServiceConfig()) {
      return NextResponse.json(
        {
          error:
            "Supabase Service Role belum dikonfigurasi. Lengkapi .env.local terlebih dahulu.",
        },
        { status: 503 }
      );
    }

    if (!isMidtransConfigured()) {
      return NextResponse.json(
        {
          error:
            "Midtrans Server Key belum dikonfigurasi. Lengkapi MIDTRANS_SERVER_KEY di .env.local.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();

    const customerName = String(body?.customerName || "").trim();
    const rawPhone = String(body?.customerPhone || "").trim();
    const customerEmail = String(body?.customerEmail || "").trim();
    const address = String(body?.address || "").trim();
    const province = String(body?.province || "").trim();
    const city = String(body?.city || "").trim();
    const district = String(body?.district || "").trim();
    const postalCode = String(body?.postalCode || "").replace(/\D/g, "");
    const courier = String(body?.courier || "").trim().toLowerCase();
    const courierService = String(body?.courierService || "").trim();
    const shippingCost = Math.max(0, Math.round(Number(body?.shippingCost || 0)));
    const items: CheckoutItemInput[] = Array.isArray(body?.items)
      ? body.items
      : [];

    if (
      !customerName ||
      !rawPhone ||
      !customerEmail ||
      !address ||
      !province ||
      !city ||
      !district ||
      postalCode.length !== 5
    ) {
      return NextResponse.json(
        { error: "Mohon lengkapi seluruh data pengiriman dengan benar." },
        { status: 400 }
      );
    }

    if (!isValidIndonesianPhone(rawPhone)) {
      return NextResponse.json(
        {
          error:
            "Format nomor HP tidak valid. Gunakan format Indonesia (contoh: 081234567890 atau +6281234567890).",
        },
        { status: 400 }
      );
    }

    if (!courier || !courierService || shippingCost <= 0) {
      return NextResponse.json(
        { error: "Silakan pilih kurir dan layanan pengiriman terlebih dahulu." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang belanja kosong." },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(rawPhone);
    const supabase = createSupabaseServiceClient();

    // Ambil seluruh varian yang diminta dari database (validasi stok & harga server-side)
    const variantIds = items.map((i) => i.variantId);
    const { data: dbVariants, error: variantErr } = await supabase
      .from("product_variants")
      .select("id, product_id, size, stock, sku, products(id, name, price, is_active)")
      .in("id", variantIds);

    if (variantErr || !dbVariants) {
      return NextResponse.json(
        { error: "Gagal memvalidasi stok produk dari database." },
        { status: 500 }
      );
    }

    const variantMap = new Map<string, (typeof dbVariants)[number]>();
    for (const v of dbVariants) {
      variantMap.set(v.id, v);
    }

    let subtotal = 0;
    const verifiedOrderItems: Array<{
      product_id: string;
      variant_id: string;
      product_name: string;
      size: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }> = [];

    for (const reqItem of items) {
      const qty = Math.floor(Number(reqItem.quantity || 0));
      if (qty <= 0) {
        return NextResponse.json(
          { error: "Jumlah item tidak valid." },
          { status: 400 }
        );
      }

      const variant = variantMap.get(reqItem.variantId);
      if (!variant) {
        return NextResponse.json(
          { error: "Varian produk tidak ditemukan di database." },
          { status: 400 }
        );
      }

      const productRaw = variant.products as unknown as
        | { id: string; name: string; price: number; is_active: boolean }
        | Array<{ id: string; name: string; price: number; is_active: boolean }>;
      const product = Array.isArray(productRaw) ? productRaw[0] : productRaw;

      if (!product || !product.is_active) {
        return NextResponse.json(
          { error: "Salah satu produk sudah tidak tersedia." },
          { status: 400 }
        );
      }

      if (variant.stock < qty) {
        return NextResponse.json(
          {
            error: `Stok ${product.name} ukuran ${variant.size} tidak mencukupi (tersisa ${variant.stock}).`,
          },
          { status: 409 }
        );
      }

      const lineTotal = product.price * qty;
      subtotal += lineTotal;

      verifiedOrderItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        size: variant.size,
        quantity: qty,
        unit_price: product.price,
        total_price: lineTotal,
      });
    }

    const total = subtotal + shippingCost;
    const orderNumber = generateOrderNumber();

    const { data: createdOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: normalizedPhone,
        customer_email: customerEmail,
        address,
        province,
        city,
        district,
        postal_code: postalCode,
        subtotal,
        shipping_cost: shippingCost,
        total,
        courier,
        courier_service: courierService,
        status: "pending",
        payment_status: "pending",
        midtrans_order_id: orderNumber,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !createdOrder) {
      return NextResponse.json(
        { error: "Gagal menyimpan pesanan ke database." },
        { status: 500 }
      );
    }

    const itemsPayload = verifiedOrderItems.map((item) => ({
      ...item,
      order_id: createdOrder.id,
    }));

    const { error: itemsErr } = await supabase
      .from("order_items")
      .insert(itemsPayload);

    if (itemsErr) {
      await supabase.from("orders").delete().eq("id", createdOrder.id);
      return NextResponse.json(
        { error: "Gagal menyimpan rincian item pesanan." },
        { status: 500 }
      );
    }

    // Buat entri awal di tabel shipments
    await supabase.from("shipments").insert({
      order_id: createdOrder.id,
      waybill_number: "",
      courier,
      courier_service: courierService,
      status: "pending",
      tracking_history: [],
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      "http://localhost:3000";

    const snap = await createMidtransSnapTransaction({
      orderId: orderNumber,
      grossAmount: total,
      customerName,
      customerEmail,
      customerPhone: normalizedPhone,
      shippingAddress: {
        address,
        city,
        postal_code: postalCode,
      },
      items: [
        ...verifiedOrderItems.map((i) => ({
          id: i.variant_id,
          price: i.unit_price,
          quantity: i.quantity,
          name: `${i.product_name} (${i.size})`,
        })),
        {
          id: "SHIPPING",
          price: shippingCost,
          quantity: 1,
          name: `Ongkir ${courier.toUpperCase()} - ${courierService}`,
        },
      ],
      finishUrl: `${appUrl}/checkout/sukses?order_id=${encodeURIComponent(orderNumber)}`,
    });

    await supabase
      .from("orders")
      .update({ midtrans_snap_token: snap.token })
      .eq("id", createdOrder.id);

    return NextResponse.json({
      orderNumber,
      snapToken: snap.token,
      redirectUrl: snap.redirect_url,
      total,
      normalizedPhone,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan pada proses checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
