import type { ShippingRate, TrackingEvent } from "@/types";

export interface ShippingRatesParams {
  destinationPostalCode: string;
  items: Array<{
    name: string;
    value: number;
    weight: number;
    quantity: number;
  }>;
}

export interface ShippingRatesResponse {
  rates: ShippingRate[];
  isSimulated: boolean;
  notice?: string;
}

export interface WaybillTrackingResult {
  success: boolean;
  waybill: string;
  courier: string;
  status: string;
  origin?: string;
  destination?: string;
  history: TrackingEvent[];
  provider: "biteship" | "binderbyte" | "local";
  message?: string;
}

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

function getSimulatedRates(totalWeight: number): ShippingRate[] {
  const kg = Math.max(1, Math.ceil(totalWeight / 1000));
  return [
    {
      courier_code: "jne",
      courier_name: "JNE Express",
      service_code: "reg",
      service_name: "REG (Reguler)",
      description: "Layanan reguler estimasi 2-3 hari kerja",
      duration: "2 - 3 hari",
      price: 18000 * kg,
    },
    {
      courier_code: "jne",
      courier_name: "JNE Express",
      service_code: "yes",
      service_name: "YES (Yakin Esok Sampai)",
      description: "Pengiriman kilat keesokan hari",
      duration: "1 hari",
      price: 34000 * kg,
    },
    {
      courier_code: "jnt",
      courier_name: "J&T Express",
      service_code: "ez",
      service_name: "EZ (Reguler)",
      description: "Pengiriman cepat seluruh Indonesia",
      duration: "2 - 3 hari",
      price: 19000 * kg,
    },
    {
      courier_code: "sicepat",
      courier_name: "SiCepat",
      service_code: "reg",
      service_name: "REG",
      description: "Layanan reguler ekonomis SiCepat",
      duration: "2 - 3 hari",
      price: 17500 * kg,
    },
    {
      courier_code: "anteraja",
      courier_name: "AnterAja",
      service_code: "reg",
      service_name: "Reguler",
      description: "Pengiriman reguler AnterAja",
      duration: "2 - 4 hari",
      price: 16500 * kg,
    },
  ];
}

export async function fetchBiteshipRates(
  params: ShippingRatesParams
): Promise<ShippingRatesResponse> {
  const apiKey = process.env.BITESHIP_API_KEY?.trim();
  const originPostalCode =
    Number(process.env.BITESHIP_ORIGIN_POSTAL_CODE || "10110") || 10110;
  const couriers =
    process.env.BITESHIP_COURIERS?.trim() || "jne,jnt,sicepat,anteraja,pos";

  const totalWeight = params.items.reduce(
    (sum, item) => sum + Math.max(100, item.weight) * item.quantity,
    0
  );

  if (!apiKey) {
    return {
      rates: getSimulatedRates(totalWeight),
      isSimulated: true,
      notice:
        "BITESHIP_API_KEY belum diisi. Menampilkan estimasi ongkir simulasi.",
    };
  }

  const destinationCode = Number(params.destinationPostalCode.replace(/\D/g, ""));
  if (!destinationCode || String(destinationCode).length !== 5) {
    throw new Error("Kode pos tujuan harus 5 digit angka yang valid.");
  }

  const response = await fetch(`${BITESHIP_BASE_URL}/rates/couriers`, {
    method: "POST",
    headers: {
      Authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      origin_postal_code: originPostalCode,
      destination_postal_code: destinationCode,
      couriers,
      items: params.items.map((item) => ({
        name: item.name.slice(0, 60),
        value: item.value,
        weight: Math.max(100, item.weight),
        quantity: item.quantity,
      })),
    }),
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.error || data?.message || "Gagal mengambil tarif ongkir dari Biteship."
    );
  }

  const pricing = Array.isArray(data.pricing) ? data.pricing : [];
  const rates: ShippingRate[] = pricing.map((p: Record<string, unknown>) => ({
    courier_code: String(p.courier_code || ""),
    courier_name: String(p.courier_name || p.company || ""),
    service_code: String(p.courier_service_code || ""),
    service_name: String(p.courier_service_name || ""),
    description: String(p.description || ""),
    duration: String(p.duration || p.shipment_duration_range || "-"),
    price: Number(p.price || 0),
  }));

  return {
    rates,
    isSimulated: false,
  };
}

export async function trackWaybillExternal(
  waybill: string,
  courier: string
): Promise<WaybillTrackingResult> {
  const cleanWaybill = waybill.trim();
  const cleanCourier = courier.trim().toLowerCase();

  const biteshipKey = process.env.BITESHIP_API_KEY?.trim();
  const binderByteKey = process.env.BINDERBYTE_API_KEY?.trim();

  // 1. Prioritaskan Biteship Tracking API
  if (biteshipKey) {
    try {
      const res = await fetch(
        `${BITESHIP_BASE_URL}/trackings/${encodeURIComponent(cleanWaybill)}/couriers/${encodeURIComponent(cleanCourier)}`,
        {
          method: "GET",
          headers: {
            Authorization: biteshipKey,
          },
          cache: "no-store",
        }
      );

      const data = await res.json();
      if (res.ok && data?.success) {
        const rawHistory = Array.isArray(data.history) ? data.history : [];
        const history: TrackingEvent[] = rawHistory.map(
          (h: Record<string, unknown>) => ({
            note: String(h.note || h.description || "-"),
            updated_at: String(h.updated_at || h.date || ""),
            status: h.status ? String(h.status) : undefined,
          })
        );

        return {
          success: true,
          waybill: String(data.waybill_id || cleanWaybill),
          courier: String(data.courier?.company || cleanCourier).toUpperCase(),
          status: String(data.status || "in_transit"),
          origin: data.origin?.contact_name || data.origin?.address || undefined,
          destination:
            data.destination?.contact_name ||
            data.destination?.address ||
            undefined,
          history,
          provider: "biteship",
        };
      }
    } catch {
      // Lanjut coba BinderByte jika tersedia
    }
  }

  // 2. Fallback ke BinderByte API jika BINDERBYTE_API_KEY tersedia
  if (binderByteKey) {
    try {
      const url = `https://api.binderbyte.com/v1/track?api_key=${encodeURIComponent(
        binderByteKey
      )}&courier=${encodeURIComponent(cleanCourier)}&awb=${encodeURIComponent(
        cleanWaybill
      )}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();

      if (res.ok && data?.status === 200 && data?.data) {
        const rawHistory = Array.isArray(data.data.history)
          ? data.data.history
          : [];
        const history: TrackingEvent[] = rawHistory.map(
          (h: Record<string, unknown>) => ({
            note: String(h.desc || "-"),
            updated_at: String(h.date || ""),
            location: h.location ? String(h.location) : undefined,
          })
        );

        return {
          success: true,
          waybill: String(data.data.summary?.awb || cleanWaybill),
          courier: String(
            data.data.summary?.courier || cleanCourier
          ).toUpperCase(),
          status: String(data.data.summary?.status || "DELIVERING"),
          origin: data.data.detail?.origin || undefined,
          destination: data.data.detail?.destination || undefined,
          history,
          provider: "binderbyte",
        };
      }
    } catch {
      // Lanjut ke pesan error
    }
  }

  return {
    success: false,
    waybill: cleanWaybill,
    courier: cleanCourier.toUpperCase(),
    status: "unavailable",
    history: [],
    provider: "local",
    message:
      !biteshipKey && !binderByteKey
        ? "API pelacakan resi (BITESHIP_API_KEY / BINDERBYTE_API_KEY) belum dikonfigurasi di server."
        : "Data resi tidak ditemukan atau kurir belum mengupdate perjalanan paket.",
  };
}
