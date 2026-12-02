import { NextResponse } from "next/server";
import { isAuthed, viewerName, cleanName } from "@/lib/auth";
import { listItems } from "@/lib/db";
import { addFromRequest } from "@/lib/add";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET(req) {
  if (!(await isAuthed(req))) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  try {
    return NextResponse.json({ items: await listItems() });
  } catch (e) {
    console.error("GET /api/items failed", e);
    return NextResponse.json({ error: e?.message || String(e) }, { status: 500 });
  }
}

export async function POST(req) {
  if (!(await isAuthed(req))) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    const out = await addFromRequest(body, cleanName(body.who) || (await viewerName()));
    return NextResponse.json(out, { status: out.error ? 400 : 200 });
  } catch (e) {
    console.error("POST /api/items failed", e);
    return NextResponse.json({ error: e?.message || String(e) }, { status: 500 });
  }
}
