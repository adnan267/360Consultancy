import { createCheckoutOrder } from "@/lib/orders";
import { bodyErrorResponse, clientIp, isSameOrigin, json, jsonError, readJson } from "@/lib/security";

/** Cart → order → Safepay hosted checkout URL. Prices are taken from the database, never from the browser. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  let body: unknown;
  try {
    body = await readJson(req, 8_000);
  } catch (e) {
    return bodyErrorResponse(e) ?? jsonError(400, "Bad request");
  }
  try {
    const r = await createCheckoutOrder(body, { ip: clientIp(req) });
    if (!r.ok) return json({ ok: false, error: r.error, fields: r.fields }, r.status);
    return json({ ok: true, reference: r.reference, url: r.url }, 201);
  } catch (e) {
    console.error("[POST /api/checkout]", e);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
