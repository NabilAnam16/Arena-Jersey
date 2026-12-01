import { NextResponse } from "next/server";
import { verifyMidtransSignature } from "@/lib/midtrans";
import {
  createSupabaseServiceClient,
  hasSupabaseServiceConfig,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    if (!hasSupabaseServiceConfig()) {
      return NextResponse.json(
        { error: "Supabase Service Role belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const payload = await request.json();

    const orderId = String(payload?.order_id || "");
    const statusCode = String(payload?.status_code || "");
    const grossAmount = String(payload?.gross_amount || "");
    const signatureKey = String(payload?.signature_key || "");
    const transactionStatus = String(payload?.transaction_status || "");
    const fraudStatus = String(payload?.fraud_status || "");

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json(
        { error: "Payload webhook Midtrans tidak lengkap." },
        { status: 400 }
      );
    }

    const isValid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Signature webhook Midtrans tidak valid." },
        { status: 401 }
      );
    }

    const supabase = createSupabaseServiceClient();

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, status, stock_deducted")
      .eq("midtrans_order_id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const isPaid =
      (transactionStatus === "capture" &&
        (!fraudStatus || fraudStatus === "accept")) ||
      transactionStatus === "settlement";

    const isCancelled =
      transactionStatus === "deny" ||
      transactionStatus === "cancel" ||
      transactionStatus === "expire";

    if (isPaid) {
      // Ubah status menjadi "paid" (hanya jika masih pending/cancelled) dan catat waktu bayar
      const nextStatus =
        order.status === "pending" || order.status === "cancelled"
          ? "paid"
          : order.status;

      await supabase
        .from("orders")
        .update({
          status: nextStatus,
          payment_status: transactionStatus,
          paid_at: new Date().toISOString(),
        })
        .eq("id", order.id);

      // Kurangi stok secara atomik via RPC jika belum dikurangi
      if (!order.stock_deducted) {
        const { error: rpcErr } = await supabase.rpc("deduct_order_stock", {
          p_order_id: order.id,
        });

        // Fallback jika fungsi RPC belum dibuat di SQL
        if (rpcErr) {
          const { data: items } = await supabase
            .from("order_items")
            .select("variant_id, quantity")
            .eq("order_id", order.id);

          if (items) {
            for (const item of items) {
              const { data: variant } = await supabase
                .from("product_variants")
                .select("stock")
                .eq("id", item.variant_id)
                .single();

              if (variant) {
                await supabase
                  .from("product_variants")
                  .update({
                    stock: Math.max(0, variant.stock - item.quantity),
                  })
                  .eq("id", item.variant_id);
              }
            }
            await supabase
              .from("orders")
              .update({ stock_deducted: true })
              .eq("id", order.id);
          }
        }
      }
    } else if (transactionStatus === "pending") {
      await supabase
        .from("orders")
        .update({
          payment_status: "pending",
        })
        .eq("id", order.id);
    } else if (isCancelled) {
      await supabase
        .from("orders")
        .update({
          status: order.status === "pending" ? "cancelled" : order.status,
          payment_status: transactionStatus,
        })
        .eq("id", order.id);
    }

    return NextResponse.json({ received: true, orderId, transactionStatus });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses webhook Midtrans.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
