import { hashPassword } from "./auth";
import type { Repo } from "./repo";
import type { AdminUser } from "./types";

async function sameSecret(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const ax = new Uint8Array(x);
  const by = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < ax.length; i++) diff |= ax[i] ^ by[i];
  return diff === 0;
}

/**
 * First-run admin creation without a command line. Works ONLY while there are no admin accounts at all and the two
 * secrets ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD (min 12 characters) are set in Cloudflare. Signing in once with
 * exactly those credentials creates the first admin. Once any admin exists this does nothing, so the secrets can then be deleted.
 */
export async function tryBootstrapAdmin(repo: Repo, email: string, password: string): Promise<AdminUser | null> {
  const wantEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const wantPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  if (!wantEmail || !wantPassword || wantPassword.length < 12) return null;
  if (email.trim().toLowerCase() !== wantEmail) return null;
  if (!(await sameSecret(password, wantPassword))) return null;
  if ((await repo.listAdmins()).length > 0) return null;
  return repo.createAdmin({ email: wantEmail, password_hash: await hashPassword(password), role: "admin" });
}
