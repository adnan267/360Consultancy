import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as checkout } from "@/app/api/checkout/route";
import { POST as webhook } from "@/app/api/webhooks/safepay/route";
import { confirmOrderPayment, createCheckoutOrder, getOrder, markOrderCancelled } from "@/lib/orders";
import { setSafepayFetchForTests } from "@/lib/payments/safepay";
import type { MemoryRepo } from "@/lib/repo";
import { captureEmail, freshRepo, ORIGIN, type CapturingEmail } from "./helpers";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn }));

const TRACKER = "track_4f7d7e2d-ee05-44e3-81b7-6f6f2cca9727";
let repo: MemoryRepo;
let mail: CapturingEmail;
let calls: { url: string; init?: RequestInit }[];
let reporterState = "TRACKER_STARTED";
let reporterAmount: number | undefined;

const valid = (over: Record<string, unknown> = {}) => ({
  items: ["visa-consultancy", "document-review"],
  fullName: "Ayesha Khan",
  email: "Ayesha@Example.com",
  phone: "0339 0394041",
  city: "Lahore",
  destination: "United Kingdom",
  notes: "",
  acceptTerms: true,
  ...over,
});

const res = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  repo = freshRepo();
  mail = captureEmail();
  calls = [];
  reporterState = "TRACKER_STARTED";
  reporterAmount = undefined;
  Object.assign(process.env, { SERVICES_ENABLED: "true", SAFEPAY_API_KEY: "sec_test", SAFEPAY_SECRET_KEY: "secret_test", SAFEPAY_ENVIRONMENT: "sandbox" });
  setSafepayFetchForTests((async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/order/payments/v3/")) return res({ data: { tracker: { token: TRACKER, state: "TRACKER_STARTED" } } });
    if (url.endsWith("/client/passport/v1/token")) return res({ data: "tbt_abc" });
    if (url.includes("/reporter/api/v1/payments/")) return res({ data: { tracker: { token: TRACKER, state: reporterState, ...(reporterAmount !== undefined ? { purchase_totals: { quote_amount: { amount: reporterAmount } } } : {}) } } });
    return res({}, 404);
  }) as typeof fetch);
});
afterEach(() => {
  setSafepayFetchForTests(null);
  for (const k of ["SAFEPAY_API_KEY", "SAFEPAY_SECRET_KEY", "SAFEPAY_ENVIRONMENT"]) delete process.env[k];
});

describe("Safepay checkout", () => {
  it("prices the order on the server and builds a sandbox checkout URL", async () => {
    const r = await createCheckoutOrder(valid(), { ip: "1.1.1.1" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const order = await getOrder(r.reference);
    expect(order?.total_pkr).toBe(15000 + 3500);
    expect(order?.tracker).toBe(TRACKER);
    expect(order?.email).toBe("ayesha@example.com");
    const setup = JSON.parse(String(calls[0].init?.body));
    expect(setup).toMatchObject({ merchant_api_key: "sec_test", mode: "payment", currency: "PKR", amount: 1850000, metadata: { order_id: r.reference } });
    expect((calls[0].init?.headers as Record<string, string>)["x-sfpy-merchant-secret"]).toBe("secret_test");
    const u = new URL(r.url);
    expect(u.origin + u.pathname).toBe("https://sandbox.api.getsafepay.com/embedded/");
    expect(u.searchParams.get("tracker")).toBe(TRACKER);
    expect(u.searchParams.get("tbt")).toBe("tbt_abc");
    expect(u.searchParams.get("redirect_url")).toBe(`https://360consultancy.pk/checkout/complete?order=${r.reference}`);
  });

  it("rejects browser-supplied prices and unavailable services", async () => {
    expect((await createCheckoutOrder({ ...valid(), total: 1 }, { ip: "1.1.1.1" })).ok).toBe(false);
    const r = await createCheckoutOrder(valid({ items: ["application-assistance"] }), { ip: "1.1.1.1" });
    expect(r.ok).toBe(false);
    expect((await createCheckoutOrder(valid({ acceptTerms: false }), { ip: "1.1.1.1" })).ok).toBe(false);
  });

  it("is off when Safepay keys are missing", async () => {
    delete process.env.SAFEPAY_SECRET_KEY;
    const r = await createCheckoutOrder(valid(), { ip: "1.1.1.1" });
    expect(r.ok === false && r.status).toBe(503);
  });

  it("marks paid only after Safepay's reporter says TRACKER_ENDED, once", async () => {
    const r = await createCheckoutOrder(valid(), { ip: "1.1.1.1" });
    if (!r.ok) throw new Error(r.error);
    let order = (await getOrder(r.reference))!;
    order = await confirmOrderPayment(order);
    expect(order.status).toBe("pending");
    reporterState = "TRACKER_ENDED";
    order = await confirmOrderPayment(order);
    expect(order.status).toBe("paid");
    expect(order.paid_at).toBeTruthy();
    const sentAfterFirst = mail.sent.length;
    expect(mail.sent.some((m) => m.to === "ayesha@example.com" && m.subject.includes(r.reference))).toBe(true);
    await confirmOrderPayment(order);
    expect(mail.sent.length).toBe(sentAfterFirst);
  });

  it("refuses a tracker whose amount does not match", async () => {
    const r = await createCheckoutOrder(valid({ items: ["document-review"] }), { ip: "1.1.1.1" });
    if (!r.ok) throw new Error(r.error);
    reporterState = "TRACKER_ENDED";
    reporterAmount = 100;
    const order = await confirmOrderPayment((await getOrder(r.reference))!);
    expect(order.status).toBe("failed");
  });

  it("webhook re-checks with Safepay instead of trusting the body", async () => {
    const r = await createCheckoutOrder(valid(), { ip: "1.1.1.1" });
    if (!r.ok) throw new Error(r.error);
    const hit = () => webhook(new Request(`${ORIGIN}/api/webhooks/safepay`, { method: "POST", body: JSON.stringify({ type: "payment.succeeded", data: { tracker: TRACKER, success: true } }) }));
    let out = await (await hit()).json();
    expect(out.outcome).toBe("pending"); // forged "succeeded" is ignored while Safepay says not ended
    reporterState = "TRACKER_ENDED";
    out = await (await hit()).json();
    expect(out.outcome).toBe("paid");
    out = await (await hit()).json();
    expect(out.outcome).toBe("unchanged");
  });

  it("cancel page re-checks before cancelling", async () => {
    const r = await createCheckoutOrder(valid(), { ip: "1.1.1.1" });
    if (!r.ok) throw new Error(r.error);
    const o = await markOrderCancelled((await getOrder(r.reference))!);
    expect(o.status).toBe("cancelled");
  });

  it("API route enforces same origin and returns the URL", async () => {
    const bad = await checkout(new Request(`${ORIGIN}/api/checkout`, { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: JSON.stringify(valid()) }));
    expect(bad.status).toBe(403);
    const ok = await checkout(new Request(`${ORIGIN}/api/checkout`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" }, body: JSON.stringify(valid()) }));
    expect(ok.status).toBe(201);
    expect((await ok.json()).url).toContain("sandbox.api.getsafepay.com/embedded/");
    expect(repo.orders.length).toBe(1);
  });
});
