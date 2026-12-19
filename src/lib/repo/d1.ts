import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { AdminListRow, BlogPost, CaseMessage, DataRequest, Faq, Role, Case, CaseDeliverable, CaseDetail, CaseDocument, CaseListRow, CasePayment, CaseStage, CaseStatus, Client, DocStatus, AdminUser, AuditEntry, Lead, LeadStatus, Scholarship, ScholarshipFilter, Booking, BookingDetail, BookingFilter, BookingListRow, Country, Payment, Service } from "../types";
import type { ServicePatch } from "../validation";
import { DuplicateEmailError, DuplicateReferenceError, type CasePatch, type CasePaymentPatch, type CaseStats, type NewCaseRow, type NewClientRow, type NewDeliverableRow, type NewDocumentRow, type NewBookingRow, type NewLeadRow, type NewPaymentEventRow, type Report, type PaymentPatch, type Repo, type Stats } from "./types";

/**
 * Cloudflare D1 implementation of Repo. D1 is SQLite, so:
 *  - arrays / objects are stored as JSON text and parsed on the way out,
 *  - booleans are stored as 0/1,
 *  - timestamps are ISO-8601 strings (same shape as Date#toISOString()).
 * The minimal interfaces below match the D1 binding AND the better-sqlite3 adapter used in tests.
 */
export interface D1ResultLike<T = unknown> { results?: T[]; meta?: { changes?: number } }
export interface D1StatementLike {
  bind(...values: unknown[]): D1StatementLike;
  all<T = unknown>(): Promise<D1ResultLike<T>>;
  run(): Promise<D1ResultLike>;
}
export interface D1DatabaseLike {
  prepare(sql: string): D1StatementLike;
  batch(statements: D1StatementLike[]): Promise<D1ResultLike[]>;
}

let injected: D1DatabaseLike | null = null;
/** Tests inject a SQLite-backed database here. */
export function setD1ForTests(db: D1DatabaseLike | null) {
  injected = db;
}

function binding(): D1DatabaseLike | null {
  if (injected) return injected;
  try {
    const env = getCloudflareContext().env as unknown as { DB?: D1DatabaseLike };
    return env.DB ?? null;
  } catch {
    return null; // not running on Cloudflare (build step, plain Node)
  }
}

export function d1Configured(): boolean {
  return binding() !== null;
}

function db(): D1DatabaseLike {
  const b = binding();
  if (!b) throw new Error("D1 database binding `DB` is not configured");
  return b;
}

const JSON_COLS = new Set(["inclusions", "exclusions", "highlights", "degree_levels", "programs", "required_documents", "suggested_services", "answers", "meta", "bullets", "faqs", "options", "items", "official_links"]);
const BOOL_COLS = new Set(["is_active", "fee_is_starting_price", "fee_needs_review", "is_published", "show_price", "required", "internal", "unread_admin"]);

function hydrate<T>(row: Record<string, unknown> | null | undefined): T {
  if (!row) return row as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (JSON_COLS.has(k) && typeof v === "string") {
      try { out[k] = JSON.parse(v); } catch { out[k] = v; }
    } else if (BOOL_COLS.has(k) && (v === 0 || v === 1)) out[k] = v === 1;
    else out[k] = v;
  }
  return out as T;
}

function param(v: unknown): unknown {
  if (v === undefined || v === null) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") return JSON.stringify(v);
  return v;
}

/** Drop undefined keys; leave values for param() to convert. */
function clean(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

/** `unique` is true when the failure was a UNIQUE constraint violation (duplicate reference / e-mail / slug). */
class DbError extends Error {
  constructor(message: string, readonly unique: boolean) {
    super(message);
  }
}
const isUnique = (e: unknown) => e instanceof Error && /UNIQUE constraint failed/i.test(e.message);
function fail(e: unknown, what: string): never {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(`[d1] ${what}:`, msg);
  throw new DbError(`Database error: ${what}${process.env.DIAG_ERRORS === "1" ? ` (${msg.slice(0, 120)})` : ""}`, isUnique(e));
}

/** Strip characters that have meaning in LIKE patterns. */
function safeSearch(q: string): string {
  return q.replace(/[^A-Za-z0-9@.\-+ ]/g, "").trim();
}

const iso = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

async function rows<T>(sql: string, params: unknown[] = [], what = "query"): Promise<T[]> {
  try {
    const r = await db().prepare(sql).bind(...params.map(param)).all<Record<string, unknown>>();
    return (r.results ?? []).map((x) => hydrate<T>(x));
  } catch (e) {
    return fail(e, what);
  }
}
async function row<T>(sql: string, params: unknown[] = [], what = "query"): Promise<T | null> {
  return (await rows<T>(sql, params, what))[0] ?? null;
}
async function exec(sql: string, params: unknown[] = [], what = "exec"): Promise<number> {
  try {
    const r = await db().prepare(sql).bind(...params.map(param)).run();
    return r.meta?.changes ?? 0;
  } catch (e) {
    return fail(e, what);
  }
}
function stmt(sql: string, params: unknown[] = []): D1StatementLike {
  return db().prepare(sql).bind(...params.map(param));
}

function insertSql(table: string, data: Record<string, unknown>, returning = "*") {
  const cols = Object.keys(data);
  return { sql: `insert into ${table} (${cols.join(", ")}) values (${cols.map(() => "?").join(", ")}) returning ${returning}`, params: cols.map((c) => data[c]) };
}
function updateSql(table: string, keyCol: string, keyVal: unknown, patch: Record<string, unknown>, extraWhere = "", extraParams: unknown[] = [], returning = "*") {
  const cols = Object.keys(patch);
  return { sql: `update ${table} set ${cols.map((c) => `${c} = ?`).join(", ")} where ${keyCol} = ?${extraWhere} returning ${returning}`, params: [...cols.map((c) => patch[c]), keyVal, ...extraParams] };
}
function upsertSql(table: string, conflict: string, data: Record<string, unknown>, returning = "*") {
  const cols = Object.keys(data);
  const sets = cols.filter((c) => c !== conflict).map((c) => `${c} = excluded.${c}`).join(", ");
  return { sql: `insert into ${table} (${cols.join(", ")}) values (${cols.map(() => "?").join(", ")}) on conflict (${conflict}) do update set ${sets} returning ${returning}`, params: cols.map((c) => data[c]) };
}

async function insert<T>(table: string, data: Record<string, unknown>, what: string, returning = "*"): Promise<T> {
  const q = insertSql(table, clean(data), returning);
  const r = await row<T>(q.sql, q.params, what);
  return r as T;
}
/** Tables with an updated_at column. SQLite triggers also maintain it, but RETURNING runs before triggers, so set it here. */
const HAS_UPDATED_AT = new Set(["services", "countries", "admin_users", "bookings", "payments", "scholarships", "cases", "case_payments", "faqs", "blog_posts", "tour_packages", "orders", "landing_pages", "study_destinations", "universities", "site_settings", "email_templates"]);

async function update<T>(table: string, keyCol: string, keyVal: unknown, patch: Record<string, unknown>, what: string, returning = "*"): Promise<T | null> {
  const p = clean(patch);
  if (HAS_UPDATED_AT.has(table) && Object.keys(p).length > 0 && p.updated_at === undefined && returning === "*") p.updated_at = iso();
  if (Object.keys(p).length === 0) return row<T>(`select ${returning} from ${table} where ${keyCol} = ?`, [keyVal], what);
  const q = updateSql(table, keyCol, keyVal, p, "", [], returning);
  return row<T>(q.sql, q.params, what);
}
async function upsert<T>(table: string, conflict: string, data: Record<string, unknown>, what: string, returning = "*"): Promise<T> {
  const q = upsertSql(table, conflict, clean(data), returning);
  return (await row<T>(q.sql, q.params, what)) as T;
}

const FAQ_COLS = "id, question, answer, sort_order, is_published";
const LANDING_COLS = "slug, purpose, destination, title, headline, sub, bullets, faqs, service_slug, is_published, updated_at";
const ADMIN_LIST_COLS = "id, email, role, is_active, last_login_at, created_at";

export class D1Repo implements Repo {
  // ── services ──
  async listServices(opts?: { activeOnly?: boolean }) {
    return rows<Service>(`select * from services ${opts?.activeOnly ? "where is_active = 1" : ""} order by sort_order`, [], "listServices");
  }
  async getServiceBySlug(slug: string) {
    return row<Service>("select * from services where slug = ?", [slug], "getServiceBySlug");
  }
  async updateService(id: string, patch: ServicePatch) {
    return update<Service>("services", "id", id, patch as Record<string, unknown>, "updateService");
  }
  async createService(i: import("../types").NewServiceInput) {
    const last = await row<{ sort_order: number }>("select sort_order from services order by sort_order desc limit 1", [], "createService.sort");
    const sort = (last?.sort_order ?? 100) + 1;
    try {
      return await insert<Service>("services", {
        slug: i.slug, title: i.title, summary: i.summary, description: i.description || i.summary, scope: i.summary, inclusions: i.inclusions,
        exclusions: ["Government, embassy or third-party fees", "Any guarantee of an outcome"], duration_minutes: null, fee_pkr: i.fee_pkr,
        fee_is_starting_price: i.fee_is_starting_price, fee_needs_review: false, is_active: i.is_active,
        refund_terms: "Refund and cancellation conditions are set out in the Refund and Cancellation Policy.", sort_order: sort,
      }, "createService");
    } catch (e) {
      if (e instanceof DbError && e.unique) return null;
      throw e;
    }
  }

  // ── tour packages ──
  async listTourPackages(opts?: { publishedOnly?: boolean; category?: "tour" | "religious"; section?: string }) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (opts?.publishedOnly) w.push("is_published = 1");
    if (opts?.category) { w.push("category = ?"); p.push(opts.category); }
    if (opts?.section) { w.push("section = ?"); p.push(opts.section); }
    return rows<import("../types").TourPackage>(`select * from tour_packages ${w.length ? "where " + w.join(" and ") : ""} order by sort_order, title`, p, "listTourPackages");
  }
  async saveTourPackage(row_: import("../types").TourPackage) {
    const { id: _id, ...rest } = row_;
    void _id;
    return upsert<import("../types").TourPackage>("tour_packages", "slug", { ...rest, updated_at: iso() }, "saveTourPackage");
  }
  async deleteTourPackage(slug: string) {
    await exec("delete from tour_packages where slug = ?", [slug], "deleteTourPackage");
  }

  // ── study abroad ──
  async listStudyDestinations(opts?: { publishedOnly?: boolean }) {
    return rows<import("../types").StudyDestination>(`select * from study_destinations ${opts?.publishedOnly ? "where is_published = 1" : ""} order by sort_order, name`, [], "listStudyDestinations");
  }
  async saveStudyDestination(r: import("../types").StudyDestination) {
    return upsert<import("../types").StudyDestination>("study_destinations", "slug", { ...r, updated_at: iso() }, "saveStudyDestination");
  }
  async deleteStudyDestination(slug: string) {
    await exec("delete from study_destinations where slug = ?", [slug], "deleteStudyDestination");
  }
  async listUniversities(f: import("../types").UniversityFilter = {}) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (f.publishedOnly) w.push("is_published = 1");
    if (f.country) { w.push("country_slug = ?"); p.push(f.country); }
    if (f.level) { w.push("exists (select 1 from json_each(universities.degree_levels) where value = ?)"); p.push(f.level); }
    if (f.q) {
      const s = safeSearch(f.q);
      if (s) { w.push("(name like ? or city like ?)"); p.push(`%${s}%`, `%${s}%`); }
    }
    return rows<import("../types").University>(`select * from universities ${w.length ? "where " + w.join(" and ") : ""} order by sort_order, name`, p, "listUniversities");
  }
  async saveUniversity(r: import("../types").University) {
    return upsert<import("../types").University>("universities", "slug", { ...r, updated_at: iso() }, "saveUniversity");
  }
  async deleteUniversity(slug: string) {
    await exec("delete from universities where slug = ?", [slug], "deleteUniversity");
  }

  // ── scholarships ──
  async saveScholarship(r: Omit<Scholarship, "id"> & { id?: string }) {
    const { id: _id, ...rest } = r;
    void _id;
    return upsert<Scholarship>("scholarships", "slug", { ...rest, updated_at: iso() }, "saveScholarship");
  }
  async deleteScholarship(slug: string) {
    await exec("delete from scholarships where slug = ?", [slug], "deleteScholarship");
  }
  async listScholarships(f: ScholarshipFilter) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (f.publishedOnly) w.push("is_published = 1");
    if (f.country) { w.push("country_slug = ?"); p.push(f.country); }
    if (f.level) { w.push("exists (select 1 from json_each(scholarships.degree_levels) where value = ?)"); p.push(f.level); }
    if (f.funding) { w.push("funding_type = ?"); p.push(f.funding); }
    if (f.q) {
      const s = safeSearch(f.q);
      if (s) { w.push("(name like ? or provider like ? or eligibility_summary like ?)"); p.push(`%${s}%`, `%${s}%`, `%${s}%`); }
    }
    return rows<Scholarship>(`select * from scholarships ${w.length ? "where " + w.join(" and ") : ""} order by sort_order, name`, p, "listScholarships");
  }

  // ── countries ──
  async listCountries(opts?: { activeOnly?: boolean }) {
    return rows<Country>(`select * from countries ${opts?.activeOnly ? "where is_active = 1" : ""} order by sort_order`, [], "listCountries");
  }
  async getCountryBySlug(slug: string) {
    return row<Country>("select * from countries where slug = ?", [slug], "getCountryBySlug");
  }

  // ── bookings ──
  async insertBooking(r: NewBookingRow) {
    const now = iso();
    const id = uuid();
    const b = insertSql("bookings", { id, ...r, consent_privacy_at: now, consent_terms_at: now });
    const p = insertSql("payments", { booking_id: id, amount_pkr: r.fee_pkr });
    try {
      const res = await db().batch([stmt(b.sql, b.params), stmt(p.sql, p.params)]);
      return {
        booking: hydrate<Booking>((res[0].results as Record<string, unknown>[])[0]),
        payment: hydrate<Payment>((res[1].results as Record<string, unknown>[])[0]),
      };
    } catch (e) {
      if (isUnique(e)) throw new DuplicateReferenceError();
      return fail(e, "insertBooking");
    }
  }

  async getBookingDetail(id: string): Promise<BookingDetail | null> {
    const booking = await row<Booking>("select * from bookings where id = ?", [id], "getBookingDetail");
    if (!booking) return null;
    const [payment, service, country, events] = await Promise.all([
      row<Payment>("select * from payments where booking_id = ?", [id], "getBookingDetail.payment"),
      row<BookingDetail["service"]>("select id, slug, title from services where id = ?", [booking.service_id], "getBookingDetail.service"),
      row<BookingDetail["country"]>("select id, slug, name from countries where id = ?", [booking.country_id], "getBookingDetail.country"),
      this.listAudit({ bookingId: id, limit: 200 }),
    ]);
    return { booking, payment: payment!, service: service!, country: country!, events };
  }

  async listBookings(f: BookingFilter) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (f.status) { w.push("b.status = ?"); p.push(f.status); }
    if (f.paymentStatus) { w.push("p.status = ?"); p.push(f.paymentStatus); }
    if (f.q) {
      const s = safeSearch(f.q);
      if (s) { w.push("(b.reference like ? or b.full_name like ? or b.email like ?)"); p.push(`%${s}%`, `%${s}%`, `%${s}%`); }
    }
    const where = w.length ? "where " + w.join(" and ") : "";
    const from = "from bookings b left join payments p on p.booking_id = b.id left join services s on s.id = b.service_id left join countries c on c.id = b.country_id";
    const [data, total] = await Promise.all([
      rows<BookingListRow>(
        `select b.id, b.reference, b.full_name, b.email, b.status, coalesce(p.status, 'awaiting') as payment_status, b.fee_pkr, coalesce(s.title, '') as service_title, coalesce(c.name, '') as country_name, b.preferred_at, b.created_at ${from} ${where} order by b.created_at desc limit ? offset ?`,
        [...p, f.limit, f.offset], "listBookings"),
      row<{ n: number }>(`select count(*) as n ${from} ${where}`, p, "listBookings.count"),
    ]);
    return { rows: data, total: total?.n ?? data.length };
  }

  async setBookingStatus(id: string, status: Booking["status"]) {
    await exec("update bookings set status = ? where id = ?", [status, id], "setBookingStatus");
  }
  async updatePayment(paymentId: string, patch: PaymentPatch) {
    const r = await update<Payment>("payments", "id", paymentId, patch as Record<string, unknown>, "updatePayment");
    if (!r) fail(new Error("payment not found"), "updatePayment");
    return r;
  }

  // ── audit ──
  async appendAudit(entry: AuditEntry) {
    await insert("audit_logs", entry as unknown as Record<string, unknown>, "appendAudit", "id");
  }
  async listAudit(opts?: { bookingId?: string; caseId?: string; limit?: number }) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (opts?.bookingId) { w.push("booking_id = ?"); p.push(opts.bookingId); }
    if (opts?.caseId) { w.push("case_id = ?"); p.push(opts.caseId); }
    return rows<AuditEntry>(`select * from audit_logs ${w.length ? "where " + w.join(" and ") : ""} order by created_at desc limit ?`, [...p, opts?.limit ?? 100], "listAudit");
  }

  // ── leads ──
  async insertLead(r: NewLeadRow) {
    return insert<Lead>("leads", r as unknown as Record<string, unknown>, "insertLead");
  }
  async listLeads(o: { limit: number; offset: number }) {
    const [data, total] = await Promise.all([
      rows<Lead>("select * from leads order by created_at desc limit ? offset ?", [o.limit, o.offset], "listLeads"),
      row<{ n: number }>("select count(*) as n from leads", [], "listLeads.count"),
    ]);
    return { rows: data, total: total?.n ?? 0 };
  }
  async setLeadStatus(id: string, status: LeadStatus) {
    return update<Lead>("leads", "id", id, { status }, "setLeadStatus");
  }

  // ── client portal ──
  async createClientAccount(r: NewClientRow) {
    const now = iso();
    try {
      return await insert<Client>("clients", { ...r, email: r.email.toLowerCase(), consent_privacy_at: now, consent_terms_at: now }, "createClientAccount");
    } catch (e) {
      if (e instanceof DbError && e.unique) throw new DuplicateEmailError();
      throw e;
    }
  }
  async getClientByEmail(email: string) {
    return row<Client>("select * from clients where lower(email) = lower(?)", [email], "getClientByEmail");
  }
  async getClientById(id: string) {
    return row<Client>("select * from clients where id = ?", [id], "getClientById");
  }
  async recordClientLogin(id: string) {
    await exec("update clients set last_login_at = ? where id = ?", [iso(), id], "recordClientLogin");
  }
  async issueClientToken(clientId: string, kind: "verify" | "reset", tokenHash: string, expiresAt: Date) {
    const ins = insertSql("client_tokens", { client_id: clientId, kind, token_hash: tokenHash, expires_at: expiresAt.toISOString() }, "id");
    try {
      await db().batch([stmt("delete from client_tokens where client_id = ? and kind = ? and used_at is null", [clientId, kind]), stmt(ins.sql, ins.params)]);
    } catch (e) {
      fail(e, "issueClientToken");
    }
  }
  async consumeClientToken(kind: "verify" | "reset", tokenHash: string) {
    const now = iso();
    const r = await row<{ client_id: string }>("update client_tokens set used_at = ? where kind = ? and token_hash = ? and used_at is null and expires_at > ? returning client_id", [now, kind, tokenHash, now], "consumeClientToken");
    return r?.client_id ?? null;
  }
  async setClientPassword(id: string, passwordHash: string) {
    await exec("update clients set password_hash = ? where id = ?", [passwordHash, id], "setClientPassword");
  }
  async markClientVerified(id: string) {
    await exec("update clients set email_verified_at = ? where id = ? and email_verified_at is null", [iso(), id], "markClientVerified");
  }

  // ── cases ──
  async insertCase(r: NewCaseRow) {
    const { intake_amount_pkr, ...caseRow } = r;
    const id = uuid();
    const c = insertSql("cases", { id, ...caseRow });
    const p = insertSql("case_payments", { case_id: id, stage: "intake", amount_pkr: intake_amount_pkr });
    try {
      await db().batch([stmt(c.sql, c.params), stmt(p.sql, p.params)]);
    } catch (e) {
      if (isUnique(e)) throw new DuplicateReferenceError();
      fail(e, "insertCase");
    }
    return (await this.getCaseDetail(id))!;
  }
  async getCaseDetail(id: string): Promise<CaseDetail | null> {
    const c = await row<Case>("select * from cases where id = ?", [id], "getCaseDetail");
    if (!c) return null;
    const [client, country, payments, documents, deliverables, events] = await Promise.all([
      row<CaseDetail["client"]>("select id, email, full_name, phone from clients where id = ?", [c.client_id], "getCaseDetail.client"),
      row<CaseDetail["country"]>("select id, slug, name from countries where id = ?", [c.country_id], "getCaseDetail.country"),
      rows<CasePayment>("select * from case_payments where case_id = ? order by case stage when 'intake' then 0 when 'review' then 1 else 2 end", [id], "getCaseDetail.payments"),
      rows<CaseDocument>("select * from case_documents where case_id = ? order by uploaded_at", [id], "getCaseDetail.documents"),
      rows<CaseDeliverable>("select * from case_deliverables where case_id = ? order by uploaded_at", [id], "getCaseDetail.deliverables"),
      this.listAudit({ caseId: id, limit: 300 }),
    ]);
    return { case: c, client: client!, country: country!, payments, documents, deliverables, events };
  }
  async listCasesForClient(clientId: string) {
    return rows<CaseListRow>(
      "select c.id, c.reference, cl.full_name as client_name, cl.email as client_email, coalesce(co.name, '') as country_name, c.purpose, c.status, c.created_at from cases c join clients cl on cl.id = c.client_id left join countries co on co.id = c.country_id where c.client_id = ? order by c.created_at desc",
      [clientId], "listCasesForClient");
  }
  async listCases(f: { status?: CaseStatus; q?: string; limit: number; offset: number }) {
    const w: string[] = [];
    const p: unknown[] = [];
    if (f.status) { w.push("c.status = ?"); p.push(f.status); }
    if (f.q) {
      const s = safeSearch(f.q);
      if (s) { w.push("c.reference like ?"); p.push(`%${s}%`); }
    }
    const where = w.length ? "where " + w.join(" and ") : "";
    const from = "from cases c join clients cl on cl.id = c.client_id left join countries co on co.id = c.country_id";
    const [data, total] = await Promise.all([
      rows<CaseListRow>(`select c.id, c.reference, cl.full_name as client_name, cl.email as client_email, coalesce(co.name, '') as country_name, c.purpose, c.status, c.created_at ${from} ${where} order by c.created_at desc limit ? offset ?`, [...p, f.limit, f.offset], "listCases"),
      row<{ n: number }>(`select count(*) as n ${from} ${where}`, p, "listCases.count"),
    ]);
    return { rows: data, total: total?.n ?? data.length };
  }
  async updateCase(id: string, patch: CasePatch, expectStatus: CaseStatus) {
    const p = clean(patch as Record<string, unknown>);
    if (Object.keys(p).length === 0) return (await row("select id from cases where id = ? and status = ?", [id, expectStatus], "updateCase")) !== null;
    const q = updateSql("cases", "id", id, p, " and status = ?", [expectStatus], "id");
    return (await rows(q.sql, q.params, "updateCase")).length === 1;
  }
  async insertDeliverable(r: NewDeliverableRow) {
    return insert<CaseDeliverable>("case_deliverables", r as unknown as Record<string, unknown>, "insertDeliverable");
  }
  async getDeliverable(id: string) {
    return row<CaseDeliverable>("select * from case_deliverables where id = ?", [id], "getDeliverable");
  }
  async deleteDeliverable(id: string) {
    await exec("delete from case_deliverables where id = ?", [id], "deleteDeliverable");
  }
  async insertCasePayment(r: { case_id: string; stage: CaseStage; amount_pkr: number }) {
    return insert<CasePayment>("case_payments", r, "insertCasePayment");
  }
  async updateCasePayment(id: string, patch: CasePaymentPatch) {
    const r = await update<CasePayment>("case_payments", "id", id, patch as Record<string, unknown>, "updateCasePayment");
    if (!r) fail(new Error("case payment not found"), "updateCasePayment");
    return r;
  }
  async insertDocument(r: NewDocumentRow) {
    return insert<CaseDocument>("case_documents", r as unknown as Record<string, unknown>, "insertDocument");
  }
  async getDocument(id: string) {
    return row<CaseDocument>("select * from case_documents where id = ?", [id], "getDocument");
  }
  async updateDocument(id: string, patch: { status?: DocStatus; admin_note?: string | null }) {
    return update<CaseDocument>("case_documents", "id", id, patch, "updateDocument");
  }
  async deleteDocument(id: string) {
    await exec("delete from case_documents where id = ?", [id], "deleteDocument");
  }
  async getCaseStats(): Promise<CaseStats> {
    const [c, p, d] = await Promise.all([
      rows<{ status: string; n: number }>("select status, count(*) as n from cases group by status", [], "caseStats.cases"),
      row<{ n: number }>("select count(*) as n from case_payments where status = 'under_review'", [], "caseStats.payments"),
      row<{ n: number }>("select count(*) as n from case_documents d join cases c on c.id = d.case_id where d.status = 'uploaded' and c.status = 'in_review'", [], "caseStats.docs"),
    ]);
    const byStatus: Record<string, number> = {};
    for (const r of c) byStatus[r.status] = r.n;
    return { byStatus, paymentsToVerify: p?.n ?? 0, docsToReview: d?.n ?? 0 };
  }

  // ── payments webhooks ──
  async getBookingIdByReference(reference: string) {
    return (await row<{ id: string }>("select id from bookings where reference = ?", [reference], "getBookingIdByReference"))?.id ?? null;
  }
  async recordPaymentEvent(r: NewPaymentEventRow) {
    try {
      await db().prepare("insert into payment_events (provider, event_id, booking_id, type, amount_pkr) values (?, ?, ?, ?, ?)").bind(...[r.provider, r.event_id, r.booking_id, r.type, r.amount_pkr].map(param)).run();
      return true;
    } catch (e) {
      if (isUnique(e)) return false;
      return fail(e, "recordPaymentEvent");
    }
  }

  // ── reports ──
  async getReport(): Promise<Report> {
    const [byCountry, byService, months] = await Promise.all([
      rows<{ name: string; count: number }>("select coalesce(c.name, '?') as name, count(*) as count from bookings b left join countries c on c.id = b.country_id group by coalesce(c.name, '?') order by count desc, name", [], "report.country"),
      rows<{ title: string; count: number }>("select coalesce(s.title, '?') as title, count(*) as count from bookings b left join services s on s.id = b.service_id group by coalesce(s.title, '?') order by count desc, title", [], "report.service"),
      rows<{ month: string; amountPkr: number; count: number }>("select substr(verified_at, 1, 7) as month, coalesce(sum(received_amount_pkr), 0) as amountPkr, count(*) as count from payments where status = 'verified' and verified_at is not null group by substr(verified_at, 1, 7) order by month desc", [], "report.months"),
    ]);
    return { byCountry, byService, verifiedByMonth: months };
  }
  async getStats(): Promise<Stats> {
    const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const [b, last30, p] = await Promise.all([
      rows<{ status: string; n: number }>("select status, count(*) as n from bookings group by status", [], "stats.bookings"),
      row<{ n: number }>("select count(*) as n from bookings where created_at >= ?", [cutoff], "stats.last30"),
      row<{ verified: number; pending: number }>("select coalesce(sum(case when status = 'verified' then coalesce(received_amount_pkr, 0) else 0 end), 0) as verified, coalesce(sum(case when status in ('awaiting', 'under_review') then amount_pkr else 0 end), 0) as pending from payments", [], "stats.payments"),
    ]);
    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const r of b) { byStatus[r.status] = r.n; total += r.n; }
    return { totalBookings: total, byStatus, verifiedRevenuePkr: p?.verified ?? 0, pendingRevenuePkr: p?.pending ?? 0, last30DaysBookings: last30?.n ?? 0 };
  }

  // ── admin users ──
  async createAdmin(r: { email: string; password_hash: string; role: Role }) {
    return insert<AdminUser>("admin_users", { email: r.email.toLowerCase(), password_hash: r.password_hash, role: r.role }, "createAdmin", "id, email, password_hash, role, is_active");
  }
  async getAdminByEmail(email: string) {
    return row<AdminUser>("select id, email, password_hash, role, is_active from admin_users where lower(email) = lower(?)", [email], "getAdminByEmail");
  }
  async setAdminPassword(id: string, passwordHash: string) {
    await exec("update admin_users set password_hash = ? where id = ?", [passwordHash, id], "setAdminPassword");
  }
  async recordAdminLogin(id: string) {
    await exec("update admin_users set last_login_at = ? where id = ?", [iso(), id], "recordAdminLogin");
  }
  async listAdmins() {
    return rows<AdminListRow>(`select ${ADMIN_LIST_COLS} from admin_users order by created_at`, [], "listAdmins");
  }
  async getAdminById(id: string) {
    return row<AdminListRow>(`select ${ADMIN_LIST_COLS} from admin_users where id = ?`, [id], "getAdminById");
  }
  async updateAdmin(id: string, patch: { role?: Role; is_active?: boolean }) {
    return update<AdminListRow>("admin_users", "id", id, patch, "updateAdmin", ADMIN_LIST_COLS);
  }

  // ── CMS ──
  async listFaqs(opts?: { publishedOnly?: boolean }) {
    return rows<Faq>(`select ${FAQ_COLS} from faqs ${opts?.publishedOnly ? "where is_published = 1" : ""} order by sort_order, created_at`, [], "listFaqs");
  }
  async saveFaq(r: { id?: string; question: string; answer: string; sort_order?: number; is_published?: boolean }) {
    const { id, ...fields } = r;
    return id ? update<Faq>("faqs", "id", id, fields, "saveFaq", FAQ_COLS) : insert<Faq>("faqs", fields, "saveFaq", FAQ_COLS);
  }
  async deleteFaq(id: string) {
    await exec("delete from faqs where id = ?", [id], "deleteFaq");
  }
  async listLandingPages() {
    return rows<import("../types").LandingPageRow>(`select ${LANDING_COLS} from landing_pages order by slug`, [], "listLandingPages");
  }
  async saveLandingPage(r: import("../types").LandingPageRow) {
    const { updated_at: _u, ...fields } = r;
    void _u;
    return upsert<import("../types").LandingPageRow>("landing_pages", "slug", { ...fields, updated_at: iso() }, "saveLandingPage", LANDING_COLS);
  }
  async deleteLandingPage(slug: string) {
    await exec("delete from landing_pages where slug = ?", [slug], "deleteLandingPage");
  }
  async listWizardQuestions(opts?: { activeOnly?: boolean }) {
    return rows<import("../types").WizardQuestion>(`select * from wizard_questions ${opts?.activeOnly ? "where is_active = 1" : ""} order by sort_order, created_at`, [], "listWizardQuestions");
  }
  async saveWizardQuestion(r: Omit<import("../types").WizardQuestion, "id"> & { id?: string }) {
    const { id, ...fields } = r;
    return id ? update<import("../types").WizardQuestion>("wizard_questions", "id", id, fields, "saveWizardQuestion") : insert<import("../types").WizardQuestion>("wizard_questions", fields, "saveWizardQuestion");
  }
  async deleteWizardQuestion(id: string) {
    await exec("delete from wizard_questions where id = ?", [id], "deleteWizardQuestion");
  }
  async listEmailTemplates() {
    return rows<import("../types").EmailTemplate>("select * from email_templates", [], "listEmailTemplates");
  }
  async saveEmailTemplate(key: import("../types").EmailTemplateKey, subject: string, body: string) {
    await upsert("email_templates", "key", { key, subject, body, updated_at: iso() }, "saveEmailTemplate", "key");
  }
  async listBlogPosts(opts?: { publishedOnly?: boolean; limit?: number }) {
    return rows<BlogPost>(`select * from blog_posts ${opts?.publishedOnly ? "where is_published = 1" : ""} order by published_at is null, published_at desc, created_at desc limit ?`, [opts?.limit ?? 200], "listBlogPosts");
  }
  async getBlogPost(key: { id?: string; slug?: string }, opts?: { publishedOnly?: boolean }) {
    return row<BlogPost>(`select * from blog_posts where ${key.id ? "id = ?" : "slug = ?"} ${opts?.publishedOnly ? "and is_published = 1" : ""}`, [key.id ?? key.slug ?? ""], "getBlogPost");
  }
  async saveBlogPost(r: { id?: string; slug: string; title: string; excerpt: string; body: string; meta_title: string | null; meta_description: string | null; is_published: boolean }) {
    const { id, ...fields } = r;
    const now = iso();
    try {
      if (id) {
        const cur = await this.getBlogPost({ id });
        const published_at = fields.is_published ? (cur?.is_published ? cur.published_at : now) : (cur?.published_at ?? null);
        return (await update<BlogPost>("blog_posts", "id", id, { ...fields, published_at }, "saveBlogPost"))!;
      }
      return await insert<BlogPost>("blog_posts", { ...fields, published_at: fields.is_published ? now : null }, "saveBlogPost");
    } catch (e) {
      if (e instanceof DbError && e.unique) throw new DuplicateReferenceError();
      throw e;
    }
  }
  async deleteBlogPost(id: string) {
    await exec("delete from blog_posts where id = ?", [id], "deleteBlogPost");
  }

  // ── notifications ──
  async addNotification(n: { client_id: string; case_id: string | null; title: string; body: string; link: string | null }) {
    await insert("client_notifications", n, "addNotification", "id");
  }
  async listNotifications(clientId: string, limit = 50) {
    return rows<import("../types").ClientNotification>("select * from client_notifications where client_id = ? order by created_at desc limit ?", [clientId, limit], "listNotifications");
  }
  async markNotificationsRead(clientId: string) {
    await exec("update client_notifications set read_at = ? where client_id = ? and read_at is null", [iso(), clientId], "markNotificationsRead");
  }

  // ── web chat ──
  async createChatThread(t: { token_hash: string; visitor_name: string; visitor_contact: string | null; landing: string | null }) {
    return insert<import("../types").ChatThread>("chat_threads", t, "createChatThread");
  }
  async getChatThreadByTokenHash(hash: string) {
    return row<import("../types").ChatThread>("select * from chat_threads where token_hash = ?", [hash], "getChatThreadByTokenHash");
  }
  async getChatThread(id: string) {
    return row<import("../types").ChatThread>("select * from chat_threads where id = ?", [id], "getChatThread");
  }
  async listChatThreads(limit = 100) {
    return rows<import("../types").ChatThread>("select * from chat_threads order by last_message_at desc limit ?", [limit], "listChatThreads");
  }
  async addChatMessage(threadId: string, sender: "visitor" | "team", body: string) {
    const ins = insertSql("chat_messages", { thread_id: threadId, sender, body });
    const upd = sender === "visitor"
      ? stmt("update chat_threads set last_message_at = ?, unread_admin = 1 where id = ?", [iso(), threadId])
      : stmt("update chat_threads set last_message_at = ? where id = ?", [iso(), threadId]);
    try {
      const res = await db().batch([stmt(ins.sql, ins.params), upd]);
      return hydrate<import("../types").ChatMessage>((res[0].results as Record<string, unknown>[])[0]);
    } catch (e) {
      return fail(e, "addChatMessage");
    }
  }
  async listChatMessages(threadId: string) {
    return rows<import("../types").ChatMessage>("select * from chat_messages where thread_id = ? order by created_at asc limit 500", [threadId], "listChatMessages");
  }
  async updateChatThread(id: string, patch: { status?: "open" | "closed"; unread_admin?: boolean }) {
    await update("chat_threads", "id", id, patch, "updateChatThread", "id");
  }

  // ── case messages & data requests ──
  async listCaseMessages(caseId: string, opts: { includeInternal: boolean }) {
    return rows<CaseMessage>(`select * from case_messages where case_id = ? ${opts.includeInternal ? "" : "and internal = 0"} order by created_at`, [caseId], "listCaseMessages");
  }
  async addCaseMessage(r: { case_id: string; sender: "client" | "staff"; sender_label: string; body: string; internal: boolean }) {
    return insert<CaseMessage>("case_messages", r, "addCaseMessage");
  }
  async insertDataRequest(r: { client_id: string; kind: "export" | "delete"; note: string | null }) {
    return insert<DataRequest>("data_requests", r, "insertDataRequest");
  }
  async listDataRequests(opts?: { status?: "open" | "done" | "rejected" }) {
    const data = await rows<DataRequest & { client_email: string | null }>(
      `select d.*, c.email as client_email from data_requests d left join clients c on c.id = d.client_id ${opts?.status ? "where d.status = ?" : ""} order by d.created_at desc limit 200`,
      opts?.status ? [opts.status] : [], "listDataRequests");
    return data.map((r) => ({ ...r, client_email: r.client_email ?? "" }));
  }
  async setDataRequestStatus(id: string, status: "done" | "rejected") {
    return update<DataRequest>("data_requests", "id", id, { status, handled_at: iso() }, "setDataRequestStatus");
  }

  // ── site settings ──
  async getSettings() {
    const data = await rows<{ key: string; value: string }>("select key, value from site_settings", [], "getSettings");
    const out: Record<string, unknown> = {};
    for (const r of data) {
      try { out[r.key] = JSON.parse(r.value); } catch { out[r.key] = r.value; }
    }
    return out;
  }
  async setSettings(values: Record<string, unknown>, updatedBy: string) {
    const entries = Object.entries(values);
    if (entries.length === 0) return;
    const now = iso();
    try {
      await db().batch(entries.map(([key, value]) => stmt(
        "insert into site_settings (key, value, updated_at, updated_by) values (?, ?, ?, ?) on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by",
        [key, JSON.stringify(value), now, updatedBy])));
    } catch (e) {
      fail(e, "setSettings");
    }
  }

  // ── shop orders ──
  async insertOrder(r: import("./types").NewOrderRow) {
    try {
      return await insert<import("../types").Order>("orders", r as unknown as Record<string, unknown>, "insertOrder");
    } catch (e) {
      if (e instanceof DbError && e.unique) throw new DuplicateReferenceError();
      throw e;
    }
  }
  async getOrderByReference(reference: string) {
    return row<import("../types").Order>("select * from orders where reference = ?", [reference], "getOrderByReference");
  }
  async getOrderByTracker(tracker: string) {
    return row<import("../types").Order>("select * from orders where tracker = ?", [tracker], "getOrderByTracker");
  }
  async updateOrder(id: string, patch: import("./types").OrderPatch) {
    return update<import("../types").Order>("orders", "id", id, { ...patch, updated_at: iso() }, "updateOrder");
  }
  async listOrders(o: { limit: number; offset: number }) {
    const [data, total] = await Promise.all([
      rows<import("../types").Order>("select * from orders order by created_at desc limit ? offset ?", [o.limit, o.offset], "listOrders"),
      row<{ n: number }>("select count(*) as n from orders", [], "listOrders.count"),
    ]);
    return { rows: data, total: total?.n ?? 0 };
  }

  // ── rate limiting ──
  async hitRateLimit(key: string, limit: number, windowSeconds: number) {
    const now = iso();
    const threshold = new Date(Date.now() - windowSeconds * 1000).toISOString();
    try {
      const r = await row<{ count: number }>(
        "insert into rate_limits (key, window_start, count) values (?, ?, 1) on conflict (key) do update set window_start = case when window_start < ? then ? else window_start end, count = case when window_start < ? then 1 else count + 1 end returning count",
        [key, now, threshold, now, threshold], "hitRateLimit");
      return (r?.count ?? 0) <= limit;
    } catch (e) {
      // Fail closed on abuse-sensitive paths: if the limiter is down, deny.
      console.error("[d1] hitRateLimit:", e instanceof Error ? e.message : e);
      return false;
    }
  }
}
