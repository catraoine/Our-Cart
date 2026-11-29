import { NextResponse } from "next/server";
import { AUTH_COOKIE, NAME_COOKIE, checkPasscode, tokenFor, cleanName } from "@/lib/auth";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  if (!checkPasscode(body.passcode)) return NextResponse.json({ error: "That passcode isn't right." }, { status: 401 });
  const name = cleanName(body.name);
  if (!name) return NextResponse.json({ error: "Add your name so your partner can see your picks." }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  const opts = { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 };
  res.cookies.set(AUTH_COOKIE, tokenFor(process.env.CART_PASSCODE), opts);
  res.cookies.set(NAME_COOKIE, name, opts);
  return res;
}
