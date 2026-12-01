"use client";

import { Lock, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./cart";
import { Button, ButtonLink, Card, Notice, buttonClass, cx } from "./ui";

export interface CartService { slug: string; title: string; summary: string; fee_pkr: number; duration_minutes: number | null }

const pkr = (n: number) => `PKR ${n.toLocaleString("en-PK")}`;

function useLines(services: CartService[]) {
  const cart = useCart();
  const lines = cart.items.map((slug) => services.find((s) => s.slug === slug)).filter((s): s is CartService => !!s);
  const unavailable = cart.items.filter((slug) => !services.some((s) => s.slug === slug));
  const total = lines.reduce((n, s) => n + s.fee_pkr, 0);
  return { cart, lines, unavailable, total };
}

function Summary({ lines, total, children }: { lines: CartService[]; total: number; children?: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="text-lg font-extrabold text-navy-900">Order summary</h2>
      <ul className="mt-4 divide-y divide-line text-sm">
        {lines.map((s) => (
          <li key={s.slug} className="flex justify-between gap-4 py-2.5"><span className="text-navy-800">{s.title}</span><span className="shrink-0 font-semibold text-navy-900">{pkr(s.fee_pkr)}</span></li>
        ))}
      </ul>
      <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{pkr(total)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Tax / service charges</dt><dd>Included</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>Online — no charge</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-navy-900"><dt>Total payable</dt><dd>{pkr(total)}</dd></div>
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted">Government, embassy, biometric and university fees are not included and are paid directly to those organisations.</p>
      {children}
    </Card>
  );
}

export function CartView({ services }: { services: CartService[] }) {
  const { cart, lines, unavailable, total } = useLines(services);
  if (!lines.length) {
    return (
      <Card className="mx-auto max-w-xl p-10 text-center">
        <ShoppingCart className="mx-auto size-10 text-gold-600" aria-hidden />
        <h2 className="mt-4 text-2xl font-extrabold text-navy-900">Your cart is empty</h2>
        <p className="mt-2 text-muted">Browse our services and add the one you need.</p>
        <div className="mt-6 flex justify-center gap-3"><ButtonLink href="/services">Browse services</ButtonLink><ButtonLink href="/pricing" variant="secondary">See pricing</ButtonLink></div>
      </Card>
    );
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        {unavailable.length > 0 && <Notice tone="warn" title="Some items were removed">A service in your cart is no longer available for online purchase.</Notice>}
        {lines.map((s) => (
          <Card key={s.slug} className="flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="max-w-md">
              <h3 className="text-lg font-bold text-navy-900">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.summary}</p>
              <p className="mt-2 text-xs text-muted">Qty 1 · Delivered online{s.duration_minutes ? ` · ${s.duration_minutes}-minute session` : ""}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold text-navy-900">{pkr(s.fee_pkr)}</p>
              <button type="button" onClick={() => cart.remove(s.slug)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline"><Trash2 className="size-4" aria-hidden /> Remove</button>
            </div>
          </Card>
        ))}
        <Link href="/services" className="inline-block text-sm font-semibold text-navy-700 hover:underline">+ Add another service</Link>
      </div>
      <div>
        <Summary lines={lines} total={total}>
          <ButtonLink href="/checkout" className="mt-5 w-full"><Lock className="size-4" aria-hidden /> Proceed to checkout</ButtonLink>
        </Summary>
      </div>
    </div>
  );
}

type Errors = Record<string, string[] | undefined>;

export function CheckoutForm({ services, paymentReady, env }: { services: CartService[]; paymentReady: boolean; env: "sandbox" | "production" | null }) {
  const { lines, total } = useLines(services);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Errors>({});

  if (!lines.length) {
    return (
      <Card className="mx-auto max-w-xl p-10 text-center">
        <h2 className="text-2xl font-extrabold text-navy-900">Nothing to check out yet</h2>
        <p className="mt-2 text-muted">Add a service to your cart first.</p>
        <ButtonLink href="/services" className="mt-6">Browse services</ButtonLink>
      </Card>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null); setFields({});
    const f = new FormData(e.currentTarget);
    const body = {
      items: lines.map((s) => s.slug),
      fullName: String(f.get("fullName") ?? ""),
      email: String(f.get("email") ?? ""),
      phone: String(f.get("phone") ?? ""),
      city: String(f.get("city") ?? ""),
      destination: String(f.get("destination") ?? ""),
      notes: String(f.get("notes") ?? ""),
      acceptTerms: f.get("acceptTerms") === "on",
      website: String(f.get("website") ?? ""),
    };
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string; fields?: Errors };
      if (!res.ok || !data.ok || !data.url) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setFields(data.fields ?? {});
        setBusy(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not connect. Please check your internet and try again.");
      setBusy(false);
    }
  }

  const input = "mt-1.5 block w-full rounded-xl border border-line bg-white px-4 py-3 text-navy-900 shadow-sm focus:border-navy-700 focus:outline-none";
  const err = (k: string) => fields[k]?.[0] && <p className="mt-1 text-sm text-red-700">{fields[k]![0]}</p>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-navy-900">1. Your details</h2>
          <p className="mt-1 text-sm text-muted">We use these to confirm your order and contact you to schedule the service.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-navy-800 sm:col-span-2">Full name *<input name="fullName" autoComplete="name" required className={input} />{err("fullName")}</label>
            <label className="block text-sm font-semibold text-navy-800">Email *<input name="email" type="email" autoComplete="email" required className={input} />{err("email")}</label>
            <label className="block text-sm font-semibold text-navy-800">Phone / WhatsApp *<input name="phone" type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" required className={input} />{err("phone")}</label>
            <label className="block text-sm font-semibold text-navy-800">City *<input name="city" autoComplete="address-level2" required className={input} />{err("city")}</label>
            <label className="block text-sm font-semibold text-navy-800">Country you are interested in<input name="destination" placeholder="e.g. United Kingdom" className={input} />{err("destination")}</label>
            <label className="block text-sm font-semibold text-navy-800 sm:col-span-2">Notes for your consultant (optional)<textarea name="notes" rows={3} maxLength={1000} placeholder="Your goal, preferred call time, etc. Please do not share passport, CNIC or card numbers." className={input} />{err("notes")}</label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-navy-900">2. Payment method</h2>
          <label className="mt-4 flex cursor-pointer items-start gap-4 rounded-xl border-2 border-navy-900 bg-mist p-4">
            <input type="radio" name="method" value="safepay" defaultChecked className="mt-1 size-4 accent-navy-900" />
            <span>
              <span className="block font-bold text-navy-900">Safepay — Debit / Credit card, bank account or mobile wallet</span>
              <span className="mt-1 block text-sm text-muted">You will be taken to Safepay&apos;s secure payment page to complete your payment in PKR. We never see or store your card details.</span>
              <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold text-navy-800">{["Visa", "Mastercard", "UnionPay", "Bank account", "Wallets"].map((m) => <span key={m} className="rounded-md border border-line bg-white px-2 py-0.5">{m}</span>)}</span>
            </span>
          </label>
          {env === "sandbox" && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Test mode: payments use the Safepay sandbox. No real money is charged.</p>}
        </Card>

        <Card className="p-6 sm:p-8">
          <label className="flex items-start gap-3 text-sm text-navy-800">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4 accent-navy-900" />
            <span>I have read and agree to the <Link href="/terms" target="_blank" className="font-semibold underline">Terms &amp; Conditions</Link>, <Link href="/refund-policy" target="_blank" className="font-semibold underline">Refund &amp; Cancellation Policy</Link>, <Link href="/service-delivery-policy" target="_blank" className="font-semibold underline">Service Delivery Policy</Link> and <Link href="/privacy" target="_blank" className="font-semibold underline">Privacy Policy</Link>. I understand that 360 Consultancy does not guarantee any visa decision.</span>
          </label>
          {err("acceptTerms")}
        </Card>
      </div>

      <div className="space-y-4">
        <Summary lines={lines} total={total}>
          {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
          {paymentReady ? (
            <Button type="submit" disabled={busy} className="mt-5 w-full">{busy ? "Connecting to Safepay…" : <><Lock className="size-4" aria-hidden /> Pay {pkr(total)} with Safepay</>}</Button>
          ) : (
            <div className="mt-5"><Notice tone="warn" title="Online payment is being set up">Please contact us on WhatsApp to complete your order.</Notice></div>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-4 text-emerald-600" aria-hidden /> Secure, encrypted payment by Safepay</p>
        </Summary>
        <Link href="/cart" className={cx(buttonClass("ghost"), "w-full")}>← Back to cart</Link>
      </div>
    </form>
  );
}

/** Empties the cart once the order is confirmed paid. */
export function ClearCartOnPaid() {
  const { clear } = useCart();
  useEffect(() => { clear(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
