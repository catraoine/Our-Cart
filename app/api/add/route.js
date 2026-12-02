// The iPhone Share-sheet Shortcut posts here: { url | text, key, who }.
// It answers in plain text so the Shortcut can show it as a notification.
import { checkPasscode, cleanName } from "@/lib/auth";
import { addFromRequest } from "@/lib/add";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const reply = (text, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function POST(req) {
  const type = req.headers.get("content-type") || "";
  let body = {};
  if (type.includes("json")) body = await req.json().catch(() => ({}));
  else { const f = await req.formData().catch(() => null); if (f) body = Object.fromEntries(f.entries()); }
  if (!checkPasscode(body.key || req.headers.get("x-cart-key"))) return reply("Wrong passcode. Check the Shortcut's key.", 401);
  let out;
  try { out = await addFromRequest(body, cleanName(body.who)); }
  catch (e) { console.error("POST /api/add failed", e); return reply("Our Cart couldn't save it: " + (e?.message || e), 500); }
  if (out.error) return reply(out.error, 400);
  const it = out.item;
  const price = it.price != null ? ` · ${it.currency}${it.price}` : "";
  return reply(`Added to Our Cart: ${it.brand ? it.brand + " " : ""}${it.title}${price}`);
}
