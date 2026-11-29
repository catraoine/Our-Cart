import { neon } from "@neondatabase/serverless";
import seed from "../data/seed.json" with { type: "json" };

let sqlClient;
export function sql() {
  if (!sqlClient) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Add a Neon database to the Vercel project.");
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
      for (const s of seed) {
        await q`INSERT INTO items (url, title, brand, store, price, was_price, currency, size, details, note, image_url, created_at)
          VALUES (${s.url}, ${s.title}, ${s.brand}, ${s.store}, ${s.price}, ${s.was_price}, ${s.currency}, ${s.size}, ${s.details}, ${s.note}, ${s.image_url}, ${new Date(s.created_at).toISOString()})`;
      }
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
