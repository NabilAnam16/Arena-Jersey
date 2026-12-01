"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  PackageSearch,
  ShoppingBag,
} from "lucide-react";
import {
  formatDateTimeID,
  formatRupiah,
  ORDER_STATUS_META,
} from "@/lib/utils";
import type { OrderItemSummary, OrderStatus } from "@/types";

interface OrderSuccessDetail {
  orderNumber: string;
  customerNameMasked: string;
  cityOnly: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  courier: string;
  courierService: string;
  status: OrderStatus;
  paymentStatus: string;
  snapToken: string | null;
  waybillNumber: string | null;
  createdAt: string;
  paidAt: string | null;
  items: OrderItemSummary[];
}

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id") || "";

  const [order, setOrder] = useState<OrderSuccessDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));

  const fetchOrderById = async (id: string) => {
    const res = await fetch("/api/orders/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: id }),
    });
    const data = await res.json();
    return res.ok && data.order ? (data.order as OrderSuccessDetail) : null;
  };

  const refreshOrder = async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const result = await fetchOrderById(orderId);
      if (result) setOrder(result);
    } catch {
      // Abaikan
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    fetchOrderById(orderId)
      .then((result) => {
        if (active && result) setOrder(result);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const snapScriptUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";

  const handlePayNow = () => {
    if (order?.snapToken && window.snap) {
      window.snap.pay(order.snapToken, {
        onSuccess: () => void refreshOrder(),
        onPending: () => void refreshOrder(),
        onClose: () => void refreshOrder(),
      });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-500">
        Memeriksa status pesanan...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Pesanan Diterima
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {orderId
            ? `Nomor pesanan ${orderId} sedang diproses.`
            : "Terima kasih telah berbelanja di Arena Jersey."}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/pesanan-saya"
            className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white"
          >
            Lihat Pesanan Saya
          </Link>
          <Link
            href="/katalog"
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700"
          >
            Lanjut Belanja
          </Link>
        </div>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
  const isPaid = order.status !== "pending" && order.status !== "cancelled";

  return (
    <>
      <Script
        src={snapScriptUrl}
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
        strategy="afterInteractive"
      />
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="text-center">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                isPaid
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              {isPaid ? (
                <CheckCircle2 className="h-9 w-9" />
              ) : (
                <Clock className="h-9 w-9" />
              )}
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              {isPaid
                ? "Pembayaran Berhasil!"
                : "Pesanan Dibuat — Menunggu Pembayaran"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Nomor Pesanan:{" "}
              <strong className="font-mono text-slate-900">
                {order.orderNumber}
              </strong>
            </p>

            <span
              className={`mt-3 inline-block rounded-full border px-3.5 py-1 text-xs font-bold ${meta.colorClass}`}
            >
              {meta.label}
            </span>
          </div>

          <div className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Penerima</span>
              <span className="font-semibold text-slate-900">
                {order.customerNameMasked}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tujuan</span>
              <span className="font-semibold text-slate-900">
                {order.cityOnly}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Kurir</span>
              <span className="font-semibold text-slate-900">
                {order.courier} ({order.courierService})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tanggal Pesan</span>
              <span className="font-semibold text-slate-900">
                {formatDateTimeID(order.createdAt)}
              </span>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-100 border-t border-slate-200">
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className="flex justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{item.product_name}</p>
                  <p className="text-xs text-slate-500">
                    Ukuran {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-slate-900">
                  {formatRupiah(item.total_price)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkos Kirim</span>
              <span>{formatRupiah(order.shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span className="text-emerald-700">
                {formatRupiah(order.total)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {order.status === "pending" && order.snapToken && (
              <button
                type="button"
                onClick={handlePayNow}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <CreditCard className="h-4 w-4" />
                Lanjutkan Pembayaran
              </button>
            )}
            <Link
              href={`/lacak?order=${encodeURIComponent(order.orderNumber)}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <PackageSearch className="h-4 w-4" />
              Lacak Pesanan
            </Link>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <ShoppingBag className="h-4 w-4" />
              Belanja Lagi
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-500">
          Memuat halaman konfirmasi...
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
