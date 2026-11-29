import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "oc_auth";
export const NAME_COOKIE = "oc_who";

function passcode() {
  const p = process.env.CART_PASSCODE;
  if (!p) throw new Error("CART_PASSCODE is not set. Add it under Site configuration → Environment variables.");
  return p;
}

export const tokenFor = (code) => createHmac("sha256", code).update("our-cart-v1").digest("hex");

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export const checkPasscode = (code) => same(String(code || "").trim(), passcode());

export async function isAuthed(req) {
  const key = req?.headers?.get("x-cart-key");
  if (key && checkPasscode(key)) return true;
  const jar = await cookies();
  const t = jar.get(AUTH_COOKIE)?.value;
  return !!t && same(t, tokenFor(passcode()));
}

export async function viewerName() {
  const jar = await cookies();
  return (jar.get(NAME_COOKIE)?.value || "").slice(0, 40);
}

export const cleanName = (n) => String(n || "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 40);
