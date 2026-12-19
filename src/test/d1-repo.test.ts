import { beforeEach, describe, expect, it } from "vitest";
import { D1Repo, setD1ForTests } from "@/lib/repo/d1";
import { DuplicateEmailError, DuplicateReferenceError } from "@/lib/repo/types";
import { sqliteD1 } from "./sqlite-d1";

let repo: D1Repo;
let d1: ReturnType<typeof sqliteD1>;
beforeEach(() => {
  d1 = sqliteD1();
  setD1ForTests(d1);
  repo = new D1Repo();
});

async function makeAdmin(): Promise<string> {
  const r = await d1.prepare("insert into admin_users (email, password_hash, role) values (?, ?, ?) returning id").bind("admin@example.com", "hash", "admin").all<{ id: string }>();
  return r.results![0].id;
}

async function makeBooking(reference = "360-ABCDEFGH") {
  const country = (await repo.getCountryBySlug("canada"))!;
  const service = (await repo.getServiceBySlug("visa-guidance-session"))!;
  return repo.insertBooking({ reference, full_name: "Ayesha Khan", email: "a@example.com", phone: "+923001234567", country_id: country.id, service_id: service.id, preferred_at: new Date().toISOString(), message: "", fee_pkr: service.fee_pkr });
}
describe("D1Repo — catalogue", () => {
  it("returns seeded services with parsed arrays and real booleans", async () => {
    const services = await repo.listServices();
    expect(services.length).toBeGreaterThan(5);
    const s = await repo.getServiceBySlug("visa-guidance-session");
    expect(Array.isArray(s!.inclusions)).toBe(true);
    expect(typeof s!.is_active).toBe("boolean");
    expect(s!.is_active).toBe(true);
    expect((await repo.listServices({ activeOnly: true })).every((x) => x.is_active)).toBe(true);
  });
  it("lists countries and tour packages", async () => {
    expect((await repo.listCountries({ activeOnly: true })).length).toBeGreaterThan(30);
    const tours = await repo.listTourPackages({ publishedOnly: true, category: "tour" });
    expect(tours.length).toBe(9);
    expect(Array.isArray(tours[0].highlights)).toBe(true);
  });
  it("filters scholarships by degree level inside the JSON array", async () => {
    const all = await repo.listScholarships({ publishedOnly: false });
    expect(all.length).toBeGreaterThan(0);
    const masters = await repo.listScholarships({ level: "master" });
    expect(masters.every((x) => x.degree_levels.includes("master"))).toBe(true);
  });
  it("updates a service and bumps updated_at via the trigger", async () => {
    const s = (await repo.getServiceBySlug("visa-guidance-session"))!;
    await new Promise((r) => setTimeout(r, 5));
    const u = (await repo.updateService(s.id, { fee_pkr: 2222 }))!;
    expect(u.fee_pkr).toBe(2222);
    expect(String(u.updated_at) > String(s.updated_at)).toBe(true);
  });
  it("creates a service and rejects a duplicate slug with null", async () => {
    const input = { slug: "new-thing", title: "New thing", summary: "s", description: "d", inclusions: ["a"], fee_pkr: 100, fee_is_starting_price: false, is_active: false };
    const c = await repo.createService(input);
    expect(c!.slug).toBe("new-thing");
    expect(await repo.createService(input)).toBeNull();
  });
});

describe("D1Repo — bookings and payments", () => {
  it("inserts a booking with its payment and enforces unique references", async () => {
    const { booking, payment } = await makeBooking();
    expect(payment.booking_id).toBe(booking.id);
    expect(payment.status).toBe("awaiting");
    await expect(makeBooking()).rejects.toBeInstanceOf(DuplicateReferenceError);
    const detail = (await repo.getBookingDetail(booking.id))!;
    expect(detail.service.slug).toBe("visa-guidance-session");
    expect(detail.country.slug).toBe("canada");
  });
  it("lists and filters bookings", async () => {
    await makeBooking("360-AAAAAAAA");
    await makeBooking("360-BBBBBBBB");
    const all = await repo.listBookings({ limit: 10, offset: 0 });
    expect(all.total).toBe(2);
    expect(all.rows[0].payment_status).toBe("awaiting");
    const q = await repo.listBookings({ limit: 10, offset: 0, q: "BBBBBBBB" });
    expect(q.total).toBe(1);
    const none = await repo.listBookings({ limit: 10, offset: 0, paymentStatus: "verified" });
    expect(none.total).toBe(0);
  });
  it("refuses to verify a payment without evidence, then numbers the invoice", async () => {
    const { payment } = await makeBooking();
    await expect(repo.updatePayment(payment.id, { status: "verified" })).rejects.toThrow(/Database error/);
    const adminId = await makeAdmin();
    const ok = await repo.updatePayment(payment.id, { status: "verified", bank_reference: "BANK-1", received_amount_pkr: payment.amount_pkr, verified_by: adminId, verified_at: new Date().toISOString() });
    expect(ok.status).toBe("verified");
    const fresh = (await repo.getBookingDetail(payment.booking_id))!.payment;
    expect(fresh.invoice_no).toMatch(/^INV-\d{4}-000001$/);
    const rep = await repo.getReport();
    expect(rep.verifiedByMonth[0].count).toBe(1);
    expect((await repo.getStats()).verifiedRevenuePkr).toBe(payment.amount_pkr);
  });
  it("records each webhook event once", async () => {
    const ev = { provider: "safepay", event_id: "e1", booking_id: null, type: "paid", amount_pkr: 100 };
    expect(await repo.recordPaymentEvent(ev)).toBe(true);
    expect(await repo.recordPaymentEvent(ev)).toBe(false);
  });
});

describe("D1Repo — rate limit, audit, settings", () => {
  it("rate limits within a window", async () => {
    expect(await repo.hitRateLimit("k", 2, 60)).toBe(true);
    expect(await repo.hitRateLimit("k", 2, 60)).toBe(true);
    expect(await repo.hitRateLimit("k", 2, 60)).toBe(false);
    expect(await repo.hitRateLimit("other", 2, 60)).toBe(true);
  });
  it("round-trips settings of any JSON type", async () => {
    await repo.setSettings({ a: 1, b: "text", c: { d: [1, 2] }, e: true }, "tester");
    expect(await repo.getSettings()).toEqual({ a: 1, b: "text", c: { d: [1, 2] }, e: true });
    await repo.setSettings({ a: 2 }, "tester");
    expect((await repo.getSettings()).a).toBe(2);
  });
  it("keeps the audit log append-only", async () => {
    const { booking } = await makeBooking();
    await repo.appendAudit({ booking_id: booking.id, actor_id: null, actor_label: "system", action: "created", from_value: null, to_value: "x", meta: { n: 1 } } as never);
    const ev = await repo.listAudit({ bookingId: booking.id });
    expect(ev).toHaveLength(1);
    expect(ev[0].meta).toEqual({ n: 1 });
  });
});

describe("D1Repo — client portal", () => {
  it("creates clients, rejects duplicate e-mails case-insensitively, and handles tokens", async () => {
    const c = await repo.createClientAccount({ email: "Client@Example.com", password_hash: "h", full_name: "Cli Ent", phone: null });
    expect(c.email).toBe("client@example.com");
    await expect(repo.createClientAccount({ email: "CLIENT@example.com", password_hash: "h", full_name: "X Y", phone: null })).rejects.toBeInstanceOf(DuplicateEmailError);
    expect((await repo.getClientByEmail("CLIENT@EXAMPLE.COM"))!.id).toBe(c.id);

    await repo.issueClientToken(c.id, "reset", "hash1", new Date(Date.now() + 60_000));
    await repo.issueClientToken(c.id, "reset", "hash2", new Date(Date.now() + 60_000)); // replaces the first
    expect(await repo.consumeClientToken("reset", "hash1")).toBeNull();
    expect(await repo.consumeClientToken("reset", "hash2")).toBe(c.id);
    expect(await repo.consumeClientToken("reset", "hash2")).toBeNull(); // single use
    await repo.issueClientToken(c.id, "verify", "old", new Date(Date.now() - 1000));
    expect(await repo.consumeClientToken("verify", "old")).toBeNull(); // expired
  });
  it("runs a case: intake payment, documents, status guard, stats", async () => {
    const c = await repo.createClientAccount({ email: "c@example.com", password_hash: "h", full_name: "Cli Ent", phone: null });
    const country = (await repo.getCountryBySlug("canada"))!;
    const detail = await repo.insertCase({ reference: "CASE-1", client_id: c.id, country_id: country.id, purpose: "study", intake_amount_pkr: 15000 });
    expect(detail.payments).toHaveLength(1);
    expect(detail.payments[0].stage).toBe("intake");
    await expect(repo.insertCase({ reference: "CASE-1", client_id: c.id, country_id: country.id, purpose: "study", intake_amount_pkr: 15000 })).rejects.toBeInstanceOf(DuplicateReferenceError);

    expect(await repo.updateCase(detail.case.id, { status: "documents_open" }, "awaiting_intake_payment")).toBe(true);
    expect(await repo.updateCase(detail.case.id, { status: "in_review" }, "awaiting_intake_payment")).toBe(false); // stale expectStatus

    const doc = await repo.insertDocument({ case_id: detail.case.id, doc_type: "passport", original_name: "p.pdf", storage_path: "c/p.pdf", mime: "application/pdf", size_bytes: 10 });
    expect(doc.status).toBe("uploaded");
    expect((await repo.updateDocument(doc.id, { status: "accepted", admin_note: "ok" }))!.status).toBe("accepted");
    expect((await repo.getCaseStats()).byStatus.documents_open).toBe(1);
    expect((await repo.listCasesForClient(c.id))[0].client_email).toBe("c@example.com");
    expect((await repo.listCases({ limit: 10, offset: 0 })).total).toBe(1);
    await repo.deleteDocument(doc.id);
    expect(await repo.getDocument(doc.id)).toBeNull();
  });
});

describe("D1Repo — CMS, chat, orders, leads", () => {
  it("saves and lists FAQs, wizard questions and landing pages with JSON columns", async () => {
    const f = (await repo.saveFaq({ question: "Why?", answer: "Because.", sort_order: 1, is_published: true }))!;
    expect(f.is_published).toBe(true);
    expect((await repo.saveFaq({ id: f.id, question: "Why?", answer: "Because!", is_published: false }))!.is_published).toBe(false);
    expect(await repo.listFaqs({ publishedOnly: true })).toHaveLength(0);

    const q = (await repo.saveWizardQuestion({ label: "Pick one", help: null, kind: "select", options: ["a", "b"], purpose: null, required: true, sort_order: 1, is_active: true } as never))!;
    expect(q.options).toEqual(["a", "b"]);
    expect(q.required).toBe(true);

    const lp = await repo.saveLandingPage({ slug: "study-canada", purpose: "study", destination: "canada", title: "Study in Canada", headline: "Study in Canada", sub: "", bullets: ["x"], faqs: [{ q: "a", a: "b" }], service_slug: null, is_published: true, updated_at: "" } as never);
    expect(lp.bullets).toEqual(["x"]);
    expect((await repo.listLandingPages())[0].faqs).toEqual([{ q: "a", a: "b" }]);
  });
  it("publishes blog posts and keeps the first published_at", async () => {
    const p = await repo.saveBlogPost({ slug: "hello", title: "Hello post", excerpt: "e", body: "b", meta_title: null, meta_description: null, is_published: true });
    expect(p.published_at).toBeTruthy();
    const again = await repo.saveBlogPost({ id: p.id, slug: "hello", title: "Hello post 2", excerpt: "e", body: "b", meta_title: null, meta_description: null, is_published: true });
    expect(again.published_at).toBe(p.published_at);
    await expect(repo.saveBlogPost({ slug: "hello", title: "Dup post", excerpt: "", body: "", meta_title: null, meta_description: null, is_published: false })).rejects.toBeInstanceOf(DuplicateReferenceError);
    expect((await repo.listBlogPosts({ publishedOnly: true })).length).toBe(1);
  });
  it("runs a chat thread", async () => {
    const t = await repo.createChatThread({ token_hash: "th", visitor_name: "Vis", visitor_contact: null, landing: null });
    await repo.updateChatThread(t.id, { unread_admin: false });
    expect((await repo.getChatThread(t.id))!.unread_admin).toBe(false);
    const m = await repo.addChatMessage(t.id, "visitor", "hello");
    expect(m.body).toBe("hello");
    expect((await repo.getChatThreadByTokenHash("th"))!.unread_admin).toBe(true);
    expect(await repo.listChatMessages(t.id)).toHaveLength(1);
  });
  it("stores orders and leads", async () => {
    const o = await repo.insertOrder({ reference: "ORD-1", full_name: "A B", email: "a@b.co", phone: "0300", city: "", destination: "", notes: "", items: [{ slug: "x", title: "X", fee_pkr: 100 }] as never, total_pkr: 100, provider_env: "sandbox", terms_accepted_at: new Date().toISOString() });
    expect(o.items).toEqual([{ slug: "x", title: "X", fee_pkr: 100 }]);
    await expect(repo.insertOrder({ reference: "ORD-1", full_name: "A B", email: "a@b.co", phone: "0300", city: "", destination: "", notes: "", items: [], total_pkr: 5, provider_env: "sandbox", terms_accepted_at: new Date().toISOString() })).rejects.toBeInstanceOf(DuplicateReferenceError);
    expect((await repo.updateOrder(o.id, { tracker: "track_1" }))!.tracker).toBe("track_1");
    expect((await repo.getOrderByTracker("track_1"))!.id).toBe(o.id);
    const lead = await repo.insertLead({ name: "Lea D", email: "l@d.co", phone: null, purpose: "study", destination: "canada", answers: { a: 1 }, suggested_services: ["x"] });
    expect(lead.answers).toEqual({ a: 1 });
    expect((await repo.listLeads({ limit: 5, offset: 0 })).total).toBe(1);
  });
  it("computes stats and reports", async () => {
    await makeBooking();
    const stats = await repo.getStats();
    expect(stats.totalBookings).toBe(1);
    expect(stats.last30DaysBookings).toBe(1);
    expect(stats.pendingRevenuePkr).toBeGreaterThan(0);
    const rep = await repo.getReport();
    expect(rep.byCountry[0].name).toBe("Canada");
  });
});

describe("first-run admin bootstrap", () => {
  it("creates the first admin only while none exists and only with the exact secrets", async () => {
    const { tryBootstrapAdmin } = await import("@/lib/bootstrap-admin");
    const { verifyPassword } = await import("@/lib/auth");
    process.env.ADMIN_BOOTSTRAP_EMAIL = "Boss@Example.com";
    process.env.ADMIN_BOOTSTRAP_PASSWORD = "correct horse battery";
    try {
      expect(await tryBootstrapAdmin(repo, "boss@example.com", "wrong password here")).toBeNull();
      expect(await tryBootstrapAdmin(repo, "other@example.com", "correct horse battery")).toBeNull();
      expect(await repo.listAdmins()).toHaveLength(0);
      const a = await tryBootstrapAdmin(repo, "BOSS@example.com", "correct horse battery");
      expect(a!.email).toBe("boss@example.com");
      expect(a!.role).toBe("admin");
      expect(await verifyPassword("correct horse battery", (await repo.getAdminByEmail("boss@example.com"))!.password_hash)).toBe(true);
      // once an admin exists the bootstrap is closed
      expect(await tryBootstrapAdmin(repo, "boss@example.com", "correct horse battery")).toBeNull();
    } finally {
      delete process.env.ADMIN_BOOTSTRAP_EMAIL;
      delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    }
  });
});

describe("R2 document storage", () => {
  it("stores, reads and removes files through the bucket binding", async () => {
    const { getStorage, setBucketForTests, setStorageForTests } = await import("@/lib/storage");
    const files = new Map<string, { bytes: Uint8Array; type?: string }>();
    setStorageForTests(null);
    setBucketForTests({
      put: async (k, v, o) => void files.set(k, { bytes: v, type: o?.httpMetadata?.contentType }),
      get: async (k) => (files.has(k) ? { arrayBuffer: async () => files.get(k)!.bytes.slice().buffer as ArrayBuffer } : null),
      delete: async (k) => void files.delete(k),
    });
    try {
      const s = getStorage();
      await s.put("case1/a.pdf", new Uint8Array([1, 2, 3]), "application/pdf");
      expect(files.get("case1/a.pdf")!.type).toBe("application/pdf");
      expect(Array.from((await s.get("case1/a.pdf"))!)).toEqual([1, 2, 3]);
      expect(await s.get("missing")).toBeNull();
      await s.remove("case1/a.pdf");
      expect(await s.get("case1/a.pdf")).toBeNull();
    } finally {
      setBucketForTests(null);
    }
  });
});

describe("email providers", () => {
  it("parses sender addresses and selects Gmail only with full credentials", async () => {
    const { parseSender, getEmailProvider } = await import("@/lib/email");
    expect(parseSender('360 Consultancy <admin@360consultancy.pk>')).toEqual({ name: "360 Consultancy", email: "admin@360consultancy.pk" });
    expect(parseSender("admin@360consultancy.pk")).toEqual({ email: "admin@360consultancy.pk" });
    const keep = { ...process.env };
    try {
      process.env.EMAIL_PROVIDER = "gmail";
      delete process.env.GMAIL_USER;
      delete process.env.GMAIL_APP_PASSWORD;
      expect(getEmailProvider().name).toBe("disabled");
      process.env.GMAIL_USER = "me@gmail.com";
      process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";
      expect(getEmailProvider().name).toBe("gmail");
    } finally {
      process.env = keep;
    }
  });
});
