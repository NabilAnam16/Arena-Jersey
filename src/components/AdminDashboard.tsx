"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Truck,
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
  const [feedback, setFeedback] = useState<string | null>(null);

  // Per-order draft edits
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { status: OrderStatus; waybill: string; courier: string }>
  >({});

  // Per-product draft edits
  const [productDrafts, setProductDrafts] = useState<
    Record<string, { price: number; variants: Record<string, number> }>
  >({});

  // New product form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newClub, setNewClub] = useState("");
  const [newLeague, setNewLeague] = useState("Premier League");
  const [newPrice, setNewPrice] = useState("1399000");
  const [newStockM, setNewStockM] = useState("10");
  const [newStockL, setNewStockL] = useState("10");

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
    setFeedback(null);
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
      setFeedback(
        err instanceof Error ? err.message : "Gagal memuat data admin."
      );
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

  const handleSaveOrder = async (orderId: string) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;

    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: draft.status,
          waybillNumber: draft.waybill,
          courier: draft.courier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pesanan.");
      setFeedback("Perubahan pesanan dan resi berhasil disimpan.");
      void loadAdminData();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Gagal menyimpan pesanan."
      );
    }
  };

  const handleSaveProduct = async (productId: string) => {
    const draft = productDrafts[productId];
    if (!draft) return;

    setFeedback(null);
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
      setFeedback("Harga dan stok produk berhasil diperbarui.");
      void loadAdminData();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Gagal memperbarui produk."
      );
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          club: newClub,
          league: newLeague,
          price: Number(newPrice),
          description: `${newName} original resmi musim 2024/25.`,
          variants: [
            { size: "S", stock: 5 },
            { size: "M", stock: Number(newStockM) },
            { size: "L", stock: Number(newStockL) },
            { size: "XL", stock: 5 },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah produk.");
      setShowNewForm(false);
      setNewName("");
      setNewClub("");
      setFeedback("Produk baru berhasil ditambahkan ke katalog.");
      void loadAdminData();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Gagal menambah produk."
      );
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
                placeholder="admin@garudakit.id"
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
            Dashboard Admin Garudakit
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
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {feedback}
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
          Daftar Pesanan ({orders.length})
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
          Produk & Stok ({products.length})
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

                  {/* Form Update Status & Resi */}
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
                    <div>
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
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                      >
                        <option value="pending">Menunggu Bayar</option>
                        <option value="paid">Sudah Dibayar</option>
                        <option value="processing">Diproses</option>
                        <option value="shipped">Dikirim</option>
                        <option value="completed">Selesai</option>
                        <option value="cancelled">Dibatalkan</option>
                      </select>
                    </div>

                    <div>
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
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                      >
                        {COURIER_LIST.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500">
                        Nomor Resi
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
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono uppercase"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => void handleSaveOrder(order.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Simpan
                      </button>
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
              Tambah Produk Baru
            </button>
          </div>

          {showNewForm && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-3"
            >
              <h2 className="text-sm font-extrabold text-slate-900">
                Tambah Jersey Baru
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama Jersey (mis: Chelsea Home 2024/25)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="text"
                  required
                  value={newClub}
                  onChange={(e) => setNewClub(e.target.value)}
                  placeholder="Nama Klub (mis: Chelsea)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newLeague}
                  onChange={(e) => setNewLeague(e.target.value)}
                  placeholder="Liga"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={newStockM}
                    onChange={(e) => setNewStockM(e.target.value)}
                    placeholder="Stok M"
                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    value={newStockL}
                    onChange={(e) => setNewStockL(e.target.value)}
                    placeholder="Stok L"
                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          )}

          {products.map((product) => {
            const draft = productDrafts[product.id];
            return (
              <div
                key={product.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-emerald-700">
                      {product.club} • {product.league}
                    </p>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {product.name}
                    </h3>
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

                  <button
                    type="button"
                    onClick={() => void handleSaveProduct(product.id)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Simpan Stok
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
