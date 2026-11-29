import { insertItem } from "./db.js";
import { fetchProduct, extractUrl } from "./scrape.js";

const cleanText = (s, n = 200) => String(s || "").trim().slice(0, n);

export async function addFromRequest(body, who) {
  const url = extractUrl(body.url || body.text || "");
  if (!url) return { error: "No link found. Share or paste a product page link." };
  const p = await fetchProduct(url);
  const item = await insertItem({
    url,
    title: cleanText(body.title) || p.title,
    brand: p.brand, store: p.store, price: p.price, currency: p.currency,
    image_url: p.image_url, note: cleanText(body.note, 1000), added_by: who,
  });
  return { item, fetched: p.fetched };
}
