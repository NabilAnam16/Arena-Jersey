"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  COURIER_LIST,
  formatDateTimeID,
  formatRupiah,
  ORDER_STATUS_META,
} from "@/lib/utils";
import type { OrderStatus, Product } from "@/types";

interface AdminOrderItem {
  id: string;
  product_name: string;
  size: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface AdminShipment {
  id: string;
  waybill_number: string;
  courier: string;
  courier_service: string;
  status: string;
}

interface AdminOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postal_code: string;
  subtotal: number;
  shipping_cost: number;
  total: number;
  courier: string;
  courier_service: string;
  status: OrderStatus;
  payment_status: string;
  created_at: string;
  order_items: AdminOrderItem[];
  shipments: AdminShipment | AdminShipment[] | null;
}

const SIZE_LIST = ["S", "M", "L", "XL", "XXL"] as const;

export function AdminDashboard() {
  const supabaseConfigured = isSupabaseConfigured();

  const [authLoading, setAuthLoading] = useState(supabaseConfigured);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"orders" | "products">("orders");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Per-order draft edits (status, nomor resi, kurir)
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { status: OrderStatus; waybill: string; courier: string }>
  >({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  // Per-product draft edits
  const [productDrafts, setProductDrafts] = useState<
    Record<string, { price: number; variants: Record<string, number> }>
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  // Form upload produk baru
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newClub, setNewClub] = useState("");
  const [newLeague, setNewLeague] = useState("Premier League");
  const [newSeason, setNewSeason] = useState("2024/2025");
  const [newCategory, setNewCategory] = useState("Home");
  const [newPrice, setNewPrice] = useState("1399000");
  const [newWeight, setNewWeight] = useState("250");
  const [newDescription, setNewDescription] = useState("");
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [newImages, setNewImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [newStocks, setNewStocks] = useState<Record<string, number>>({
    S: 5,
    M: 10,
    L: 10,
    XL: 5,
    XXL: 3,
  });

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabaseConfigured]);

  const loadAdminData = async () => {
    setLoadingData(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        fetch(`/api/admin/orders?status=${encodeURIComponent(statusFilter)}`),
        fetch("/api/admin/products"),
      ]);

      const ordersJson = await ordersRes.json();
      const productsJson = await productsRes.json();

      if (!ordersRes.ok) {
        throw new Error(ordersJson.error || "Gagal memuat pesanan.");
      }

      const loadedOrders: AdminOrder[] = ordersJson.orders || [];
      setOrders(loadedOrders);

      const drafts: typeof orderDrafts = {};
      for (const o of loadedOrders) {
        const ship = Array.isArray(o.shipments) ? o.shipments[0] : o.shipments;
        drafts[o.id] = {
          status: o.status,
          waybill: ship?.waybill_number || "",
          courier: ship?.courier || o.courier || "jne",
        };
      }
      setOrderDrafts(drafts);

      if (productsRes.ok) {
        const loadedProducts: Product[] = productsJson.products || [];
        setProducts(loadedProducts);

        const pDrafts: typeof productDrafts = {};
        for (const p of loadedProducts) {
          const vMap: Record<string, number> = {};
          for (const v of p.product_variants || []) {
            vMap[v.id] = v.stock;
          }
          pDrafts[p.id] = { price: p.price, variants: vMap };
        }
        setProductDrafts(pDrafts);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data admin.",
      });
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!userEmail) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void loadAdminData();
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmail, statusFilter]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        throw new Error(error.message);
      }
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Email atau password salah."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setUserEmail(null);
    setOrders([]);
    setProducts([]);
  };

  const handleSaveOrder = async (
    orderId: string,
    overrideStatus?: OrderStatus
  ) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;

    const statusToSave = overrideStatus ?? draft.status;
    if (overrideStatus === "shipped" && !draft.waybill.trim()) {
      setFeedback({
        type: "error",
        text: "Masukkan nomor resi terlebih dahulu sebelum menandai pesanan Dikirim.",
      });
      return;
    }

    setFeedback(null);
    setSavingOrderId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusToSave,
          waybillNumber: draft.waybill.trim(),
          courier: draft.courier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pesanan.");
      setFeedback({
        type: "success",
        text:
          overrideStatus === "shipped"
            ? `Resi ${draft.waybill.trim().toUpperCase()} tersimpan & status diubah menjadi Dikirim.`
            : "Perubahan status dan resi pesanan berhasil disimpan.",
      });
      void loadAdminData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan pesanan.",
      });
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveProduct = async (productId: string) => {
    const draft = productDrafts[productId];
    if (!draft) return;

    setFeedback(null);
    setSavingProductId(productId);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: Number(draft.price),
          variants: Object.entries(draft.variants).map(([id, stock]) => ({
            id,
            stock: Number(stock),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan stok.");
      setFeedback({
        type: "success",
        text: "Harga dan stok produk berhasil diperbarui.",
      });
      void loadAdminData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memperbarui produk.",
      });
    } finally {
      setSavingProductId(null);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !product.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status produk.");
      setFeedback({
        type: "success",
        text: product.is_active
          ? `${product.name} disembunyikan dari katalog.`
          : `${product.name} diaktifkan kembali di katalog.`,
      });
      void loadAdminData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengubah produk.",
      });
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setFeedback(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Gagal upload ${file.name}`);
        }
        uploadedUrls.push(data.url);
      }
      setNewImages((prev) => [...prev, ...uploadedUrls]);
      setFeedback({
        type: "success",
        text: `${uploadedUrls.length} gambar berhasil diupload ke Supabase Storage.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Gagal mengupload file gambar.",
      });
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setNewImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCreatingProduct(true);
    try {
      const imagesToSave =
        newImages.length > 0
          ? newImages
          : ["/images/jerseys/indonesia-home-1.svg"];

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          club: newClub,
          league: newLeague,
          season: newSeason,
          category: newCategory,
          price: Number(newPrice),
          weight_grams: Number(newWeight),
          description:
            newDescription.trim() ||
            `${newName} original berlisensi resmi musim ${newSeason}.`,
          is_featured: newIsFeatured,
          images: imagesToSave,
          variants: SIZE_LIST.map((size) => ({
            size,
            stock: Math.max(0, Number(newStocks[size] ?? 0)),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah produk.");

      setShowNewForm(false);
      setNewName("");
      setNewClub("");
      setNewDescription("");
      setNewImages([]);
      setNewIsFeatured(false);
      setFeedback({
        type: "success",
        text: "Produk jersey baru berhasil diupload ke katalog!",
      });
      void loadAdminData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menambah produk.",
      });
    } finally {
      setCreatingProduct(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-500">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <h1 className="text-lg font-extrabold">
            Supabase Belum Dikonfigurasi
          </h1>
          <p className="mt-2">
            Panel Admin memerlukan Supabase Auth dan Service Role Key. Lengkapi{" "}
            <code className="font-mono">.env.local</code> sesuai panduan di{" "}
            <code className="font-mono">README.md</code>, lalu jalankan ulang
            server.
          </p>
        </div>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-extrabold text-slate-900">
            Login Panel Admin
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Masuk menggunakan akun Supabase Auth yang terdaftar sebagai admin.
          </p>

          {loginError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Email Admin
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@arenajersey.id"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk ke Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Dashboard Admin Arena Jersey
          </h1>
          <p className="text-xs text-slate-500">Login sebagai: {userEmail}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAdminData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            activeTab === "orders"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <Truck className="h-4 w-4" />
          Pesanan & Input Resi ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            activeTab === "products"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          Upload & Stok Produk ({products.length})
        </button>
      </div>

      {loadingData ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Memuat data dari Supabase...
        </div>
      ) : activeTab === "orders" ? (
        <div className="mt-5 space-y-4">
          {/* Filter Status */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Status:</span>
            {[
              { value: "all", label: "Semua" },
              { value: "pending", label: "Menunggu Bayar" },
              { value: "paid", label: "Sudah Dibayar" },
              { value: "processing", label: "Diproses" },
              { value: "shipped", label: "Dikirim" },
              { value: "completed", label: "Selesai" },
              { value: "cancelled", label: "Dibatalkan" },
            ].map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  statusFilter === f.value
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              <Package className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              Belum ada pesanan untuk filter ini.
            </div>
          ) : (
            orders.map((order) => {
              const draft = orderDrafts[order.id] || {
                status: order.status,
                waybill: "",
                courier: order.courier,
              };
              const meta =
                ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
              const isSaving = savingOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-extrabold text-slate-900">
                          {order.order_number}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.colorClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTimeID(order.created_at)} • Payment:{" "}
                        <strong>{order.payment_status}</strong>
                      </p>
                    </div>
                    <p className="text-base font-black text-emerald-700">
                      {formatRupiah(order.total)}
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="font-bold text-slate-900">
                        {order.customer_name} ({order.customer_phone})
                      </p>
                      <p className="text-slate-500">{order.customer_email}</p>
                      <p className="mt-1 text-slate-700">
                        {order.address}, Kec. {order.district}, {order.city},{" "}
                        {order.province} {order.postal_code}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                      {order.order_items?.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span className="font-medium text-slate-800">
                            {item.product_name} ({item.size}) × {item.quantity}
                          </span>
                          <span className="font-bold text-slate-900">
                            {formatRupiah(item.total_price)}
                          </span>
                        </div>
                      ))}
                      <div className="border-t border-slate-200 pt-1 flex justify-between text-slate-600">
                        <span>Ongkir ({order.courier_service})</span>
                        <span>{formatRupiah(order.shipping_cost)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Form Input Resi & Ubah Status */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Update Pengiriman & Nomor Resi Pembeli
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-500">
                          Status Pesanan
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [order.id]: {
                                ...draft,
                                status: e.target.value as OrderStatus,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                        >
                          <option value="pending">Menunggu Bayar</option>
                          <option value="paid">Sudah Dibayar</option>
                          <option value="processing">Diproses</option>
                          <option value="shipped">Dikirim</option>
                          <option value="completed">Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500">
                          Kurir
                        </label>
                        <select
                          value={draft.courier}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [order.id]: {
                                ...draft,
                                courier: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                        >
                          {COURIER_LIST.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-500">
                          Nomor Resi (AWB)
                        </label>
                        <input
                          type="text"
                          value={draft.waybill}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [order.id]: {
                                ...draft,
                                waybill: e.target.value,
                              },
                            }))
                          }
                          placeholder="Contoh: JNE123456789"
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono uppercase"
                        />
                      </div>

                      <div className="flex items-end gap-2 sm:col-span-4">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveOrder(order.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Simpan
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            void handleSaveOrder(order.id, "shipped")
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Simpan & Kirim
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              {showNewForm ? "Tutup Form" : "Upload Produk Baru"}
            </button>
          </div>

          {showNewForm && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm space-y-5"
            >
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  Upload Produk Jersey Baru
                </h2>
                <p className="text-xs text-slate-500">
                  Lengkapi detail jersey, upload foto produk, dan atur stok awal
                  tiap ukuran.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Jersey *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Jersey Chelsea Home 2024/25 Original"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Klub / Tim *
                  </label>
                  <input
                    type="text"
                    required
                    value={newClub}
                    onChange={(e) => setNewClub(e.target.value)}
                    placeholder="Contoh: Chelsea"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Liga / Kompetisi
                  </label>
                  <input
                    type="text"
                    value={newLeague}
                    onChange={(e) => setNewLeague(e.target.value)}
                    placeholder="Premier League"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Musim
                  </label>
                  <input
                    type="text"
                    value={newSeason}
                    onChange={(e) => setNewSeason(e.target.value)}
                    placeholder="2024/2025"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Kategori
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="Home">Home</option>
                    <option value="Away">Away</option>
                    <option value="Third">Third</option>
                    <option value="Goalkeeper">Goalkeeper</option>
                    <option value="Special">Special Edition</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Harga (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Berat Kemasan (gram)
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={newIsFeatured}
                      onChange={(e) => setNewIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    Tampilkan sebagai Produk Unggulan
                  </label>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Deskripsi Produk
                  </label>
                  <textarea
                    rows={3}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Jelaskan bahan, teknologi kain, keaslian BNWT, dan detail jersey..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload Foto Produk */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label className="block text-xs font-bold text-slate-800">
                  Foto Produk (Upload ke Supabase Storage atau Tambah URL)
                </label>

                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4" />
                    )}
                    {uploadingImage ? "Mengupload..." : "Pilih & Upload Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      multiple
                      disabled={uploadingImage}
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-1 min-w-[220px] gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Atau tempel URL gambar (https://...)"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Tambah URL
                    </button>
                  </div>
                </div>

                {newImages.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {newImages.map((img, idx) => (
                      <div
                        key={`${img}-${idx}`}
                        className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <img
                          src={img}
                          alt={`Preview ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute right-1 top-1 rounded-full bg-red-600 p-0.5 text-white shadow"
                          aria-label="Hapus gambar"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Jika belum upload foto, gambar placeholder default akan
                    digunakan sementara.
                  </p>
                )}
              </div>

              {/* Stok Awal per Ukuran */}
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Stok Awal per Ukuran
                </span>
                <div className="mt-2 grid grid-cols-5 gap-2 sm:max-w-md">
                  {SIZE_LIST.map((size) => (
                    <div key={size}>
                      <label className="block text-[11px] font-bold text-slate-500">
                        {size}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={newStocks[size] ?? 0}
                        onChange={(e) =>
                          setNewStocks((prev) => ({
                            ...prev,
                            [size]: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creatingProduct || uploadingImage}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {creatingProduct && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Simpan & Publikasikan Produk
                </button>
              </div>
            </form>
          )}

          {products.map((product) => {
            const draft = productDrafts[product.id];
            const isSavingProd = savingProductId === product.id;
            const thumb =
              product.images?.[0] || "/images/jerseys/indonesia-home-1.svg";

            return (
              <div
                key={product.id}
                className={`rounded-2xl border bg-white p-5 ${
                  product.is_active
                    ? "border-slate-200"
                    : "border-red-200 bg-red-50/30 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={thumb}
                      alt={product.name}
                      className="h-14 w-14 rounded-xl border border-slate-200 object-cover bg-slate-100"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-emerald-700">
                          {product.club} • {product.league}
                        </p>
                        {!product.is_active && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {product.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-500">
                      Harga (Rp):
                    </label>
                    <input
                      type="number"
                      value={draft?.price ?? product.price}
                      onChange={(e) =>
                        setProductDrafts((prev) => ({
                          ...prev,
                          [product.id]: {
                            ...(prev[product.id] || {
                              price: product.price,
                              variants: {},
                            }),
                            price: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-32 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-3">
                  {product.product_variants.map((v) => (
                    <div key={v.id} className="w-20">
                      <label className="block text-[11px] font-bold text-slate-500">
                        Stok {v.size}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draft?.variants?.[v.id] ?? v.stock}
                        onChange={(e) =>
                          setProductDrafts((prev) => ({
                            ...prev,
                            [product.id]: {
                              ...(prev[product.id] || {
                                price: product.price,
                                variants: {},
                              }),
                              variants: {
                                ...(prev[product.id]?.variants || {}),
                                [v.id]: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm font-bold"
                      />
                    </div>
                  ))}

                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleProductActive(product)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {product.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>

                    <button
                      type="button"
                      disabled={isSavingProd}
                      onClick={() => void handleSaveProduct(product.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {isSavingProd ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Simpan Stok
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
