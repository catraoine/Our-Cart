// Reads a product page and pulls out its name, brand, photo and price.
// Works from the page's own sharing tags (Open Graph) and product data (JSON-LD),
// which almost every shop publishes so links look good when shared.

const SYMBOLS = { CAD: "CA$", USD: "$", EUR: "€", GBP: "£", AUD: "A$", NZD: "NZ$", CHF: "CHF ", SEK: "kr ", DKK: "kr ", JPY: "¥" };

export function currencySymbol(code) {
  if (!code) return null;
  const c = String(code).trim().toUpperCase();
  return SYMBOLS[c] || (c.length === 3 ? c + " " : code);
}

const decode = (s) =>
  String(s ?? "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/\s+/g, " ").trim();

export function extractUrl(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[),.]+$/, "") : null;
}

export function storeOf(url) {
  try {
    const host = new URL(url).hostname.replace(/^(www\d?|m|shop|store|us|uk|ca)\./, "");
    const parts = host.split(".");
    const name = parts.length > 2 && parts[parts.length - 2].length <= 3 ? parts[parts.length - 3] : parts[parts.length - 2] || host;
    return name.charAt(0).toUpperCase() + name.slice(1);
  } catch { return ""; }
}

export function titleFromUrl(url) {
  try {
    const segs = new URL(url).pathname.split("/").map((s) => decodeURIComponent(s).replace(/\.(html?|php|aspx?)$/i, ""))
      .filter((s) => /[a-z]/i.test(s) && /[-_ ]/.test(s) && !/^[A-Z0-9]{8,}$/.test(s));
    let best = segs.sort((a, b) => b.length - a.length)[0];
    if (!best) return "";
    best = best.replace(/[-_+]+/g, " ").replace(/\b[a-z0-9]*\d[a-z0-9]{5,}\b/gi, "").replace(/\s+/g, " ").trim();
    return best.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 140);
  } catch { return ""; }
}

function metaTags(html) {
  const out = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const key = (tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i) || [])[1];
    const val = (tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i) || [])[1];
    if (key && val != null && !(key.toLowerCase() in out)) out[key.toLowerCase()] = decode(val);
  }
  return out;
}

function* walk(node) {
  if (Array.isArray(node)) { for (const n of node) yield* walk(n); return; }
  if (!node || typeof node !== "object") return;
  yield node;
  if (node["@graph"]) yield* walk(node["@graph"]);
  if (node.hasVariant) yield* walk(node.hasVariant);
  if (node.mainEntity) yield* walk(node.mainEntity);
}

const isType = (n, t) => [].concat(n["@type"] || []).some((x) => String(x).toLowerCase() === t);

function jsonLdProduct(html) {
  let group = null, product = null;
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(m[1].trim()); } catch { continue; }
    for (const n of walk(data)) {
      if (!group && isType(n, "productgroup")) group = n;
      if (!product && isType(n, "product")) product = n;
    }
  }
  if (!product && !group) return null;
  const p = product || group;
  const offersRaw = p.offers || group?.offers;
  const offer = [].concat(offersRaw || [])[0] || {};
  const price = offer.price ?? offer.lowPrice ?? offer.priceSpecification?.price;
  const currency = offer.priceCurrency ?? offer.priceSpecification?.priceCurrency;
  let image = p.image || group?.image;
  image = [].concat(image || [])[0];
  if (image && typeof image === "object") image = image.url || image.contentUrl;
  const brand = p.brand?.name || group?.brand?.name || (typeof p.brand === "string" ? p.brand : "");
  return {
    name: decode(group?.name && product?.name?.includes("|") ? product.name.replace(/\s*\|\s*/, ", ") : (product?.name || group?.name || "")),
    brand: decode(brand), image, price, currency,
  };
}

function absolute(u, base) {
  if (!u) return null;
  try { return new URL(String(u).startsWith("//") ? "https:" + u : u, base).toString(); } catch { return null; }
}

function parsePrice(v) {
  if (v == null || v === "") return null;
  const s = String(v).replace(/\s/g, "");
  const norm = /,\d{2}$/.test(s) && !/\.\d{2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  const n = parseFloat(norm.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

export function parseProductHtml(html, url) {
  const meta = metaTags(html);
  const ld = jsonLdProduct(html) || {};
  const store = meta["og:site_name"] || storeOf(url);
  let title = ld.name || meta["og:title"] || meta["twitter:title"] || decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
  // Strip " | Store" and a leading "Brand - " that shops put in share titles.
  title = title.replace(/\s*[|–—]\s*[^|–—]{2,40}$/, "").trim();
  const brand = ld.brand || meta["product:brand"] || meta["og:brand"] || "";
  if (brand && title.toLowerCase().startsWith(brand.toLowerCase() + " - ")) title = title.slice(brand.length + 3);
  const price = parsePrice(ld.price ?? meta["product:price:amount"] ?? meta["og:price:amount"] ?? meta["price"]);
  const currencyCode = ld.currency || meta["product:price:currency"] || meta["og:price:currency"] || meta["pricecurrency"];
  const image = absolute(ld.image || meta["og:image:secure_url"] || meta["og:image"] || meta["twitter:image"], url);
  return {
    title: title || titleFromUrl(url) || store || "Untitled",
    brand, store, price,
    currency: currencySymbol(currencyCode) || "$",
    image_url: image && /^https?:\/\//.test(image) ? image : null,
  };
}

export async function fetchProduct(url) {
  const fallback = { title: titleFromUrl(url) || storeOf(url) || "Untitled", brand: "", store: storeOf(url), price: null, currency: "$", image_url: null };
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(9000),
      headers: {
        "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-CA,en;q=0.9",
      },
    });
    if (!res.ok) return { ...fallback, fetched: false };
    const html = (await res.text()).slice(0, 1_500_000);
    return { ...parseProductHtml(html, res.url || url), fetched: true };
  } catch {
    return { ...fallback, fetched: false };
  }
}
