export type AudienceSlug = "men" | "women" | "kids";

export type CategorySlug =
  | "shirts"
  | "t-shirts"
  | "hoodies"
  | "baggy-pants"
  | "track-pants"
  | "socks";

export type DiscountType = "NONE" | "PERCENT" | "FLAT";

export type FulfillmentMode = "WAREHOUSE_PICKUP" | "LOCAL_DELIVERY";

export type PaymentMethod = "RAZORPAY_UPI" | "COD" | "COUNTER_CASH" | "COUNTER_UPI";

export type OrderStatus =
  | "CONFIRMED"
  | "PACKING"
  | "READY_FOR_PICKUP"
  | "PICKED_UP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface AudienceConfig {
  slug: AudienceSlug;
  name: string;
  tagline: string;
  isActive: boolean;
}

export interface CategoryConfig {
  slug: CategorySlug;
  name: string;
  shortLabel: string;
  description: string;
  image: string;
  sizeType: "ALPHA" | "WAIST" | "SOCK";
}

export interface ProductVariant {
  id: string;
  sku: string;
  barcode: string;
  colorName: string;
  colorHex: string;
  sizeLabel: string;
  mrpPaise: number;
  baseSellingPricePaise: number;
  discountType: DiscountType;
  discountValue: number; // % integer (e.g. 20) OR paise for FLAT
  isPremiumDiscount: boolean; // true => excluded from all coupons
  stockOnHand: number;
  stockReserved: number;
}

export interface SizeMeasurementRow {
  size: string;
  chestOrWaist: string;
  lengthOrInseam: string;
  fitNote: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: CategorySlug;
  audiences: AudienceSlug[];
  fabric: string;
  gsmOrWeight: string;
  fitType: "Baggy" | "Oversized" | "Relaxed" | "Tailored" | "Cushioned";
  description: string;
  careInstructions: string;
  image: string;
  gallery: string[];
  badge?: string;
  featured: boolean;
  sizeChart: SizeMeasurementRow[];
  variants: ProductVariant[];
}

export interface PriceSchedule {
  id: string;
  name: string;
  productId: string;
  discountType: DiscountType;
  discountValue: number;
  isPremiumDiscount: boolean;
  isActive: boolean;
  windowLabel: string; // e.g. "All-Day Drop" or "Happy Hour 4PM-8PM"
}

export interface Coupon {
  code: string;
  label: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number; // percent or paise
  minEligibleSubtotalPaise: number;
  maxDiscountPaise: number;
  isActive: boolean;
}

export interface DeliverySlab {
  id: string;
  label: string;
  minKm: number;
  maxKm: number | null; // null = 20+ km across Navsari & Valsad districts
  baseFeePaise: number;
  perKmExtraPaise: number;
  maxFeePaise: number;
  etaText: string;
}

export interface DistrictLocation {
  id: string;
  name: string;
  district: "Navsari" | "Valsad";
  pincode: string;
  distanceKm: number;
  etaText: string;
}

export interface CartItem {
  variantId: string;
  productId: string;
  quantity: number;
}

export interface ResolvedVariantPrice {
  mrpPaise: number;
  baseSellingPricePaise: number;
  effectiveUnitPricePaise: number;
  itemDiscountPaise: number;
  discountLabel: string | null;
  discountPercentEffective: number;
  isPremiumDiscount: boolean;
  scheduleAppliedName: string | null;
}

export interface OrderLineSnapshot {
  variantId: string;
  productId: string;
  productTitle: string;
  sku: string;
  colorName: string;
  sizeLabel: string;
  image: string;
  quantity: number;
  mrpPaise: number;
  unitPriceAfterItemDiscountPaise: number;
  isPremiumDiscount: boolean;
  couponDiscountPaise: number;
  lineFinalTotalPaise: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  channel: "ONLINE" | "WALKIN_POS";
  fulfillmentMode: FulfillmentMode | "COUNTER_POS";
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: "PAID" | "COD_PENDING" | "COUNTER_PAID";
  customerName: string;
  customerPhone: string;
  locationName: string;
  addressLine: string;
  distanceKm: number;
  promisedEta: string;
  pickupOtp?: string;
  deliveryOtp?: string;
  riderName?: string;
  couponCode?: string | null;
  mrpTotalPaise: number;
  itemDiscountTotalPaise: number;
  couponDiscountTotalPaise: number;
  deliveryFeePaise: number;
  grandTotalPaise: number;
  items: OrderLineSnapshot[];
}

export interface ExchangeRequest {
  id: string;
  orderNumber: string;
  sku: string;
  productTitle: string;
  currentSize: string;
  requestedSize: string;
  reason: "SIZE_ISSUE" | "DEFECTIVE";
  handoverMode: "WAREHOUSE_DROP" | "RIDER_PICKUP";
  notes: string;
  status: "REQUESTED" | "APPROVED" | "IN_TRANSIT" | "COMPLETED";
  createdAt: string;
}

export interface InventoryMovement {
  id: string;
  sku: string;
  productTitle: string;
  delta: number;
  reason: "ONLINE_ORDER" | "WALKIN_POS" | "RESTOCK" | "EXCHANGE_SWAP" | "MANUAL_ADJUST";
  note: string;
  createdAt: string;
}

export type PosterTheme =
  | "obsidian-glass"
  | "silver-mist"
  | "crimson-noir"
  | "slate-split";

export interface HeroPoster {
  id: string;
  isActive: boolean;
  badge: string;
  headlineLine1: string;
  headlineLine2: string;
  description: string;
  offerPillText: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  posterTheme: PosterTheme;
  overlayOpacity: number; // 25 to 90
  textAlignment: "left" | "center";
  showServiceCards: boolean;
}

export interface PosterSliderConfig {
  autoPlay: boolean;
  intervalSeconds: number;
  transitionStyle: "smooth-fade" | "silk-slide";
}
