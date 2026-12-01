"use client";

import { useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah, isValidIndonesianPhone } from "@/lib/utils";
import type { ShippingRate } from "@/types";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, isHydrated, subtotal, clearCart, saveLocalOrder } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [address, setAddress] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [ratesNotice, setRatesNotice] = useState<string | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [selectedRateKey, setSelectedRateKey] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedRate = rates.find(
    (r) => `${r.courier_code}:${r.service_code}` === selectedRateKey
  );
  const shippingCost = selectedRate?.price || 0;
  const grandTotal = subtotal + shippingCost;

  const snapScriptUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";

  const handleCalculateShipping = async (codeOverride?: string) => {
    const cleanPostal = (codeOverride ?? postalCode).replace(/\D/g, "");
    if (cleanPostal.length !== 5) {
      setErrorMsg("Masukkan 5 digit kode pos tujuan untuk menghitung ongkir.");
      return;
    }
    if (items.length === 0) return;

    setErrorMsg(null);
    setLoadingRates(true);
    try {
      const res = await fetch("/api/shipping/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationPostalCode: cleanPostal,
          items: items.map((i) => ({
            name: i.name,
            price: i.price,
            weightGrams: i.weightGrams,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghitung ongkos kirim.");
      }

      const list: ShippingRate[] = Array.isArray(data.rates) ? data.rates : [];
      setRates(list);
      setRatesNotice(data.notice || null);
      if (list.length > 0) {
        setSelectedRateKey(`${list[0].courier_code}:${list[0].service_code}`);
      } else {
        setSelectedRateKey("");
      }
    } catch (err) {
      setRates([]);
      setSelectedRateKey("");
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat tarif ongkir."
      );
    } finally {
      setLoadingRates(false);
    }
  };

  const handlePostalCodeChange = (val: string) => {
    const clean = val.replace(/\D/g, "");
    setPostalCode(clean);
    if (clean.length === 5 && items.length > 0) {
      void handleCalculateShipping(clean);
    }
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Keranjang belanja masih kosong.");
      return;
    }

    if (!isValidIndonesianPhone(customerPhone)) {
      setErrorMsg(
        "Format nomor HP tidak valid. Gunakan nomor Indonesia seperti 081234567890 atau +6281234567890."
      );
      return;
    }

    if (!selectedRate) {
      setErrorMsg("Silakan hitung ongkir dan pilih kurir pengiriman terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          address,
          province,
          city,
          district,
          postalCode,
          courier: selectedRate.courier_code,
          courierService: `${selectedRate.courier_name} - ${selectedRate.service_name}`,
          shippingCost: selectedRate.price,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Checkout gagal diproses.");
      }

      saveLocalOrder({
        orderNumber: data.orderNumber,
        customerPhone: data.normalizedPhone || customerPhone,
        total: data.total,
        createdAt: new Date().toISOString(),
        status: "pending",
      });
      clearCart();

      if (window.snap && data.snapToken) {
        window.snap.pay(data.snapToken, {
          onSuccess: () => {
            router.push(
              `/checkout/sukses?order_id=${encodeURIComponent(data.orderNumber)}`
            );
          },
          onPending: () => {
            router.push(
              `/checkout/sukses?order_id=${encodeURIComponent(data.orderNumber)}`
            );
          },
          onError: () => {
            router.push(
              `/checkout/sukses?order_id=${encodeURIComponent(data.orderNumber)}`
            );
          },
          onClose: () => {
            router.push(
              `/checkout/sukses?order_id=${encodeURIComponent(data.orderNumber)}`
            );
          },
        });
      } else if (data.redirectUrl) {
        window.location.assign(data.redirectUrl);
      } else {
        router.push(
          `/checkout/sukses?order_id=${encodeURIComponent(data.orderNumber)}`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat checkout."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        Mempersiapkan halaman checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Keranjang Masih Kosong
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tambahkan jersey ke keranjang terlebih dahulu sebelum melakukan
          checkout.
        </p>
        <Link
          href="/katalog"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Ke Katalog Jersey
        </Link>
      </div>
    );
  }

  return (
    <>
      <Script
        src={snapScriptUrl}
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
        strategy="afterInteractive"
      />

      <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <Link
          href="/keranjang"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Keranjang
        </Link>

        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Checkout & Pembayaran
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Lengkapi alamat pengiriman untuk menghitung ongkir otomatis dari
          Biteship.
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmitCheckout}
          className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Form Alamat & Kurir */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <MapPin className="h-4 w-4 text-emerald-600" />
                Data Penerima & Alamat Pengiriman
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nomor HP / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="081234567890"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="budi@email.com"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Alamat Lengkap (Jalan, No Rumah, RT/RW) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Merdeka No. 17, RT 02 / RW 05"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Provinsi *
                  </label>
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="Jawa Barat"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Kota / Kabupaten *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kota Bandung"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Kecamatan *
                  </label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Coblong"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Kode Pos (5 digit) *
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={postalCode}
                      onChange={(e) => handlePostalCodeChange(e.target.value)}
                      placeholder="40132"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCalculateShipping()}
                      disabled={loadingRates}
                      className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {loadingRates ? "..." : "Cek Ongkir"}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Pilihan Kurir & Layanan */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Truck className="h-4 w-4 text-emerald-600" />
                  Pilih Kurir & Layanan (Biteship)
                </h2>
                {loadingRates && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Menghitung...
                  </span>
                )}
              </div>

              {ratesNotice && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {ratesNotice}
                </div>
              )}

              {rates.length === 0 ? (
                <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  Masukkan 5 digit kode pos tujuan di atas untuk melihat daftar
                  kurir dan ongkos kirim otomatis.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {rates.map((rate) => {
                    const key = `${rate.courier_code}:${rate.service_code}`;
                    const checked = selectedRateKey === key;
                    return (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                          checked
                            ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                            : "border-slate-200 hover:border-emerald-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shippingRate"
                            checked={checked}
                            onChange={() => setSelectedRateKey(key)}
                            className="h-4 w-4 accent-emerald-600"
                          />
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {rate.courier_name} — {rate.service_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              Estimasi tiba: {rate.duration}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-extrabold text-emerald-700">
                          {formatRupiah(rate.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Ringkasan Pesanan & Tombol Bayar */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-28">
              <h2 className="text-base font-extrabold text-slate-900">
                Ringkasan Pesanan
              </h2>

              <div className="mt-4 divide-y divide-slate-100">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Ukuran {item.size} × {item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Produk</span>
                  <span className="font-semibold text-slate-900">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Ongkos Kirim</span>
                  <span className="font-semibold text-slate-900">
                    {shippingCost > 0 ? formatRupiah(shippingCost) : "-"}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-base font-extrabold text-slate-900">
                  Total Bayar
                </span>
                <span className="text-xl font-black text-emerald-700">
                  {formatRupiah(grandTotal)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedRate}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-4 text-sm font-bold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memproses Pembayaran...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    Bayar Sekarang (Midtrans)
                  </>
                )}
              </button>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>
                  Mendukung QRIS, Virtual Account (BCA/BRI/BNI/Mandiri), &
                  E-Wallet
                </span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
