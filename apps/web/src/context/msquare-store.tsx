"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AudienceConfig,
  AudienceSlug,
  CartItem,
  CategorySlug,
  Coupon,
  DeliverySlab,
  DiscountType,
  DistrictLocation,
  ExchangeRequest,
  FulfillmentMode,
  HeroPoster,
  InventoryMovement,
  Order,
  OrderStatus,
  PosterSliderConfig,
  PriceSchedule,
  Product,
} from "@/lib/types";
import {
  INITIAL_AUDIENCES,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_SLABS,
  INITIAL_EXCHANGES,
  INITIAL_HERO_POSTERS,
  INITIAL_MOVEMENTS,
  INITIAL_ORDERS,
  INITIAL_POSTER_SLIDER_CONFIG,
  INITIAL_PRICE_SCHEDULES,
  INITIAL_PRODUCTS,
  NAVSARI_VALSAD_LOCATIONS,
} from "@/lib/seed-data";
import {
  calculateCartQuote,
  CartSummaryQuote,
  FREE_DELIVERY_THRESHOLD_PAISE,
} from "@/lib/pricing-engine";

const STORAGE_KEY = "msquare_platform_state_v2";

interface PersistedState {
  audiences: AudienceConfig[];
  products: Product[];
  priceSchedules: PriceSchedule[];
  coupons: Coupon[];
  deliverySlabs: DeliverySlab[];
  freeAbovePaise: number;
  orders: Order[];
  exchanges: ExchangeRequest[];
  movements: InventoryMovement[];
  cartItems: CartItem[];
  fulfillmentMode: FulfillmentMode;
  selectedLocationId: string;
  appliedCouponCode: string | null;
  theme: "charcoal" | "pearl";
  heroPosters: HeroPoster[];
  posterSliderConfig: PosterSliderConfig;
}

const DEFAULT_PERSISTED_STATE: PersistedState = {
  audiences: INITIAL_AUDIENCES,
  products: INITIAL_PRODUCTS,
  priceSchedules: INITIAL_PRICE_SCHEDULES,
  coupons: INITIAL_COUPONS,
  deliverySlabs: INITIAL_DELIVERY_SLABS,
  freeAbovePaise: FREE_DELIVERY_THRESHOLD_PAISE,
  orders: INITIAL_ORDERS,
  exchanges: INITIAL_EXCHANGES,
  movements: INITIAL_MOVEMENTS,
  cartItems: [
    {
      variantId: "var-baggy-onyx-32",
      productId: "prod-baggy-onyx",
      quantity: 1,
    },
    {
      variantId: "var-tee-m",
      productId: "prod-tee-optic",
      quantity: 1,
    },
  ],
  fulfillmentMode: "LOCAL_DELIVERY",
  selectedLocationId: NAVSARI_VALSAD_LOCATIONS[0].id,
  appliedCouponCode: null,
  theme: "pearl",
  heroPosters: INITIAL_HERO_POSTERS,
  posterSliderConfig: INITIAL_POSTER_SLIDER_CONFIG,
};

interface MSquareContextValue {
  hydrated: boolean;
  theme: "charcoal" | "pearl";
  toggleTheme: () => void;
  heroPosters: HeroPoster[];
  posterSliderConfig: PosterSliderConfig;
  audiences: AudienceConfig[];
  products: Product[];
  priceSchedules: PriceSchedule[];
  coupons: Coupon[];
  deliverySlabs: DeliverySlab[];
  freeAbovePaise: number;
  razorpayEnabled: boolean;
  orders: Order[];
  exchanges: ExchangeRequest[];
  movements: InventoryMovement[];
  cartItems: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  confirmAddModal: { productId: string; variantId: string } | null;
  openConfirmAdd: (productId: string, variantId: string) => void;
  closeConfirmAdd: () => void;
  customerSession: {
    name: string;
    phone: string;
    email?: string | null;
    image?: string | null;
    defaultLocationId?: string | null;
    defaultAddress?: string | null;
  } | null;
  googleAuthEnabled: boolean;
  refreshAuthSessions: () => Promise<void>;
  logoutCustomer: () => Promise<void>;
  goBack: () => void;
  registerStepBackHandler: (handler: (() => boolean) | null) => void;
  completeCheckoutRedirect: (targetPath: string) => void;
  fulfillmentMode: FulfillmentMode;
  setFulfillmentMode: (mode: FulfillmentMode) => void;
  selectedLocation: DistrictLocation;
  setSelectedLocationId: (id: string) => void;
  appliedCouponCode: string | null;
  applyCoupon: (code: string | null) => void;
  quote: CartSummaryQuote;

  // Cart Actions
  addToCart: (
    productId: string,
    variantId: string,
    qty?: number,
    openBag?: boolean
  ) => void;
  updateCartQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;

  // Checkout & Exchanges
  placeOnlineOrder: (payload: {
    customerName: string;
    customerPhone: string;
    addressLine: string;
    paymentMethod: "COD";
  }) => Promise<Order>;
  finalizeConfirmedOrder: (createdOrder: Order) => void;
  submitExchangeRequest: (payload: {
    orderNumber: string;
    sku: string;
    productTitle: string;
    currentSize: string;
    requestedSize: string;
    reason: "SIZE_ISSUE" | "DEFECTIVE";
    handoverMode: "WAREHOUSE_DROP" | "RIDER_PICKUP";
    notes: string;
  }) => Promise<ExchangeRequest>;

  // Admin & Chikhli Warehouse Controls
  updateVariantPricing: (
    productId: string,
    variantId: string,
    updates: {
      baseSellingPricePaise: number;
      discountType: DiscountType;
      discountValue: number;
      isPremiumDiscount: boolean;
    }
  ) => void;
  adjustVariantStock: (
    productId: string,
    variantId: string,
    newStockOnHand: number,
    note?: string
  ) => void;
  addNewProduct: (payload: {
    title: string;
    subtitle: string;
    category: CategorySlug;
    fabric: string;
    gsmOrWeight: string;
    fitType: Product["fitType"];
    colorName: string;
    colorHex: string;
    sizeLabel: string;
    mrpPaise: number;
    baseSellingPricePaise: number;
    discountType: DiscountType;
    discountValue: number;
    isPremiumDiscount: boolean;
    stockOnHand: number;
    images?: string[];
  }) => void;
  toggleAudienceActive: (slug: AudienceSlug) => void;
  toggleScheduleActive: (scheduleId: string) => void;
  updateDeliverySlab: (slabId: string, baseFeePaise: number, maxFeePaise: number) => void;
  updateFreeThreshold: (freeAbovePaise: number) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, riderName?: string) => void;
  verifyChikhliPickupOtp: (orderId: string, otpInput: string) => Promise<boolean>;
  recordWalkInPosSale: (payload: {
    items: { productId: string; variantId: string; quantity: number }[];
    customerName: string;
    customerPhone: string;
    paymentMethod: "COUNTER_CASH" | "COUNTER_UPI";
    extraWalkInDiscountPaise: number;
  }) => Promise<Order | null>;
  updateExchangeStatus: (exchangeId: string, status: ExchangeRequest["status"]) => void;
  addHeroPoster: (poster: Omit<HeroPoster, "id">) => HeroPoster;
  updateHeroPoster: (posterId: string, updates: Partial<HeroPoster>) => void;
  deleteHeroPoster: (posterId: string) => void;
  moveHeroPoster: (posterId: string, direction: "up" | "down") => void;
  updatePosterSliderConfig: (updates: Partial<PosterSliderConfig>) => void;
  resetDemoState: () => void;
}

const MSquareContext = createContext<MSquareContextValue | null>(null);

let cachedRaw: string | null = null;
let cachedSnapshot: PersistedState = DEFAULT_PERSISTED_STATE;
const listeners = new Set<() => void>();

function readSnapshot(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_PERSISTED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    cachedSnapshot = raw
      ? {
          ...DEFAULT_PERSISTED_STATE,
          ...(JSON.parse(raw) as Partial<PersistedState>),
        }
      : DEFAULT_PERSISTED_STATE;
  } catch {
    cachedSnapshot = DEFAULT_PERSISTED_STATE;
  }
  return cachedSnapshot;
}

function writeSnapshot(updater: (prev: PersistedState) => PersistedState) {
  const prev = readSnapshot();
  const next = updater(prev);
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = next;
  } catch {
    cachedSnapshot = next;
  }
  listeners.forEach((cb) => cb());
}

function subscribeStore(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getServerSnapshot(): PersistedState {
  return DEFAULT_PERSISTED_STATE;
}

const noopSubscribe = () => () => {};

export function MSquareProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    readSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmAddModal, setConfirmAddModal] = useState<{
    productId: string;
    variantId: string;
  } | null>(null);
  const [customerSession, setCustomerSession] = useState<{
    name: string;
    phone: string;
    email?: string | null;
    image?: string | null;
    defaultLocationId?: string | null;
    defaultAddress?: string | null;
  } | null>(null);
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(false);
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);

  const router = useRouter();
  const pathname = usePathname() || "/";
  const navHistoryRef = useRef<string[]>(["/"]);
  const stepBackHandlerRef = useRef<(() => boolean) | null>(null);
  const posterPatchTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pendingPosterPatchesRef = useRef<Map<string, Partial<HeroPoster>>>(new Map());

  useEffect(() => {
    const stack = navHistoryRef.current;
    if (stack[stack.length - 1] !== pathname) {
      stack.push(pathname);
      if (stack.length > 20) stack.shift();
    }
  }, [pathname]);

  const applyBootstrapPayload = useCallback(
    (data: {
      audiences?: AudienceConfig[];
      products?: Product[];
      priceSchedules?: PriceSchedule[];
      coupons?: Coupon[];
      deliverySlabs?: DeliverySlab[];
      freeAbovePaise?: number;
      razorpayEnabled?: boolean;
      heroPosters?: HeroPoster[];
      posterSliderConfig?: PosterSliderConfig;
      ops?: {
        orders?: Order[];
        exchanges?: ExchangeRequest[];
        movements?: InventoryMovement[];
      } | null;
    }) => {
      writeSnapshot((prev) => ({
        ...prev,
        ...(data.audiences && { audiences: data.audiences }),
        ...(data.products && { products: data.products }),
        ...(data.priceSchedules && { priceSchedules: data.priceSchedules }),
        ...(data.coupons && { coupons: data.coupons }),
        ...(data.deliverySlabs && { deliverySlabs: data.deliverySlabs }),
        ...(typeof data.freeAbovePaise === "number" && {
          freeAbovePaise: data.freeAbovePaise,
        }),
        ...(data.heroPosters &&
          data.heroPosters.length > 0 && { heroPosters: data.heroPosters }),
        ...(data.posterSliderConfig && {
          posterSliderConfig: data.posterSliderConfig,
        }),
        ...(data.ops?.orders && { orders: data.ops.orders }),
        ...(data.ops?.exchanges && { exchanges: data.ops.exchanges }),
        ...(data.ops?.movements && { movements: data.ops.movements }),
      }));
      if (typeof data.razorpayEnabled === "boolean") {
        setRazorpayEnabled(data.razorpayEnabled);
      }
    },
    []
  );

  const syncFromServer = useCallback(async () => {
    try {
      const res = await fetch("/api/store/bootstrap", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        applyBootstrapPayload(data);
      }
    } catch {
      // ignore transient network errors
    }
  }, [applyBootstrapPayload]);

  const refreshAuthSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          customer?: {
            name: string;
            phone: string;
            email?: string | null;
            image?: string | null;
            defaultLocationId?: string | null;
            defaultAddress?: string | null;
          } | null;
          googleEnabled?: boolean;
        };
        setCustomerSession(data.customer ?? null);
        if (typeof data.googleEnabled === "boolean") {
          setGoogleAuthEnabled(data.googleEnabled);
        }
      }
      await syncFromServer();
    } catch {
      // ignore offline check
    }
  }, [syncFromServer]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            customer?: {
              name: string;
              phone: string;
              email?: string | null;
              image?: string | null;
              defaultLocationId?: string | null;
              defaultAddress?: string | null;
            } | null;
            googleEnabled?: boolean;
          } | null
        ) => {
          if (!active || !data) return;
          if (data.customer) {
            setCustomerSession(data.customer);
          }
          if (typeof data.googleEnabled === "boolean") {
            setGoogleAuthEnabled(data.googleEnabled);
          }
        }
      )
      .catch(() => {});

    fetch("/api/store/bootstrap", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok) {
          applyBootstrapPayload(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [applyBootstrapPayload]);

  const logoutCustomer = useCallback(async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setCustomerSession(null);
  }, []);

  const openConfirmAdd = useCallback((productId: string, variantId: string) => {
    setConfirmAddModal({ productId, variantId });
  }, []);

  const closeConfirmAdd = useCallback(() => {
    setConfirmAddModal(null);
  }, []);

  const registerStepBackHandler = useCallback(
    (handler: (() => boolean) | null) => {
      stepBackHandlerRef.current = handler;
    },
    []
  );

  const goBack = useCallback(() => {
    if (stepBackHandlerRef.current && stepBackHandlerRef.current()) {
      return;
    }
    const stack = navHistoryRef.current;
    if (stack.length > 1) {
      stack.pop();
      const target = stack[stack.length - 1] || "/";
      router.push(target);
    } else {
      router.push("/");
    }
  }, [router]);

  const completeCheckoutRedirect = useCallback(
    (targetPath: string) => {
      navHistoryRef.current = ["/", targetPath.split("?")[0]];
      router.replace(targetPath);
    },
    [router]
  );

  useEffect(() => {
    if (state.theme === "charcoal") {
      document.documentElement.setAttribute("data-theme", "charcoal");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [state.theme]);

  const persist = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      writeSnapshot(updater);
    },
    []
  );

  const toggleTheme = useCallback(() => {
    persist((prev) => ({
      ...prev,
      theme: prev.theme === "charcoal" ? "pearl" : "charcoal",
    }));
  }, [persist]);

  const selectedLocation = useMemo(
    () =>
      NAVSARI_VALSAD_LOCATIONS.find((l) => l.id === state.selectedLocationId) ??
      NAVSARI_VALSAD_LOCATIONS[0],
    [state.selectedLocationId]
  );

  const quote = useMemo(
    () =>
      calculateCartQuote({
        cartItems: state.cartItems,
        products: state.products,
        schedules: state.priceSchedules,
        couponCode: state.appliedCouponCode,
        coupons: state.coupons,
        fulfillmentMode: state.fulfillmentMode,
        distanceKm: selectedLocation.distanceKm,
        slabs: state.deliverySlabs,
        freeAbovePaise: state.freeAbovePaise,
      }),
    [
      state.cartItems,
      state.products,
      state.priceSchedules,
      state.appliedCouponCode,
      state.coupons,
      state.fulfillmentMode,
      selectedLocation.distanceKm,
      state.deliverySlabs,
      state.freeAbovePaise,
    ]
  );

  const cartCount = useMemo(
    () => state.cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [state.cartItems]
  );

  const setFulfillmentMode = useCallback(
    (mode: FulfillmentMode) =>
      persist((prev) => ({ ...prev, fulfillmentMode: mode })),
    [persist]
  );

  const setSelectedLocationId = useCallback(
    (id: string) => persist((prev) => ({ ...prev, selectedLocationId: id })),
    [persist]
  );

  const applyCoupon = useCallback(
    (code: string | null) =>
      persist((prev) => ({ ...prev, appliedCouponCode: code })),
    [persist]
  );

  const addToCart = useCallback(
    (productId: string, variantId: string, qty = 1, openBag = false) => {
      persist((prev) => {
        const existing = prev.cartItems.find((i) => i.variantId === variantId);
        const nextItems = existing
          ? prev.cartItems.map((i) =>
              i.variantId === variantId
                ? { ...i, quantity: i.quantity + qty }
                : i
            )
          : [...prev.cartItems, { productId, variantId, quantity: qty }];
        return { ...prev, cartItems: nextItems };
      });
      if (openBag) setCartOpen(true);
    },
    [persist]
  );

  const updateCartQty = useCallback(
    (variantId: string, qty: number) => {
      persist((prev) => ({
        ...prev,
        cartItems:
          qty <= 0
            ? prev.cartItems.filter((i) => i.variantId !== variantId)
            : prev.cartItems.map((i) =>
                i.variantId === variantId ? { ...i, quantity: qty } : i
              ),
      }));
    },
    [persist]
  );

  const removeFromCart = useCallback(
    (variantId: string) => {
      persist((prev) => ({
        ...prev,
        cartItems: prev.cartItems.filter((i) => i.variantId !== variantId),
      }));
    },
    [persist]
  );

  const clearCart = useCallback(() => {
    persist((prev) => ({ ...prev, cartItems: [], appliedCouponCode: null }));
  }, [persist]);

  const finalizeConfirmedOrder = useCallback(
    (createdOrder: Order) => {
      persist((prev) => {
        const qtyByVariant = new Map<string, number>();
        for (const item of prev.cartItems) {
          qtyByVariant.set(
            item.variantId,
            (qtyByVariant.get(item.variantId) ?? 0) + item.quantity
          );
        }

        const newMovements: InventoryMovement[] = createdOrder.items.map(
          (l, i) => ({
            id: `mov-${Date.now()}-${i}`,
            sku: l.sku,
            productTitle: l.productTitle,
            delta: -l.quantity,
            reason: "ONLINE_ORDER",
            note: `${createdOrder.orderNumber} (${
              createdOrder.fulfillmentMode === "WAREHOUSE_PICKUP"
                ? "Chikhli Pickup"
                : "Local Delivery"
            })`,
            createdAt: new Date().toISOString(),
          })
        );

        return {
          ...prev,
          products: prev.products.map((p) => ({
            ...p,
            variants: p.variants.map((v) => {
              const deduct = qtyByVariant.get(v.id);
              if (!deduct) return v;
              return { ...v, stockOnHand: Math.max(0, v.stockOnHand - deduct) };
            }),
          })),
          orders: [createdOrder, ...prev.orders],
          movements: [...newMovements, ...prev.movements],
          cartItems: [],
          appliedCouponCode: null,
        };
      });
    },
    [persist]
  );

  const placeOnlineOrder = useCallback(
    async (payload: {
      customerName: string;
      customerPhone: string;
      addressLine: string;
      paymentMethod: "COD";
    }): Promise<Order> => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          fulfillmentMode: state.fulfillmentMode,
          locationId: selectedLocation.id,
          couponCode: state.appliedCouponCode,
          cartItems: state.cartItems,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        order?: Order;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.order) {
        throw new Error(data.error || "Could not place order.");
      }

      finalizeConfirmedOrder(data.order);
      return data.order;
    },
    [
      finalizeConfirmedOrder,
      selectedLocation.id,
      state.appliedCouponCode,
      state.cartItems,
      state.fulfillmentMode,
    ]
  );

  const submitExchangeRequest = useCallback(
    async (payload: {
      orderNumber: string;
      sku: string;
      productTitle: string;
      currentSize: string;
      requestedSize: string;
      reason: "SIZE_ISSUE" | "DEFECTIVE";
      handoverMode: "WAREHOUSE_DROP" | "RIDER_PICKUP";
      notes: string;
    }): Promise<ExchangeRequest> => {
      const res = await fetch("/api/exchanges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        exchange?: ExchangeRequest;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.exchange) {
        throw new Error(data.error || "Could not submit exchange request.");
      }

      const createdExchange = data.exchange;
      persist((prev) => ({
        ...prev,
        exchanges: [createdExchange, ...prev.exchanges],
      }));
      return createdExchange;
    },
    [persist]
  );

  const updateVariantPricing = useCallback(
    (
      productId: string,
      variantId: string,
      updates: {
        baseSellingPricePaise: number;
        discountType: DiscountType;
        discountValue: number;
        isPremiumDiscount: boolean;
      }
    ) => {
      persist((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id !== productId
            ? p
            : {
                ...p,
                variants: p.variants.map((v) =>
                  v.id !== variantId ? v : { ...v, ...updates }
                ),
              }
        ),
      }));

      fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_VARIANT",
          variantId,
          ...updates,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const adjustVariantStock = useCallback(
    (productId: string, variantId: string, newStockOnHand: number, note?: string) => {
      persist((prev) => {
        const targetProduct = prev.products.find((p) => p.id === productId);
        const targetVariant = targetProduct?.variants.find((v) => v.id === variantId);
        if (!targetProduct || !targetVariant) return prev;
        const delta = newStockOnHand - targetVariant.stockOnHand;
        const movement: InventoryMovement = {
          id: `mov-${Date.now()}`,
          sku: targetVariant.sku,
          productTitle: targetProduct.title,
          delta,
          reason: delta >= 0 ? "RESTOCK" : "MANUAL_ADJUST",
          note: note ?? "Admin stock sync at Chikhli HQ",
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id !== productId
              ? p
              : {
                  ...p,
                  variants: p.variants.map((v) =>
                    v.id !== variantId
                      ? v
                      : { ...v, stockOnHand: Math.max(0, newStockOnHand) }
                  ),
                }
          ),
          movements: [movement, ...prev.movements],
        };
      });

      fetch(`/api/admin/variants/${encodeURIComponent(variantId)}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStockOnHand, note }),
      }).catch(() => {});
    },
    [persist]
  );

  const addNewProduct = useCallback(
    (payload: {
      title: string;
      subtitle: string;
      category: CategorySlug;
      fabric: string;
      gsmOrWeight: string;
      fitType: Product["fitType"];
      colorName: string;
      colorHex: string;
      sizeLabel: string;
      mrpPaise: number;
      baseSellingPricePaise: number;
      discountType: DiscountType;
      discountValue: number;
      isPremiumDiscount: boolean;
      stockOnHand: number;
      images?: string[];
    }) => {
      const imageMap: Record<CategorySlug, string> = {
        "baggy-pants": "/images/baggy-pants.jpg",
        hoodies: "/images/hoodie.jpg",
        "t-shirts": "/images/oversized-tee.jpg",
        shirts: "/images/shirt.jpg",
        "track-pants": "/images/track-pants.jpg",
        socks: "/images/socks.jpg",
      };
      const uploadedGallery =
        payload.images && payload.images.length > 0
          ? payload.images.slice(0, 4)
          : [imageMap[payload.category]];
      const idSuffix = Date.now().toString(36).slice(-6);
      const productId = `prod-${idSuffix}`;
      const variantId = `var-${idSuffix}`;
      const sku = `MSQ-NEW-${idSuffix.toUpperCase()}`;
      const slug = `${payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${idSuffix}`;

      const newProduct: Product = {
        id: productId,
        slug,
        title: payload.title,
        subtitle: payload.subtitle,
        category: payload.category,
        audiences: ["men"],
        fabric: payload.fabric,
        gsmOrWeight: payload.gsmOrWeight,
        fitType: payload.fitType,
        description: `${payload.subtitle}. Stocked directly at M Square Chikhli HQ for pickup or 24–48h Navsari & Valsad delivery.`,
        careInstructions: "Cold machine wash inside out.",
        image: uploadedGallery[0],
        gallery: uploadedGallery,
        badge: payload.isPremiumDiscount ? "PREMIUM OFFER" : "NEW ARRIVAL",
        featured: true,
        sizeChart: [
          {
            size: payload.sizeLabel,
            chestOrWaist: "Standard M Square Cut",
            lengthOrInseam: "Regular",
            fitNote: `${payload.fitType} silhouette`,
          },
        ],
        variants: [
          {
            id: variantId,
            sku,
            barcode: `8904009${Date.now().toString().slice(-5)}`,
            colorName: payload.colorName,
            colorHex: payload.colorHex,
            sizeLabel: payload.sizeLabel,
            mrpPaise: payload.mrpPaise,
            baseSellingPricePaise: payload.baseSellingPricePaise,
            discountType: payload.discountType,
            discountValue: payload.discountValue,
            isPremiumDiscount: payload.isPremiumDiscount,
            stockOnHand: payload.stockOnHand,
            stockReserved: 0,
          },
        ],
      };

      persist((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
        movements: [
          {
            id: `mov-${Date.now()}`,
            sku,
            productTitle: newProduct.title,
            delta: payload.stockOnHand,
            reason: "RESTOCK",
            note: "Initial stock added from Admin Dashboard",
            createdAt: new Date().toISOString(),
          },
          ...prev.movements,
        ],
      }));

      fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          slug,
          variantId,
          sku,
          ...payload,
          images: uploadedGallery,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const toggleAudienceActive = useCallback(
    (slug: AudienceSlug) => {
      persist((prev) => ({
        ...prev,
        audiences: prev.audiences.map((a) =>
          a.slug === slug ? { ...a, isActive: !a.isActive } : a
        ),
      }));

      fetch("/api/admin/audiences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      }).catch(() => {});
    },
    [persist]
  );

  const toggleScheduleActive = useCallback(
    (scheduleId: string) => {
      persist((prev) => ({
        ...prev,
        priceSchedules: prev.priceSchedules.map((s) =>
          s.id === scheduleId ? { ...s, isActive: !s.isActive } : s
        ),
      }));

      fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_SCHEDULE",
          scheduleId,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const updateDeliverySlab = useCallback(
    (slabId: string, baseFeePaise: number, maxFeePaise: number) => {
      persist((prev) => ({
        ...prev,
        deliverySlabs: prev.deliverySlabs.map((s) =>
          s.id === slabId ? { ...s, baseFeePaise, maxFeePaise } : s
        ),
      }));

      fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_DELIVERY_SLAB",
          slabId,
          baseFeePaise,
          maxFeePaise,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const updateFreeThreshold = useCallback(
    (freeAbovePaise: number) => {
      persist((prev) => ({ ...prev, freeAbovePaise }));

      fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_FREE_THRESHOLD",
          freeAbovePaise,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, riderName?: string) => {
      persist((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id !== orderId
            ? o
            : {
                ...o,
                status,
                riderName: riderName ?? o.riderName,
                paymentStatus:
                  status === "DELIVERED" || status === "PICKED_UP"
                    ? "PAID"
                    : o.paymentStatus,
              }
        ),
      }));

      fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_STATUS",
          status,
          riderName,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const verifyChikhliPickupOtp = useCallback(
    async (orderId: string, otpInput: string): Promise<boolean> => {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "VERIFY_PICKUP_OTP",
            otpInput,
          }),
        }
      );

      if (!res.ok) return false;
      const data = (await res.json()) as { ok?: boolean; order?: Order };
      if (!data.ok || !data.order) return false;

      const updatedOrder = data.order;
      persist((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
      }));
      return true;
    },
    [persist]
  );

  const recordWalkInPosSale = useCallback(
    async (payload: {
      items: { productId: string; variantId: string; quantity: number }[];
      customerName: string;
      customerPhone: string;
      paymentMethod: "COUNTER_CASH" | "COUNTER_UPI";
      extraWalkInDiscountPaise: number;
    }): Promise<Order | null> => {
      if (payload.items.length === 0) return null;

      const res = await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        order?: Order;
        movements?: InventoryMovement[];
        error?: string;
      };

      if (!res.ok || !data.ok || !data.order) {
        throw new Error(data.error || "Could not complete POS sale.");
      }

      const posOrder = data.order;
      const posMovements = data.movements ?? [];

      persist((prev) => {
        const qtyMap = new Map<string, number>();
        for (const item of payload.items) {
          qtyMap.set(item.variantId, (qtyMap.get(item.variantId) ?? 0) + item.quantity);
        }

        return {
          ...prev,
          products: prev.products.map((p) => ({
            ...p,
            variants: p.variants.map((v) => {
              const deduct = qtyMap.get(v.id);
              if (!deduct) return v;
              return { ...v, stockOnHand: Math.max(0, v.stockOnHand - deduct) };
            }),
          })),
          orders: [posOrder, ...prev.orders],
          movements: [...posMovements, ...prev.movements],
        };
      });

      return posOrder;
    },
    [persist]
  );

  const updateExchangeStatus = useCallback(
    (exchangeId: string, status: ExchangeRequest["status"]) => {
      persist((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((ex) =>
          ex.id === exchangeId ? { ...ex, status } : ex
        ),
      }));

      fetch(`/api/admin/exchanges/${encodeURIComponent(exchangeId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }).catch(() => {});
    },
    [persist]
  );

  const addHeroPoster = useCallback(
    (poster: Omit<HeroPoster, "id">): HeroPoster => {
      const created: HeroPoster = {
        ...poster,
        id: `poster-${Date.now().toString(36)}`,
      };
      persist((prev) => ({
        ...prev,
        heroPosters: [...(prev.heroPosters ?? INITIAL_HERO_POSTERS), created],
      }));
      fetch("/api/admin/posters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(created),
      }).catch(() => {});
      return created;
    },
    [persist]
  );

  const updateHeroPoster = useCallback(
    (posterId: string, updates: Partial<HeroPoster>) => {
      persist((prev) => ({
        ...prev,
        heroPosters: (prev.heroPosters ?? INITIAL_HERO_POSTERS).map((p) =>
          p.id === posterId ? { ...p, ...updates } : p
        ),
      }));

      const prevMerged = pendingPosterPatchesRef.current.get(posterId) ?? {};
      pendingPosterPatchesRef.current.set(posterId, { ...prevMerged, ...updates });

      const existingTimer = posterPatchTimersRef.current.get(posterId);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(() => {
        const merged = pendingPosterPatchesRef.current.get(posterId);
        pendingPosterPatchesRef.current.delete(posterId);
        posterPatchTimersRef.current.delete(posterId);
        if (!merged) return;

        fetch(`/api/admin/posters/${encodeURIComponent(posterId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
        }).catch(() => {});
      }, 350);

      posterPatchTimersRef.current.set(posterId, timer);
    },
    [persist]
  );

  const deleteHeroPoster = useCallback(
    (posterId: string) => {
      persist((prev) => {
        const list = prev.heroPosters ?? INITIAL_HERO_POSTERS;
        if (list.length <= 1) return prev;
        return {
          ...prev,
          heroPosters: list.filter((p) => p.id !== posterId),
        };
      });

      fetch(`/api/admin/posters/${encodeURIComponent(posterId)}`, {
        method: "DELETE",
      }).catch(() => {});
    },
    [persist]
  );

  const moveHeroPoster = useCallback(
    (posterId: string, direction: "up" | "down") => {
      persist((prev) => {
        const list = [...(prev.heroPosters ?? INITIAL_HERO_POSTERS)];
        const idx = list.findIndex((p) => p.id === posterId);
        if (idx === -1) return prev;
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= list.length) return prev;
        [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
        return { ...prev, heroPosters: list };
      });

      fetch("/api/admin/posters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REORDER",
          posterId,
          direction,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const updatePosterSliderConfig = useCallback(
    (updates: Partial<PosterSliderConfig>) => {
      persist((prev) => ({
        ...prev,
        posterSliderConfig: {
          ...(prev.posterSliderConfig ?? INITIAL_POSTER_SLIDER_CONFIG),
          ...updates,
        },
      }));

      fetch("/api/admin/posters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SLIDER_CONFIG",
          ...updates,
        }),
      }).catch(() => {});
    },
    [persist]
  );

  const resetDemoState = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    cachedRaw = null;
    cachedSnapshot = DEFAULT_PERSISTED_STATE;
    listeners.forEach((cb) => cb());
  }, []);

  return (
    <MSquareContext.Provider
      value={{
        hydrated,
        theme: state.theme ?? "pearl",
        toggleTheme,
        heroPosters: state.heroPosters ?? INITIAL_HERO_POSTERS,
        posterSliderConfig:
          state.posterSliderConfig ?? INITIAL_POSTER_SLIDER_CONFIG,
        audiences: state.audiences,
        products: state.products,
        priceSchedules: state.priceSchedules,
        coupons: state.coupons,
        deliverySlabs: state.deliverySlabs,
        freeAbovePaise: state.freeAbovePaise,
        razorpayEnabled,
        orders: state.orders,
        exchanges: state.exchanges,
        movements: state.movements,
        cartItems: state.cartItems,
        cartCount,
        cartOpen,
        setCartOpen,
        confirmAddModal,
        openConfirmAdd,
        closeConfirmAdd,
        customerSession,
        googleAuthEnabled,
        refreshAuthSessions,
        logoutCustomer,
        goBack,
        registerStepBackHandler,
        completeCheckoutRedirect,
        fulfillmentMode: state.fulfillmentMode,
        setFulfillmentMode,
        selectedLocation,
        setSelectedLocationId,
        appliedCouponCode: state.appliedCouponCode,
        applyCoupon,
        quote,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        placeOnlineOrder,
        finalizeConfirmedOrder,
        submitExchangeRequest,
        updateVariantPricing,
        adjustVariantStock,
        addNewProduct,
        toggleAudienceActive,
        toggleScheduleActive,
        updateDeliverySlab,
        updateFreeThreshold,
        updateOrderStatus,
        verifyChikhliPickupOtp,
        recordWalkInPosSale,
        updateExchangeStatus,
        addHeroPoster,
        updateHeroPoster,
        deleteHeroPoster,
        moveHeroPoster,
        updatePosterSliderConfig,
        resetDemoState,
      }}
    >
      {children}
    </MSquareContext.Provider>
  );
}

export function useMSquare() {
  const ctx = useContext(MSquareContext);
  if (!ctx) throw new Error("useMSquare must be used inside MSquareProvider");
  return ctx;
}
