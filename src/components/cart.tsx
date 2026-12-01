"use client";

import { Check, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { buttonClass, cx } from "./ui";

/** Cart = list of service slugs in localStorage. Prices are never stored here; the server prices every order. */
const KEY = "360c.cart.v1";
const EVENT = "360c-cart";
const MAX = 10;
const EMPTY: string[] = [];
let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { return EMPTY; }
  if (raw === cache.raw) return cache.value;
  let value: string[] = EMPTY;
  try {
    const p = JSON.parse(raw ?? "[]");
    if (Array.isArray(p)) value = [...new Set(p.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,60}$/.test(x)))].slice(0, MAX);
  } catch { /* ignore */ }
  cache = { raw, value };
  return value;
}

function write(next: string[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify([...new Set(next)].slice(0, MAX))); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", onStorage); };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    has: (slug: string) => items.includes(slug),
    add: (slug: string) => write([...read(), slug]),
    remove: (slug: string) => write(read().filter((s) => s !== slug)),
    clear: () => write([]),
  };
}

export function AddToCartButton({ slug, className, goToCart = false }: { slug: string; className?: string; goToCart?: boolean }) {
  const cart = useCart();
  const router = useRouter();
  const inCart = cart.has(slug);
  if (inCart) {
    return (
      <Link href="/cart" className={buttonClass("secondary", className)}>
        <Check className="size-4 text-emerald-600" aria-hidden /> In cart — view
      </Link>
    );
  }
  return (
    <button type="button" className={buttonClass("primary", className)} onClick={() => { cart.add(slug); if (goToCart) router.push("/cart"); }}>
      <ShoppingCart className="size-4" aria-hidden /> Add to cart
    </button>
  );
}

export function BuyNowButton({ slug, className }: { slug: string; className?: string }) {
  const cart = useCart();
  const router = useRouter();
  return (
    <button type="button" className={buttonClass("dark", className)} onClick={() => { cart.add(slug); router.push("/checkout"); }}>
      Buy now
    </button>
  );
}

export function CartButton({ className }: { className?: string }) {
  const { items } = useCart();
  return (
    <Link href="/cart" aria-label={`Cart, ${items.length} item${items.length === 1 ? "" : "s"}`} className={cx("relative inline-flex size-11 items-center justify-center rounded-xl border border-line text-navy-900 transition hover:bg-mist", className)}>
      <ShoppingCart className="size-5" aria-hidden />
      {items.length > 0 && <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold text-navy-950">{items.length}</span>}
    </Link>
  );
}
