import { neon } from "@neondatabase/serverless";
import seed from "../data/seed.json" with { type: "json" };

let sqlClient;
export const setSqlForTests = (fn) => { sqlClient = fn; };
export function sql() {
  if (!sqlClient) {
    const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("No database is connected. In Netlify, open Extensions → Neon and add a database to this site.");
    sqlClient = neon(url);
  }
  return sqlClient;
}

let ready;
export function ensureDb() {
  if (!ready) ready = (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS items (
      id SERIAL PRIMARY KEY,
      url TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      brand TEXT NOT NULL DEFAULT '',
      store TEXT NOT NULL DEFAULT '',
      price NUMERIC(10,2),
      was_price NUMERIC(10,2),
      currency TEXT NOT NULL DEFAULT '$',
      size TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      image_url TEXT,
      added_by TEXT NOT NULL DEFAULT '',
      likes TEXT[] NOT NULL DEFAULT '{}',
      bought BOOLEAN NOT NULL DEFAULT false,
      bought_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    await q`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`;
    const done = await q`SELECT value FROM meta WHERE key = 'seeded'`;
    if (!done.length) {
      const col = (k) => seed.map((s) => s[k] ?? null);
      await q`INSERT INTO items (url, title, brand, store, price, was_price, currency, size, details, note, image_url, created_at)
        SELECT * FROM unnest(${col("url")}::text[], ${col("title")}::text[], ${col("brand")}::text[], ${col("store")}::text[],
          ${col("price")}::numeric[], ${col("was_price")}::numeric[], ${col("currency")}::text[], ${col("size")}::text[],
          ${col("details")}::text[], ${col("note")}::text[], ${col("image_url")}::text[],
          ${seed.map((s) => new Date(s.created_at).toISOString())}::timestamptz[])`;
      await q`INSERT INTO meta (key, value) VALUES ('seeded', ${new Date().toISOString()})`;
    }
  })().catch((e) => { ready = undefined; throw e; });
  return ready;
}

export function rowToItem(r) {
  return {
    id: r.id, url: r.url, title: r.title, brand: r.brand, store: r.store,
    price: r.price == null ? null : Number(r.price),
    wasPrice: r.was_price == null ? null : Number(r.was_price),
    currency: r.currency, size: r.size, details: r.details, note: r.note,
    imageUrl: r.image_url, addedBy: r.added_by, likes: r.likes || [],
    bought: r.bought, boughtBy: r.bought_by, createdAt: new Date(r.created_at).getTime(),
  };
}

export async function listItems() {
  await ensureDb();
  const rows = await sql()`SELECT * FROM items ORDER BY created_at DESC, id DESC`;
  return rows.map(rowToItem);
}

export async function insertItem(it) {
  await ensureDb();
  const [r] = await sql()`INSERT INTO items (url, title, brand, store, price, currency, note, image_url, added_by, likes)
    VALUES (${it.url}, ${it.title}, ${it.brand || ""}, ${it.store || ""}, ${it.price}, ${it.currency || "$"}, ${it.note || ""}, ${it.image_url}, ${it.added_by || ""}, ${it.added_by ? [it.added_by] : []})
    RETURNING *`;
  return rowToItem(r);
}
