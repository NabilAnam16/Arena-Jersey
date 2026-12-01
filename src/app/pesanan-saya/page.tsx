"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import {
  CreditCard,
  Package,
  PackageSearch,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  formatDateTimeID,
  formatRupiah,
  ORDER_STATUS_META,
} from "@/lib/utils";
import type { OrderItemSummary, OrderStatus } from "@/types";

interface MyOrderCard {
  orderNumber: string;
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
  items: OrderItemSummary[];
}

export default function PesananSayaPage() {
  const { getLocalOrders, isHydrated } = useCart();
  const [orders, setOrders] = useState<MyOrderCard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    const saved = getLocalOrders();
    if (saved.length === 0) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lookups: saved.map((s) => ({
            orderNumber: s.orderNumber,
            customerPhone: s.customerPhone,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders)) {
        setOrders(data.orders);
      }
    } catch {
      // Abaikan
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    const saved = getLocalOrders();
    if (saved.length === 0) {
      Promise.resolve().then(() => {
        if (active) {
          setOrders([]);
          setLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }

    fetch("/api/orders/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lookups: saved.map((s) => ({
          orderNumber: s.orderNumber,
          customerPhone: s.customerPhone,
        })),
      }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (active && ok && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated]);

  const snapScriptUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";

  const handleResumePay = (snapToken: string) => {
    if (window.snap) {
      window.snap.pay(snapToken, {
        onSuccess: () => void fetchOrders(),
        onPending: () => void fetchOrders(),
        onClose: () => void fetchOrders(),
      });
    }
  };

  return (
    <>
      <Script
        src={snapScriptUrl}
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
        strategy="afterInteractive"
      />
      <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Pesanan Saya
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Riwayat pesanan yang dibuat dari perangkat ini.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOrders()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Muat Ulang
            </button>
            <Link
              href="/lacak"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <PackageSearch className="h-3.5 w-3.5" />
              Lacak Manual
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 text-center text-sm text-slate-500">
            Mengambil status pesanan terbaru dari server...
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Package className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Belum Ada Riwayat Pesanan di Browser Ini
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Jika Anda memesan dari perangkat lain, gunakan halaman Lacak
              Pesanan dengan nomor HP dan nomor pesanan Anda.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white"
              >
                <ShoppingBag className="h-4 w-4" />
                Mulai Belanja
              </Link>
              <Link
                href="/lacak"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700"
              >
                Lacak dengan No HP
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((order) => {
              const meta =
                ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
              return (
                <div
                  key={order.orderNumber}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {order.orderNumber}
                      </span>
                      <p className="text-xs text-slate-500">
                        {formatDateTimeID(order.createdAt)} • {order.cityOnly}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold ${meta.colorClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-slate-700"
                      >
                        <span>
                          {item.product_name} ({item.size}) × {item.quantity}
                        </span>
                        <span className="font-semibold">
                          {formatRupiah(item.total_price)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="text-xs text-slate-600">
                      <p>
                        Kurir: <strong>{order.courier}</strong>{" "}
                        {order.waybillNumber && (
                          <span>
                            • Resi:{" "}
                            <strong className="font-mono text-slate-900">
                              {order.waybillNumber}
                            </strong>
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                        Total: {formatRupiah(order.total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {order.status === "pending" && order.snapToken && (
                        <button
                          type="button"
                          onClick={() => handleResumePay(order.snapToken!)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Bayar
                        </button>
                      )}
                      <Link
                        href={`/lacak?order=${encodeURIComponent(order.orderNumber)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <PackageSearch className="h-3.5 w-3.5" />
                        Detail & Lacak
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
