export type SizeOption = "S" | "M" | "L" | "XL" | "XXL";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  club: string;
  league: string;
  season: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  weight_grams: number;
  is_featured: boolean;
  is_active: boolean;
  created_at?: string;
  product_variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  club: string;
  size: string;
  price: number;
  weightGrams: number;
  image: string;
  quantity: number;
  maxStock: number;
}

export interface ShippingRate {
  courier_code: string;
  courier_name: string;
  service_code: string;
  service_name: string;
  description: string;
  duration: string;
  price: number;
}

export interface TrackingEvent {
  note: string;
  updated_at: string;
  status?: string;
  location?: string;
}

export interface OrderItemSummary {
  id?: string;
  product_name: string;
  size: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface LocalOrderRecord {
  orderNumber: string;
  customerPhone: string;
  total: number;
  createdAt: string;
  status: OrderStatus;
}
