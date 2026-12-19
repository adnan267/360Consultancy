import { getCloudflareContext } from "@opennextjs/cloudflare";
import { devMemoryEnabled } from "./repo";

/** Private document storage. Files are only ever served through authenticated API routes. */
export interface FileStorage {
  put(path: string, bytes: Uint8Array, mime: string): Promise<void>;
  get(path: string): Promise<Uint8Array | null>;
  remove(path: string): Promise<void>;
}

/** The slice of the Cloudflare R2 bucket binding that we use. */
export interface R2BucketLike {
  put(key: string, value: Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  delete(key: string): Promise<void>;
}

let testBucket: R2BucketLike | null = null;
/** Tests inject an in-memory bucket here. */
export function setBucketForTests(b: R2BucketLike | null) {
  testBucket = b;
}
function bucket(): R2BucketLike | null {
  if (testBucket) return testBucket;
  try {
    return ((getCloudflareContext().env as unknown as { DOCS?: R2BucketLike }).DOCS) ?? null;
  } catch {
    return null; // not running on Cloudflare
  }
}

/** Case documents live in a private Cloudflare R2 bucket (binding `DOCS`); there is no public URL for it. */
class R2Storage implements FileStorage {
  private b(): R2BucketLike {
    const b = bucket();
    if (!b) throw new Error("Storage is not configured");
    return b;
  }
  async put(path: string, bytes: Uint8Array, mime: string) {
    try {
      await this.b().put(path, bytes, { httpMetadata: { contentType: mime } });
    } catch (e) {
      console.error("[storage] put", e instanceof Error ? e.message : e);
      throw new Error("Storage error");
    }
  }
  async get(path: string) {
    try {
      const obj = await this.b().get(path);
      return obj ? new Uint8Array(await obj.arrayBuffer()) : null;
    } catch (e) {
      console.error("[storage] get", e instanceof Error ? e.message : e);
      return null;
    }
  }
  async remove(path: string) {
    try {
      await this.b().delete(path);
    } catch (e) {
      console.error("[storage] remove", e instanceof Error ? e.message : e);
    }
  }
}

export class MemoryStorage implements FileStorage {
  files = new Map<string, { bytes: Uint8Array; mime: string }>();
  async put(path: string, bytes: Uint8Array, mime: string) {
    this.files.set(path, { bytes, mime });
  }
  async get(path: string) {
    return this.files.get(path)?.bytes ?? null;
  }
  async remove(path: string) {
    this.files.delete(path);
  }
}

let override: FileStorage | null = null;
let real: FileStorage | null = null;
const gs = globalThis as unknown as { __devStore?: MemoryStorage };
export function setStorageForTests(s: FileStorage | null) {
  override = s;
}
export function isStorageConfigured() {
  return override !== null || devMemoryEnabled() || bucket() !== null;
}
export function getStorage(): FileStorage {
  if (override) return override;
  if (devMemoryEnabled()) return (gs.__devStore ??= new MemoryStorage());
  if (!bucket()) throw new Error("Storage is not configured");
  return (real ??= new R2Storage());
}
