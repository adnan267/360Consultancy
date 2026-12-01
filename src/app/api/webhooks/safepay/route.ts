import { safepayConfig } from "@/lib/env";
import { applySafepayWebhook } from "@/lib/orders";
import { trackerFromWebhook } from "@/lib/payments/safepay";
import { isDatabaseConfigured } from "@/lib/repo";
import { json, jsonError } from "@/lib/security";

/**
 * Safepay → us. The body is used only to find the tracker; the payment outcome is then fetched
 * from Safepay's authenticated reporter API, so a forged webhook cannot mark an order paid.
 */
export async function POST(req: Request) {
  if (!safepayConfig()) return jsonError(404, "Not found");
  if (!isDatabaseConfigured()) return jsonError(503, "Unavailable");
  const raw = await req.text();
  if (raw.length > 64_000) return jsonError(413, "Payload too large");
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return jsonError(400, "Bad request"); }
  const tracker = trackerFromWebhook(body);
  if (!tracker) return json({ ok: true, outcome: "ignored" });
  try {
    return json({ ok: true, outcome: await applySafepayWebhook(tracker) });
  } catch (e) {
    console.error("[webhook/safepay]", e);
    return jsonError(500, "Processing failed"); // Safepay retries; handling is idempotent
  }
}
