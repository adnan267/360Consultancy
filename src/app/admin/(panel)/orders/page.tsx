import Link from "next/link";
import { redirect } from "next/navigation";
import { pkt } from "@/components/admin";
import { Card, Notice } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { safepayConfig } from "@/lib/env";
import { formatPkr } from "@/lib/pricing";
import { getRepo, isDatabaseConfigured } from "@/lib/repo";
import { can } from "@/lib/status";

export const dynamic = "force-dynamic";
const PAGE = 25;
const TONE: Record<string, string> = { paid: "bg-emerald-100 text-emerald-800", pending: "bg-amber-100 text-amber-800", failed: "bg-red-100 text-red-800", cancelled: "bg-slate-100 text-slate-700", refunded: "bg-violet-100 text-violet-800" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!can(session.role, "payment:verify")) return <Notice tone="error">You do not have permission to view orders.</Notice>;
  if (!isDatabaseConfigured()) return <Notice tone="warn">Database not configured.</Notice>;
  const page = Math.max(1, Math.min(1000, Number((await searchParams).page) || 1));
  const { rows, total } = await getRepo().listOrders({ limit: PAGE, offset: (page - 1) * PAGE });
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const cfg = safepayConfig();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">Online orders</h1>
      <p className="text-sm text-muted">Cart checkouts paid through Safepay{cfg ? ` (${cfg.env} mode)` : " — Safepay keys are not configured"}. A payment is marked paid only after Safepay confirms it server-to-server. Refunds are issued from the Safepay dashboard.</p>
      <Card className="overflow-x-auto">
        {rows.length ? (
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="py-2">Date (PKT)</th><th>Reference</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Safepay</th></tr></thead>
            <tbody className="divide-y divide-line align-top">{rows.map((o) => (
              <tr key={o.id}>
                <td className="py-3 text-muted">{pkt(o.created_at)}</td>
                <td className="font-mono text-xs">{o.reference}</td>
                <td>{o.full_name}<br /><a className="text-navy-700 hover:underline" href={`mailto:${o.email}`}>{o.email}</a><br /><span className="text-xs text-muted">{o.phone} · {o.city}</span>{o.notes && <p className="mt-1 max-w-xs text-xs text-muted">“{o.notes}”</p>}</td>
                <td className="text-xs">{o.items.map((i) => i.title).join(", ")}</td>
                <td className="font-semibold">{formatPkr(o.total_pkr)}</td>
                <td><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TONE[o.status] ?? ""}`}>{o.status}</span>{o.paid_at && <p className="mt-1 text-xs text-muted">{pkt(o.paid_at)}</p>}</td>
                <td className="max-w-[12rem] break-all text-xs text-muted">{o.provider_env}{o.provider_ref ? ` · ${o.provider_ref}` : ""}<br />{o.tracker ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="text-muted">No orders yet.</p>}
      </Card>
      {pages > 1 && (
        <nav className="flex gap-3 text-sm">
          {page > 1 && <Link className="font-semibold text-navy-700 hover:underline" href={`/admin/orders?page=${page - 1}`}>← Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="font-semibold text-navy-700 hover:underline" href={`/admin/orders?page=${page + 1}`}>Older →</Link>}
        </nav>
      )}
    </div>
  );
}
