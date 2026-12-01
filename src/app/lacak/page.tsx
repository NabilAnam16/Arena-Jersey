"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import {
  COURIER_LIST,
  formatDateTimeID,
  formatRupiah,
  ORDER_STATUS_META,
} from "@/lib/utils";
import type { OrderItemSummary, OrderStatus, TrackingEvent } from "@/types";

interface WaybillResult {
  waybill: string;
  courier: string;
  status: string;
  origin?: string;
  destination?: string;
  history: TrackingEvent[];
  provider: string;
  message?: string;
  success: boolean;
}

interface OrderTrackResult {
  orderNumber: string;
  customerNameMasked: string;
  customerPhoneMasked: string;
  cityOnly: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  courier: string;
  courierService: string;
  waybillNumber: string | null;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  items: OrderItemSummary[];
  timeline: TrackingEvent[];
}

const PROGRESS_STEPS = [
  { key: "pending", label: "Menunggu Bayar" },
  { key: "processing", label: "Diproses" },
  { key: "shipped", label: "Dikirim" },
  { key: "completed", label: "Selesai" },
];

function LacakContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";

  const [mode, setMode] = useState<"waybill" | "order">(
    initialOrder ? "order" : "order"
  );

  // Mode 1 state
  const [waybill, setWaybill] = useState("");
  const [courier, setCourier] = useState("jne");
  const [waybillResult, setWaybillResult] = useState<WaybillResult | null>(
    null
  );

  // Mode 2 state
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [orderResult, setOrderResult] = useState<OrderTrackResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTrackWaybill = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setWaybillResult(null);

    if (!waybill.trim()) {
      setErrorMsg("Masukkan nomor resi terlebih dahulu.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/track?waybill=${encodeURIComponent(waybill.trim())}&courier=${encodeURIComponent(courier)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal melacak nomor resi.");
      }
      setWaybillResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat cek resi."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOrderResult(null);

    if (!orderNumber.trim() || !phone.trim()) {
      setErrorMsg("Nomor pesanan dan nomor HP wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Pesanan tidak ditemukan.");
      }
      setOrderResult(data.order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal melacak pesanan."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          <PackageSearch className="h-3.5 w-3.5" />
          Pelacakan Real-Time
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Cek Resi & Lacak Pesanan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pantau status pesanan jersey atau riwayat perjalanan paket Anda.
        </p>
      </div>

      {/* Switch Mode */}
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
        <button
          type="button"
          onClick={() => {
            setMode("order");
            setErrorMsg(null);
          }}
          className={`rounded-xl py-2.5 text-xs font-bold transition-colors sm:text-sm ${
            mode === "order"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Lacak Pesanan (No. HP)
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("waybill");
            setErrorMsg(null);
          }}
          className={`rounded-xl py-2.5 text-xs font-bold transition-colors sm:text-sm ${
            mode === "waybill"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Cek Resi Kurir
        </button>
      </div>

      {/* Form Mode 2: Nomor Pesanan + Nomor HP */}
      {mode === "order" && (
        <form
          onSubmit={handleTrackOrder}
          className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nomor Pesanan
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Contoh: JRS-20261202-ABCD"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nomor HP Saat Checkout
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxx / 62812xxx / +62812xxx"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              Data pribadi disensor otomatis demi privasi Anda.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Lacak Pesanan
            </button>
          </div>
        </form>
      )}

      {/* Form Mode 1: Resi + Kurir */}
      {mode === "waybill" && (
        <form
          onSubmit={handleTrackWaybill}
          className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nomor Resi (AWB)
              </label>
              <input
                type="text"
                required
                value={waybill}
                onChange={(e) => setWaybill(e.target.value)}
                placeholder="Masukkan nomor resi"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Pilih Kurir
              </label>
              <select
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              >
                {COURIER_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Truck className="h-4 w-4" />
              )}
              Cek Perjalanan Paket
            </button>
          </div>
        </form>
      )}

      {/* Pesan Error */}
      {errorMsg && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Hasil Mode 2: Lacak Pesanan */}
      {mode === "order" && orderResult && (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-slate-500">Nomor Pesanan</p>
                <p className="font-mono text-lg font-extrabold text-slate-900">
                  {orderResult.orderNumber}
                </p>
              </div>
              <span
                className={`rounded-full border px-3.5 py-1 text-xs font-bold ${
                  (
                    ORDER_STATUS_META[orderResult.status] ||
                    ORDER_STATUS_META.pending
                  ).colorClass
                }`}
              >
                {
                  (
                    ORDER_STATUS_META[orderResult.status] ||
                    ORDER_STATUS_META.pending
                  ).label
                }
              </span>
            </div>

            {/* Stepper Status */}
            {orderResult.status !== "cancelled" && (
              <div className="mt-5 grid grid-cols-4 gap-2">
                {PROGRESS_STEPS.map((step, idx) => {
                  const activeIdx =
                    (
                      ORDER_STATUS_META[orderResult.status] ||
                      ORDER_STATUS_META.pending
                    ).stepIndex;
                  const reached = idx <= activeIdx;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                          reached
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {reached ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <p
                        className={`mt-1.5 text-[11px] font-bold ${
                          reached ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Data Penerima (Disensor) */}
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Penerima</span>
                <p className="mt-0.5 font-bold text-slate-900">
                  {orderResult.customerNameMasked} (
                  {orderResult.customerPhoneMasked})
                </p>
              </div>
              <div>
                <span className="text-slate-500">Kota Tujuan</span>
                <p className="mt-0.5 flex items-center gap-1 font-bold text-slate-900">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {orderResult.cityOnly}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Kurir</span>
                <p className="mt-0.5 font-bold text-slate-900">
                  {orderResult.courier} — {orderResult.courierService}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Nomor Resi</span>
                <p className="mt-0.5 font-mono font-bold text-slate-900">
                  {orderResult.waybillNumber || "Belum diterbitkan"}
                </p>
              </div>
            </div>

            {/* Rincian Item */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Item Pesanan
              </p>
              <div className="mt-2 space-y-1.5 text-sm">
                {orderResult.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700">
                      {item.product_name} ({item.size}) × {item.quantity}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatRupiah(item.total_price)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold">
                <span>Total (termasuk ongkir)</span>
                <span className="text-emerald-700">
                  {formatRupiah(orderResult.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Timeline Pelacakan */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Clock className="h-4 w-4 text-emerald-600" />
              Timeline Pelacakan
            </h2>

            <div className="mt-4 space-y-4 border-l-2 border-emerald-200 pl-4">
              {orderResult.timeline.map((ev, idx) => (
                <div key={idx} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <p className="text-xs font-semibold text-slate-400">
                    {formatDateTimeID(ev.updated_at)}
                    {ev.location ? ` • ${ev.location}` : ""}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-800">
                    {ev.note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hasil Mode 1: Cek Resi */}
      {mode === "waybill" && waybillResult && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs text-slate-500">
                {waybillResult.courier} • Sumber: {waybillResult.provider}
              </p>
              <p className="font-mono text-lg font-extrabold text-slate-900">
                {waybillResult.waybill}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 uppercase">
              <PackageCheck className="h-3.5 w-3.5" />
              {waybillResult.status}
            </span>
          </div>

          {!waybillResult.success ? (
            <p className="mt-4 text-sm text-amber-700">
              {waybillResult.message ||
                "Riwayat resi belum tersedia dari kurir."}
            </p>
          ) : (
            <div className="mt-4 space-y-4 border-l-2 border-emerald-200 pl-4">
              {waybillResult.history.map((ev, idx) => (
                <div key={idx} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <p className="text-xs font-semibold text-slate-400">
                    {formatDateTimeID(ev.updated_at)}
                    {ev.location ? ` • ${ev.location}` : ""}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-800">
                    {ev.note}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LacakPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-slate-500">
          Memuat halaman pelacakan...
        </div>
      }
    >
      <LacakContent />
    </Suspense>
  );
}
