/**
 * Mock API route handler for Vercel demo deployments without a Laravel backend.
 *
 * The frontend's `api.ts` builds request URLs from `NEXT_PUBLIC_API_URL` /
 * `API_URL`. When those are set to `/api/v1` (relative), every fetch hits this
 * route handler on the same origin, so the storefront works fully offline from
 * a backend perspective.
 *
 * This handler:
 *  * Returns responses in the app's API envelope `{ success, data, meta, links }`.
 *  * Serves static mock catalog data (products, categories, brands, settings).
 *  * Keeps cart, wishlist, addresses and orders in memory keyed by the cart
 *    session id / auth token, so add-to-cart, checkout, wishlist etc. all work
 *    during a demo. In-memory state resets on a serverless cold start, which is
 *    acceptable for a short teacher demo.
 *
 * Route: `app/api/v1/[[...path]]/route.ts`  →  `/api/v1/<anything>`
 */

import { NextRequest, NextResponse } from "next/server";
import {
  ALL_PRODUCTS,
  BRANDS,
  CATEGORIES,
  cartItemFromVariant,
  DEMO_ADDRESS,
  DEMO_USER,
  demoOrder,
  demoReview,
  emptyAddress,
  emptyCart,
  emptySummary,
  productById,
  productBySlug,
  SETTINGS,
} from "@/lib/mock-data";
import type {
  Address,
  Cart,
  CartItem,
  CheckoutResult,
  Order,
  OrderItem,
  Product,
  Review,
  User,
  Variant,
} from "@/types/store";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** In-memory demo state (resets on cold start). */
const carts = new Map<string, Cart>();
const wishlists = new Map<number, Set<number>>(); // userId -> productIds
const addresses = new Map<number, Address[]>(); // userId -> addresses
const orders: Order[] = [];

const nextCartItemId = 1000;
const nextOrderId = 1000;

function getPath(req: NextRequest): string[] {
  const url = new URL(req.url);
  // Strip the leading /api/v1 prefix.
  const pathname = url.pathname.replace(/^\/api\/v1\/?/, "");
  return pathname === "" ? [] : pathname.split("/").filter(Boolean);
}

function searchParams(req: NextRequest): URLSearchParams {
  return new URL(req.url).searchParams;
}

/** Read JSON body safely. */
async function readBody(req: NextRequest): Promise<unknown> {
  try {
    return (await req.json()) ?? null;
  } catch {
    return null;
  }
}

/** Get the authenticated demo user from the Bearer token, or null. */
function currentUser(req: NextRequest): User | null {
  const token = req.headers.get("authorization") ?? "";
  const match = token.match(/^Bearer\s+(.+)$/);
  if (!match) return null;
  const value = match[1];
  if (value === "demo-token" || value.startsWith("demo-token-")) {
    return DEMO_USER;
  }
  return null;
}

/** Cart session id from the X-Cart-Session header. */
function cartSessionId(req: NextRequest): string {
  return req.headers.get("x-cart-session") ?? `guest-${crypto.randomUUID()}`;
}

function getOrCreateCart(sessionId: string): Cart {
  let cart = carts.get(sessionId);
  if (!cart) {
    cart = emptyCart(sessionId);
    carts.set(sessionId, cart);
  }
  return cart;
}

function setCart(sessionId: string, cart: Cart): void {
  carts.set(sessionId, cart);
}

/** Build a standard API success envelope. */
function ok<T>(
  data: T,
  init?: { total?: number; lastPage?: number },
): NextResponse {
  const meta: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
  };

  if (init?.total !== undefined || init?.lastPage !== undefined) {
    meta.pagination = {
      current_page: 1,
      per_page: init.total !== undefined ? Math.min(init.total, 12) : 12,
      total: init.total ?? 0,
      last_page: init.lastPage ?? 1,
      from: 1,
      to: init.total !== undefined ? Math.min(init.total, 12) : 0,
    };
  }

  return NextResponse.json({ success: true, data, meta });
}

function fail(message: string, status = 400, code = "error"): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, details: null },
      meta: { timestamp: new Date().toISOString() },
    },
    { status },
  );
}

/** Filter and paginate products for the listing page. */
function listProducts(req: NextRequest): {
  data: Product[];
  total: number;
  lastPage: number;
} {
  const params = searchParams(req);
  const q = (params.get("q") ?? "").toLowerCase();
  const category = params.get("category") ?? "";
  const brand = params.get("brand") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const perPage = Math.max(1, Number(params.get("per_page")) || 12);
  const inStock =
    params.get("in_stock") === "1" || params.get("in_stock") === "true";

  let items = ALL_PRODUCTS.filter((p) => p.status === "published");

  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.short_description ?? "").toLowerCase().includes(q),
    );
  }
  if (category) {
    items = items.filter((p) => p.category?.slug === category);
  }
  if (brand) {
    items = items.filter((p) => p.brand?.slug === brand);
  }
  if (inStock) {
    items = items.filter((p) => p.stock > 0);
  }

  items = [...items].sort((a, b) => {
    switch (sort) {
      case "price_asc":
        return a.price - b.price;
      case "price_desc":
        return b.price - a.price;
      case "rating":
        return (b.rating ?? 0) - (a.rating ?? 0);
      case "popular":
      case "newest":
      default:
        return b.id - a.id;
    }
  });

  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage;
  const pageItems = items.slice(start, start + perPage);

  return { data: pageItems, total, lastPage };
}

async function handleGET(req: NextRequest): Promise<NextResponse> {
  const path = getPath(req);

  // /health
  if (path.length === 0 || path.join("/") === "health") {
    return ok({
      status: "ok",
      checks: { database: "ok", redis: "ok" },
    });
  }

  const [first, second, third] = path;

  // /settings
  if (first === "settings") return ok(SETTINGS);

  // /categories
  if (first === "categories" && path.length === 1) return ok(CATEGORIES);

  // /brands
  if (first === "brands" && path.length === 1) return ok(BRANDS);

  // /products
  if (first === "products" && path.length === 1) {
    const { data, total, lastPage } = listProducts(req);
    return ok(data, { total, lastPage });
  }

  // /products/:slug
  if (first === "products" && path.length === 2) {
    const product = productBySlug(second);
    if (!product) return fail("Product not found", 404, "not_found");
    const related = ALL_PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);
    return ok({
      product,
      reviews: product.id ? [demoReview(product.id)] : [],
      related,
    });
  }

  // /cart
  if (first === "cart" && path.length === 1) {
    const sessionId = cartSessionId(req);
    const cart = getOrCreateCart(sessionId);
    return ok({ cart, summary: computeSummary(cart) });
  }

  // /wishlist
  if (first === "wishlist" && path.length === 1) {
    const user = currentUser(req);
    if (!user) return ok([]);
    const ids = wishlists.get(user.id) ?? new Set();
    const entries = [...ids].map((id) => ({
      id,
      product: productById(id) ?? null,
    }));
    return ok(entries);
  }

  // /checkout/options
  if (first === "checkout" && second === "options" && path.length === 2) {
    return ok({
      payment_methods: SETTINGS.payment_methods,
      delivery_zones: SETTINGS.delivery_zones,
      currencies: SETTINGS.currency.supported,
    });
  }

  // /addresses
  if (first === "addresses" && path.length === 1) {
    const user = currentUser(req);
    if (!user) return ok([]);
    return ok(addresses.get(user.id) ?? [DEMO_ADDRESS]);
  }

  // /orders
  if (first === "orders" && path.length === 1) {
    const user = currentUser(req);
    if (!user) return ok([]);
    const userOrders = orders.filter((o) => o.customer_email === user.email);
    return ok(userOrders);
  }

  // /reviews/mine
  if (first === "reviews" && second === "mine" && path.length === 2) {
    const user = currentUser(req);
    if (!user) return ok([]);
    return ok([]);
  }

  // Any /admin/* route -> empty success so admin pages render without crashing.
  if (first === "admin") return ok([]);

  return fail("Not found", 404, "not_found");
}

function computeSummary(cart: Cart) {
  const subtotal = cart.subtotal;
  const shipping =
    subtotal >= SETTINGS.free_shipping_threshold
      ? 0
      : SETTINGS.default_shipping_fee;
  const tax = Math.round(subtotal * SETTINGS.tax_rate * 100) / 100;
  const total = subtotal + shipping + tax;
  return { subtotal, discount: 0, shipping, tax, total };
}

async function handlePOST(req: NextRequest): Promise<NextResponse> {
  const path = getPath(req);
  const [first, second, third] = path;
  const body = (await readBody(req)) as Record<string, unknown> | null;

  // --- Auth ---
  if (first === "auth" && path.length === 2) {
    if (second === "login") {
      const email = String(body?.email ?? "demo@angkorstore.test");
      const user = { ...DEMO_USER, email };
      const token = "demo-token-1";
      return ok({ token, token_type: "Bearer", user });
    }
    if (second === "register") {
      const email = String(body?.email ?? "demo@angkorstore.test");
      const name = String(body?.name ?? "Demo Customer");
      const user = { ...DEMO_USER, id: Date.now(), name, email };
      const token = `demo-token-${Date.now()}`;
      return ok({ token, token_type: "Bearer", user });
    }
    if (second === "logout") return ok({ message: "Logged out" });
    if (second === "forgot-password") return ok({ message: "Reset link sent" });
    if (second === "reset-password") return ok({ message: "Password reset" });
  }

  // --- Cart ---
  if (first === "cart") {
    const sessionId = cartSessionId(req);

    if (second === "merge" && path.length === 2) {
      return ok({
        cart: getOrCreateCart(sessionId),
        summary: computeSummary(getOrCreateCart(sessionId)),
      });
    }
    if (second === "items" && path.length === 2) {
      // Add item: { variant_id, quantity }
      const variantId = Number(body?.variant_id);
      const quantity = Math.max(1, Number(body?.quantity) || 1);
      const variant = ALL_PRODUCTS.flatMap((p) => p.variants ?? []).find(
        (v) => v.id === variantId,
      );
      const product = ALL_PRODUCTS.find((p) =>
        (p.variants ?? []).some((v) => v.id === variantId),
      );
      if (!variant) return fail("Variant not found", 404, "not_found");

      const cart = getOrCreateCart(sessionId);
      const existing = cart.items.find((it) => it.variant_id === variantId);
      if (existing) {
        existing.quantity += quantity;
        existing.line_total =
          Math.round(existing.unit_price * existing.quantity * 100) / 100;
      } else {
        cart.items.push(
          cartItemFromVariant(variant, product ?? null, quantity),
        );
      }
      cart.item_count = cart.items.reduce((s, it) => s + it.quantity, 0);
      cart.subtotal =
        Math.round(cart.items.reduce((s, it) => s + it.line_total, 0) * 100) /
        100;
      setCart(sessionId, cart);
      return ok({ cart, summary: computeSummary(cart) });
    }
    if (second === "coupon" && path.length === 2) {
      const cart = getOrCreateCart(sessionId);
      return ok({ cart, summary: computeSummary(cart) });
    }
  }

  // --- Wishlist toggle ---
  if (first === "wishlist" && second === "toggle" && path.length === 2) {
    const user = currentUser(req);
    if (!user) return fail("Authentication required", 401, "unauthenticated");
    const productId = Number(body?.product_id);
    const ids = wishlists.get(user.id) ?? new Set();
    if (ids.has(productId)) ids.delete(productId);
    else ids.add(productId);
    wishlists.set(user.id, ids);
    return ok({ in_wishlist: ids.has(productId) });
  }

  // --- Contact ---
  if (first === "contact" && path.length === 1) {
    return ok({ message: "Message received" });
  }

  // --- Place order ---
  if (first === "checkout" && second === "place" && path.length === 2) {
    const sessionId = cartSessionId(req);
    const cart = getOrCreateCart(sessionId);
    if (cart.items.length === 0)
      return fail("Your cart is empty", 400, "empty_cart");

    const number = `AS-${Date.now()}`;
    const order: Order = demoOrder(number);
    order.items = cart.items.map((it): OrderItem => ({
      id: it.id,
      product_name: it.product?.name ?? "Product",
      variant_name: it.variant?.name ?? null,
      sku: it.variant?.sku ?? null,
      quantity: it.quantity,
      unit_price: it.unit_price,
      line_total: it.line_total,
      discount_total: 0,
      variant_id: it.variant_id,
    }));
    order.subtotal = cart.subtotal;
    order.shipping_total = computeSummary(cart).shipping;
    order.tax_total = computeSummary(cart).tax;
    order.grand_total = computeSummary(cart).total;
    order.customer_email = String(body?.customer_email ?? DEMO_USER.email);
    order.customer_phone = String(body?.customer_phone ?? DEMO_USER.phone);
    order.notes = body?.notes ? String(body?.notes) : null;
    orders.push(order);

    // Clear cart after order.
    setCart(sessionId, emptyCart(sessionId));

    const result: CheckoutResult = {
      order,
      payment: {
        id: order.id,
        provider: String(body?.payment_provider ?? "cod"),
        method: String(body?.payment_provider ?? "cod"),
        status: "pending",
        amount: order.grand_total,
        currency: "USD",
      },
      instructions: {
        provider: String(body?.payment_provider ?? "cod"),
        status: "pending",
        instructions:
          "Please pay the amount on delivery. Your order has been placed and is being processed.",
        sandbox: true,
      },
    };
    return ok(result);
  }

  // --- Create review ---
  if (first === "reviews" && path.length === 1) {
    return ok({ message: "Review submitted" });
  }

  // --- Admin mutating routes ---
  if (first === "admin") return ok({ message: "Saved" });

  return fail("Not found", 404, "not_found");
}

async function handlePATCH(req: NextRequest): Promise<NextResponse> {
  const path = getPath(req);
  const [first, second, third] = path;

  // /cart/items/:id  -> update quantity
  if (first === "cart" && second === "items" && path.length === 3) {
    const sessionId = cartSessionId(req);
    const itemId = Number(third);
    const body = (await readBody(req)) as Record<string, unknown> | null;
    const quantity = Math.max(0, Number(body?.quantity) || 1);
    const cart = getOrCreateCart(sessionId);
    const item = cart.items.find((it) => it.id === itemId);
    if (!item) return fail("Cart item not found", 404, "not_found");
    if (quantity === 0) {
      cart.items = cart.items.filter((it) => it.id !== itemId);
    } else {
      item.quantity = quantity;
      item.line_total = Math.round(item.unit_price * quantity * 100) / 100;
    }
    cart.item_count = cart.items.reduce((s, it) => s + it.quantity, 0);
    cart.subtotal =
      Math.round(cart.items.reduce((s, it) => s + it.line_total, 0) * 100) /
      100;
    setCart(sessionId, cart);
    return ok({ cart, summary: computeSummary(cart) });
  }

  if (first === "admin") return ok({ message: "Updated" });
  return fail("Not found", 404, "not_found");
}

async function handleDELETE(req: NextRequest): Promise<NextResponse> {
  const path = getPath(req);
  const [first, second, third] = path;

  // /cart (clear)
  if (first === "cart" && path.length === 1) {
    const sessionId = cartSessionId(req);
    setCart(sessionId, emptyCart(sessionId));
    return ok({ cart: emptyCart(sessionId), summary: emptySummary() });
  }

  // /cart/items/:id
  if (first === "cart" && second === "items" && path.length === 3) {
    const sessionId = cartSessionId(req);
    const itemId = Number(third);
    const cart = getOrCreateCart(sessionId);
    cart.items = cart.items.filter((it) => it.id !== itemId);
    cart.item_count = cart.items.reduce((s, it) => s + it.quantity, 0);
    cart.subtotal =
      Math.round(cart.items.reduce((s, it) => s + it.line_total, 0) * 100) /
      100;
    setCart(sessionId, cart);
    return ok({ cart, summary: computeSummary(cart) });
  }

  // /cart/coupon
  if (first === "cart" && second === "coupon" && path.length === 2) {
    const sessionId = cartSessionId(req);
    const cart = getOrCreateCart(sessionId);
    cart.coupon = null;
    setCart(sessionId, cart);
    return ok({ cart, summary: computeSummary(cart) });
  }

  // /wishlist/:id
  if (first === "wishlist" && path.length === 2) {
    const user = currentUser(req);
    if (!user) return ok([]);
    const productId = Number(second);
    const ids = wishlists.get(user.id) ?? new Set();
    ids.delete(productId);
    wishlists.set(user.id, ids);
    return ok({ message: "Removed" });
  }

  // /addresses/:id
  if (first === "addresses" && path.length === 2) {
    const user = currentUser(req);
    if (!user) return ok([]);
    const id = Number(second);
    const list = addresses.get(user.id) ?? [];
    addresses.set(
      user.id,
      list.filter((a) => a.id !== id),
    );
    return ok({ message: "Deleted" });
  }

  // /auth/logout
  if (first === "auth" && second === "logout" && path.length === 2) {
    return ok({ message: "Logged out" });
  }

  if (first === "admin") return ok({ message: "Deleted" });
  return fail("Not found", 404, "not_found");
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    return await handleGET(req);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Unexpected error", 500);
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    return await handlePOST(req);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Unexpected error", 500);
  }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  try {
    return await handlePATCH(req);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Unexpected error", 500);
  }
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  try {
    return await handleDELETE(req);
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Unexpected error", 500);
  }
}
