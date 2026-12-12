"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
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
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/catalog-constants";
import {
  calculateCartQuote,
  CartSummaryQuote,
  FREE_DELIVERY_THRESHOLD_PAISE,
} from "@/lib/pricing-engine";
import type {
  AdminScopedOps,
  PublicStoreSnapshot,
} from "@/lib/store-repository";

interface CustomerSessionView {
  name: string;
  phone: string;
  email?: string | null;
  image?: string | null;
  defaultLocationId?: string | null;
  defaultAddress?: string | null;
}

interface StoreState {
  audiences: AudienceConfig[];
  products: Product[];
  priceSchedules: PriceSchedule[];
  coupons: Coupon[];
  deliverySlabs: DeliverySlab[];
  freeAbovePaise: number;
  orders: Order[];
  exchanges: ExchangeRequest[];
  movements: InventoryMovement[];
  heroPosters: HeroPoster[];
  posterSliderConfig: PosterSliderConfig;
}

const DEFAULT_SLIDER_CONFIG: PosterSliderConfig = {
  autoPlay: true,
  intervalSeconds: 6,
  transitionStyle: "smooth-fade",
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
  customerSession: CustomerSessionView | null;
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
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  quote: CartSummaryQuote;

  // Cart Actions (session-only in memory, zero localStorage)
  addToCart: (
    productId: string,
    variantId: string,
    qty?: number,
    openBag?: boolean
  ) => void;
  updateCartQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;

  // Checkout & Exchanges (persisted to central PostgreSQL)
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

  // Admin & Chikhli Warehouse Controls (persisted to central PostgreSQL)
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
  updateDeliverySlab: (
    slabId: string,
    baseFeePaise: number,
    maxFeePaise: number
  ) => void;
  updateFreeThreshold: (freeAbovePaise: number) => void;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    riderName?: string
  ) => void;
  verifyChikhliPickupOtp: (orderId: string, otpInput: string) => Promise<boolean>;
  recordWalkInPosSale: (payload: {
    items: { productId: string; variantId: string; quantity: number }[];
    customerName: string;
    customerPhone: string;
    paymentMethod: "COUNTER_CASH" | "COUNTER_UPI";
    extraWalkInDiscountPaise: number;
  }) => Promise<Order | null>;
  updateExchangeStatus: (
    exchangeId: string,
    status: ExchangeRequest["status"]
  ) => void;
  addHeroPoster: (poster: Omit<HeroPoster, "id">) => HeroPoster;
  updateHeroPoster: (posterId: string, updates: Partial<HeroPoster>) => void;
  deleteHeroPoster: (posterId: string) => void;
  moveHeroPoster: (posterId: string, direction: "up" | "down") => void;
  updatePosterSliderConfig: (updates: Partial<PosterSliderConfig>) => void;
}

const MSquareContext = createContext<MSquareContextValue | null>(null);

export function MSquareProvider({
  children,
  initialSnapshot,
  initialOps,
  initialCustomer,
  initialGoogleAuthEnabled = false,
}: {
  children: React.ReactNode;
  initialSnapshot?: PublicStoreSnapshot | null;
  initialOps?: AdminScopedOps | null;
  initialCustomer?: CustomerSessionView | null;
  initialGoogleAuthEnabled?: boolean;
}) {
  const [store, setStore] = useState<StoreState>(() => ({
    audiences: initialSnapshot?.audiences ?? [],
    products: initialSnapshot?.products ?? [],
    priceSchedules: initialSnapshot?.priceSchedules ?? [],
    coupons: initialSnapshot?.coupons ?? [],
    deliverySlabs: initialSnapshot?.deliverySlabs ?? [],
    freeAbovePaise:
      initialSnapshot?.freeAbovePaise ?? FREE_DELIVERY_THRESHOLD_PAISE,
    orders: initialOps?.orders ?? [],
    exchanges: initialOps?.exchanges ?? [],
    movements: initialOps?.movements ?? [],
    heroPosters: initialSnapshot?.heroPosters ?? [],
    posterSliderConfig:
      initialSnapshot?.posterSliderConfig ?? DEFAULT_SLIDER_CONFIG,
  }));

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [fulfillmentMode, setFulfillmentMode] =
    useState<FulfillmentMode>("LOCAL_DELIVERY");
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    initialCustomer?.defaultLocationId || NAVSARI_VALSAD_LOCATIONS[0].id
  );
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState<"charcoal" | "pearl">("pearl");
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmAddModal, setConfirmAddModal] = useState<{
    productId: string;
    variantId: string;
  } | null>(null);
  const [customerSession, setCustomerSession] =
    useState<CustomerSessionView | null>(initialCustomer ?? null);
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(
    initialGoogleAuthEnabled
  );
  const [razorpayEnabled, setRazorpayEnabled] = useState(
    initialSnapshot?.razorpayEnabled ?? false
  );

  const router = useRouter();
  const pathname = usePathname() || "/";
  const navHistoryRef = useRef<string[]>(["/"]);
  const stepBackHandlerRef = useRef<(() => boolean) | null>(null);
  const posterPatchTimersRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());
  const pendingPosterPatchesRef = useRef<Map<string, Partial<HeroPoster>>>(
    new Map()
  );

  useEffect(() => {
    // Purge any legacy localStorage dummy cache from previous versions
    try {
      window.localStorage.removeItem("msquare_platform_state_v2");
    } catch {
      // ignore storage access issues
    }
  }, []);

  useEffect(() => {
    const stack = navHistoryRef.current;
    if (stack[stack.length - 1] !== pathname) {
      stack.push(pathname);
      if (stack.length > 20) stack.shift();
    }
  }, [pathname]);

  useEffect(() => {
    if (theme === "charcoal") {
      document.documentElement.setAttribute("data-theme", "charcoal");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [theme]);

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
      ops?: AdminScopedOps | null;
    }) => {
      setStore((prev) => ({
        ...prev,
        ...(data.audiences && { audiences: data.audiences }),
        ...(data.products && { products: data.products }),
        ...(data.priceSchedules && { priceSchedules: data.priceSchedules }),
        ...(data.coupons && { coupons: data.coupons }),
        ...(data.deliverySlabs && { deliverySlabs: data.deliverySlabs }),
        ...(typeof data.freeAbovePaise === "number" && {
          freeAbovePaise: data.freeAbovePaise,
        }),
        ...(data.heroPosters && { heroPosters: data.heroPosters }),
        ...(data.posterSliderConfig && {
          posterSliderConfig: data.posterSliderConfig,
        }),
        ...(data.ops !== undefined && {
          orders: data.ops?.orders ?? [],
          exchanges: data.ops?.exchanges ?? [],
          movements: data.ops?.movements ?? [],
        }),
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
          customer?: CustomerSessionView | null;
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

  // Keep client state fresh if initialSnapshot was missing or navigating into /admin
  useEffect(() => {
    if (initialSnapshot && !pathname.startsWith("/admin")) return;
    let active = true;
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
  }, [applyBootstrapPayload, initialSnapshot, pathname]);

  const logoutCustomer = useCallback(async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setCustomerSession(null);
    await syncFromServer();
  }, [syncFromServer]);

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

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "charcoal" ? "pearl" : "charcoal"));
  }, []);

  const selectedLocation = useMemo(
    () =>
      NAVSARI_VALSAD_LOCATIONS.find((l) => l.id === selectedLocationId) ??
      NAVSARI_VALSAD_LOCATIONS[0],
    [selectedLocationId]
  );

  const quote = useMemo(
    () =>
      calculateCartQuote({
        cartItems,
        products: store.products,
        schedules: store.priceSchedules,
        couponCode: appliedCouponCode,
        coupons: store.coupons,
        fulfillmentMode,
        distanceKm: selectedLocation.distanceKm,
        slabs: store.deliverySlabs,
        freeAbovePaise: store.freeAbovePaise,
      }),
    [
      cartItems,
      store.products,
      store.priceSchedules,
      appliedCouponCode,
      store.coupons,
      fulfillmentMode,
      selectedLocation.distanceKm,
      store.deliverySlabs,
      store.freeAbovePaise,
    ]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );

  const applyCoupon = useCallback((code: string | null) => {
    setAppliedCouponCode(code);
  }, []);

  const addToCart = useCallback(
    (productId: string, variantId: string, qty = 1, openBag = false) => {
      setCartItems((prev) => {
        const existing = prev.find((i) => i.variantId === variantId);
        if (existing) {
          return prev.map((i) =>
            i.variantId === variantId ? { ...i, quantity: i.quantity + qty } : i
          );
        }
        return [...prev, { productId, variantId, quantity: qty }];
      });
      if (openBag) setCartOpen(true);
    },
    []
  );

  const updateCartQty = useCallback((variantId: string, qty: number) => {
    setCartItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => (i.variantId === variantId ? { ...i, quantity: qty } : i))
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCartItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setAppliedCouponCode(null);
  }, []);

  const finalizeConfirmedOrder = useCallback(
    (createdOrder: Order) => {
      setStore((prev) => {
        const qtyByVariant = new Map<string, number>();
        for (const item of createdOrder.items) {
          if (item.variantId) {
            qtyByVariant.set(
              item.variantId,
              (qtyByVariant.get(item.variantId) ?? 0) + item.quantity
            );
          }
        }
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
        };
      });
      setCartItems([]);
      setAppliedCouponCode(null);
      syncFromServer();
    },
    [syncFromServer]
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
          fulfillmentMode,
          locationId: selectedLocation.id,
          couponCode: appliedCouponCode,
          cartItems,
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
      appliedCouponCode,
      cartItems,
      finalizeConfirmedOrder,
      fulfillmentMode,
      selectedLocation.id,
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
      setStore((prev) => ({
        ...prev,
        exchanges: [createdExchange, ...prev.exchanges],
      }));
      return createdExchange;
    },
    []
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
      setStore((prev) => ({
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const adjustVariantStock = useCallback(
    (
      productId: string,
      variantId: string,
      newStockOnHand: number,
      note?: string
    ) => {
      setStore((prev) => ({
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
      }));

      fetch(`/api/admin/variants/${encodeURIComponent(variantId)}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStockOnHand, note }),
      })
        .then((res) => {
          if (res.ok) return syncFromServer();
          return syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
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
      fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          images:
            payload.images && payload.images.length > 0
              ? payload.images.slice(0, 4)
              : undefined,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            await syncFromServer();
            return;
          }
          const data = (await res.json()) as {
            ok?: boolean;
            product?: Product;
            movement?: InventoryMovement;
          };
          if (data.ok && data.product) {
            const createdProduct = data.product;
            const createdMovement = data.movement;
            setStore((prev) => ({
              ...prev,
              products: [createdProduct, ...prev.products],
              movements: createdMovement
                ? [createdMovement, ...prev.movements]
                : prev.movements,
            }));
          } else {
            await syncFromServer();
          }
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const toggleAudienceActive = useCallback(
    (slug: AudienceSlug) => {
      setStore((prev) => ({
        ...prev,
        audiences: prev.audiences.map((a) =>
          a.slug === slug ? { ...a, isActive: !a.isActive } : a
        ),
      }));

      fetch("/api/admin/audiences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const toggleScheduleActive = useCallback(
    (scheduleId: string) => {
      setStore((prev) => ({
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const updateDeliverySlab = useCallback(
    (slabId: string, baseFeePaise: number, maxFeePaise: number) => {
      setStore((prev) => ({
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const updateFreeThreshold = useCallback(
    (freeAbovePaise: number) => {
      setStore((prev) => ({ ...prev, freeAbovePaise }));

      fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_FREE_THRESHOLD",
          freeAbovePaise,
        }),
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, riderName?: string) => {
      setStore((prev) => ({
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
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
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
      }));
      return true;
    },
    []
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

      setStore((prev) => {
        const qtyMap = new Map<string, number>();
        for (const item of payload.items) {
          qtyMap.set(
            item.variantId,
            (qtyMap.get(item.variantId) ?? 0) + item.quantity
          );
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
    []
  );

  const updateExchangeStatus = useCallback(
    (exchangeId: string, status: ExchangeRequest["status"]) => {
      setStore((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((ex) =>
          ex.id === exchangeId ? { ...ex, status } : ex
        ),
      }));

      fetch(`/api/admin/exchanges/${encodeURIComponent(exchangeId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const addHeroPoster = useCallback(
    (poster: Omit<HeroPoster, "id">): HeroPoster => {
      const created: HeroPoster = {
        ...poster,
        id: `poster-${Date.now().toString(36)}`,
      };
      setStore((prev) => ({
        ...prev,
        heroPosters: [...prev.heroPosters, created],
      }));
      fetch("/api/admin/posters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(created),
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
      return created;
    },
    [syncFromServer]
  );

  const updateHeroPoster = useCallback(
    (posterId: string, updates: Partial<HeroPoster>) => {
      setStore((prev) => ({
        ...prev,
        heroPosters: prev.heroPosters.map((p) =>
          p.id === posterId ? { ...p, ...updates } : p
        ),
      }));

      const prevMerged = pendingPosterPatchesRef.current.get(posterId) ?? {};
      pendingPosterPatchesRef.current.set(posterId, {
        ...prevMerged,
        ...updates,
      });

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
        })
          .then((res) => {
            if (!res.ok) syncFromServer();
          })
          .catch(() => syncFromServer());
      }, 350);

      posterPatchTimersRef.current.set(posterId, timer);
    },
    [syncFromServer]
  );

  const deleteHeroPoster = useCallback(
    (posterId: string) => {
      setStore((prev) => {
        if (prev.heroPosters.length <= 1) return prev;
        return {
          ...prev,
          heroPosters: prev.heroPosters.filter((p) => p.id !== posterId),
        };
      });

      fetch(`/api/admin/posters/${encodeURIComponent(posterId)}`, {
        method: "DELETE",
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const moveHeroPoster = useCallback(
    (posterId: string, direction: "up" | "down") => {
      setStore((prev) => {
        const list = [...prev.heroPosters];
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  const updatePosterSliderConfig = useCallback(
    (updates: Partial<PosterSliderConfig>) => {
      setStore((prev) => ({
        ...prev,
        posterSliderConfig: {
          ...prev.posterSliderConfig,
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
      })
        .then((res) => {
          if (!res.ok) syncFromServer();
        })
        .catch(() => syncFromServer());
    },
    [syncFromServer]
  );

  return (
    <MSquareContext.Provider
      value={{
        hydrated: true,
        theme,
        toggleTheme,
        heroPosters: store.heroPosters,
        posterSliderConfig: store.posterSliderConfig,
        audiences: store.audiences,
        products: store.products,
        priceSchedules: store.priceSchedules,
        coupons: store.coupons,
        deliverySlabs: store.deliverySlabs,
        freeAbovePaise: store.freeAbovePaise,
        razorpayEnabled,
        orders: store.orders,
        exchanges: store.exchanges,
        movements: store.movements,
        cartItems,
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
        fulfillmentMode,
        setFulfillmentMode,
        selectedLocation,
        setSelectedLocationId,
        appliedCouponCode,
        applyCoupon,
        searchQuery,
        setSearchQuery,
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
