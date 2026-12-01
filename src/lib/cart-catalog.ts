import type { CartService } from "@/components/Checkout";
import { getPublicServices } from "./catalog";
import { isPurchasable } from "./orders";

/** Services that can be bought online, trimmed to what the cart UI needs. */
export async function getCartServices(): Promise<CartService[]> {
  return (await getPublicServices()).filter(isPurchasable).map((s) => ({ slug: s.slug, title: s.title, summary: s.summary, fee_pkr: s.fee_pkr, duration_minutes: s.duration_minutes }));
}
