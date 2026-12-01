import crypto from "node:crypto";

export interface MidtransItemDetail {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface CreateSnapTransactionInput {
  orderId: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    address: string;
    city: string;
    postal_code: string;
  };
  items: MidtransItemDetail[];
  finishUrl?: string;
}

export interface SnapTransactionResponse {
  token: string;
  redirect_url: string;
}

export function getMidtransSnapBaseUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

export function getMidtransCoreBaseUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";
}

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

export async function createMidtransSnapTransaction(
  input: CreateSnapTransactionInput
): Promise<SnapTransactionResponse> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi di .env.local");
  }

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const nameParts = input.customerName.trim().split(/\s+/);
  const firstName = nameParts[0] || input.customerName;
  const lastName = nameParts.slice(1).join(" ") || undefined;

  const payload = {
    transaction_details: {
      order_id: input.orderId,
      gross_amount: input.grossAmount,
    },
    credit_card: {
      secure: true,
    },
    item_details: input.items.map((item) => ({
      id: item.id.slice(0, 50),
      price: Math.round(item.price),
      quantity: item.quantity,
      name: item.name.slice(0, 50),
    })),
    customer_details: {
      first_name: firstName,
      last_name: lastName,
      email: input.customerEmail,
      phone: input.customerPhone,
      shipping_address: {
        first_name: firstName,
        last_name: lastName,
        email: input.customerEmail,
        phone: input.customerPhone,
        address: input.shippingAddress.address.slice(0, 200),
        city: input.shippingAddress.city.slice(0, 50),
        postal_code: input.shippingAddress.postal_code,
        country_code: "IDN",
      },
    },
    callbacks: input.finishUrl
      ? {
          finish: input.finishUrl,
        }
      : undefined,
  };

  const response = await fetch(getMidtransSnapBaseUrl(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data?.token) {
    const message =
      Array.isArray(data?.error_messages) && data.error_messages.length > 0
        ? data.error_messages.join(", ")
        : data?.status_message || "Gagal membuat transaksi Midtrans Snap";
    throw new Error(message);
  }

  return {
    token: data.token as string,
    redirect_url: data.redirect_url as string,
  };
}

/**
 * Verifikasi signature Midtrans webhook:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey || !params.signatureKey) return false;

  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`;
  const expected = crypto.createHash("sha512").update(raw).digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signatureKey, "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
