import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProductHtml, extractUrl } from "./scrape.js";

const smallable = `<html><head><title>Búho - Ribbed Sweater - Terracotta | Smallable</title>
<meta property="og:title" content="Búho - Ribbed Sweater - Terracotta | Smallable">
<meta property="og:image" content="https://www.smallable.com/staticv3.smallable.com/nsml/gs_81383-2000x2739q80/ribbed-sweater.webp">
<script type="application/ld+json">[{"@context":"https://schema.org","@type":"ProductGroup","name":"Ribbed Sweater","brand":{"@type":"Brand","name":"Búho"},"hasVariant":[{"@type":"Product","name":"Ribbed Sweater | Terracotta","image":"//staticv3.smallable.com/nsml/gs_81383-2000x2739q80/ribbed-sweater.webp","brand":{"@type":"Brand","name":"Búho"},"offers":{"@type":"Offer","priceCurrency":"CAD","price":"63"}}]}]</script>
</head></html>`;

test("reads Smallable product data", () => {
  const p = parseProductHtml(smallable, "https://www.smallable.com/en/product/ribbed-sweater-terracotta-buho-361796");
  assert.equal(p.title, "Ribbed Sweater, Terracotta");
  assert.equal(p.brand, "Búho");
  assert.equal(p.price, 63);
  assert.equal(p.currency, "CA$");
  assert.equal(p.image_url, "https://staticv3.smallable.com/nsml/gs_81383-2000x2739q80/ribbed-sweater.webp");
});

test("falls back to Open Graph tags", () => {
  const html = `<meta property="og:title" content="Linen Dress | Shop"><meta property="og:image" content="/img/a.jpg"><meta property="product:price:amount" content="1.299,00"><meta property="product:price:currency" content="EUR">`;
  const p = parseProductHtml(html, "https://shop.example.com/p/linen-dress");
  assert.equal(p.title, "Linen Dress");
  assert.equal(p.price, 1299);
  assert.equal(p.currency, "€");
  assert.equal(p.image_url, "https://shop.example.com/img/a.jpg");
});

test("finds a link inside shared text", () => {
  assert.equal(extractUrl("Look at this! https://x.com/a-b?c=1."), "https://x.com/a-b?c=1");
});
