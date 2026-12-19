import { readFileSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type { D1DatabaseLike, D1StatementLike } from "@/lib/repo/d1";

/** A D1-shaped wrapper around an in-memory SQLite database (same engine as D1), loaded with the real migrations. */
export function sqliteD1(opts: { seed?: boolean } = {}): D1DatabaseLike {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  const dir = path.resolve(import.meta.dirname, "../../d1/migrations");
  db.exec(readFileSync(path.join(dir, "0001_schema.sql"), "utf8"));
  if (opts.seed !== false) db.exec(readFileSync(path.join(dir, "0002_seed.sql"), "utf8"));

  const exec = (sql: string, params: unknown[]) => {
    const st = db.prepare(sql);
    if (st.reader) return { results: st.all(...params) as unknown[], meta: { changes: 0 } };
    const r = st.run(...params);
    return { results: [] as unknown[], meta: { changes: r.changes } };
  };
  const make = (sql: string, params: unknown[] = []): D1StatementLike => ({
    bind: (...v: unknown[]) => make(sql, v),
    all: async <T>() => exec(sql, params) as { results: T[] },
    run: async () => exec(sql, params),
    // used only by the batch wrapper below
    ...({ __exec: () => exec(sql, params) } as object),
  });
  return {
    prepare: (sql: string) => make(sql),
    batch: async (stmts: D1StatementLike[]) => {
      const run = db.transaction(() => stmts.map((s) => (s as unknown as { __exec: () => ReturnType<typeof exec> }).__exec()));
      return run();
    },
  };
}
