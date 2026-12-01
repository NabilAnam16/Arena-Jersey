import { NextResponse } from "next/server";
import { fetchBiteshipRates } from "@/lib/biteship";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const destinationPostalCode = String(body?.destinationPostalCode || "").trim();
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!/^\d{5}$/.test(destinationPostalCode)) {
      return NextResponse.json(
        { error: "Kode pos tujuan harus berupa 5 digit angka." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang belanja tidak boleh kosong." },
        { status: 400 }
      );
    }

    const sanitizedItems = items.map((item: Record<string, unknown>) => ({
      name: String(item.name || "Jersey Bola Original"),
      value: Math.max(1000, Number(item.price || item.value || 100000)),
      weight: Math.max(100, Number(item.weightGrams || item.weight || 250)),
      quantity: Math.max(1, Number(item.quantity || 1)),
    }));

    const result = await fetchBiteshipRates({
      destinationPostalCode,
      items: sanitizedItems,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghitung ongkos kirim.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
