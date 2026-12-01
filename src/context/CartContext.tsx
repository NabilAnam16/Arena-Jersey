"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { CartItem, LocalOrderRecord } from "@/types";

const CART_STORAGE_KEY = "arenajersey_cart_v1";
const ORDERS_STORAGE_KEY = "arenajersey_orders_v1";

interface CartContextValue {
  items: CartItem[];
  isHydrated: boolean;
  totalItems: number;
  subtotal: number;
  toastMessage: string | null;
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  clearToast: () => void;
  saveLocalOrder: (record: LocalOrderRecord) => void;
  getLocalOrders: () => LocalOrderRecord[];
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // Abaikan jika storage corrupt
      } finally {
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Abaikan storage quota errors
    }
  }, [items, isHydrated]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const addItem = (incoming: CartItem) => {
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.variantId === incoming.variantId
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        const current = next[existingIndex];
        const newQty = Math.min(
          incoming.maxStock,
          current.quantity + incoming.quantity
        );
        next[existingIndex] = {
          ...current,
          quantity: newQty,
          maxStock: incoming.maxStock,
        };
        return next;
      }
      return [...prev, incoming];
    });
    setToastMessage(`${incoming.name} (${incoming.size}) ditambahkan ke keranjang.`);
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.variantId !== variantId);
      }
      return prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(Math.max(1, quantity), i.maxStock) }
          : i
      );
    });
  };

  const removeItem = (variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const saveLocalOrder = (record: LocalOrderRecord) => {
    try {
      const existing = getLocalOrders();
      const filtered = existing.filter(
        (o) => o.orderNumber !== record.orderNumber
      );
      const updated = [record, ...filtered].slice(0, 20);
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Abaikan
    }
  };

  const getLocalOrders = (): LocalOrderRecord[] => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isHydrated,
        totalItems,
        subtotal,
        toastMessage,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        clearToast: () => setToastMessage(null),
        saveLocalOrder,
        getLocalOrders,
      }}
    >
      {children}
      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl ring-1 ring-white/10 flex items-center justify-between gap-3">
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs text-emerald-400 hover:underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart harus digunakan di dalam CartProvider");
  }
  return ctx;
}
