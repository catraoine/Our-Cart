import { NextResponse } from "next/server";
import { isAuthed, viewerName } from "@/lib/auth";
import { ensureDb, sql, rowToItem } from "@/lib/db";

export const dynamic = "force-dynamic";

const num = (v) => { const n = parseFloat(String(v ?? "").replace(/,/g, "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) && n > 0 ? n : null; };
const txt = (v, n = 200) => String(v ?? "").trim().slice(0, n);

export async function PATCH(req, { params }) {
  if (!(await isAuthed(req))) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const id = Number((await params).id);
  const body = await req.json().catch(() => ({}));
  const me = await viewerName();
  await ensureDb();
  const q = sql();
  let rows;
  if (body.action === "like") {
    rows = body.on
      ? await q`UPDATE items SET likes = array_append(array_remove(likes, ${me}), ${me}) WHERE id = ${id} RETURNING *`
      : await q`UPDATE items SET likes = array_remove(likes, ${me}) WHERE id = ${id} RETURNING *`;
  } else if (body.action === "bought") {
    rows = await q`UPDATE items SET bought = ${!!body.on}, bought_by = ${body.on ? me : ""} WHERE id = ${id} RETURNING *`;
  } else if (body.action === "edit") {
    const url = /^https?:\/\//i.test(body.url || "") ? txt(body.url, 2000) : "";
    const image = /^(https?:\/\/|\/seed\/)/i.test(body.imageUrl || "") ? txt(body.imageUrl, 2000) : null;
    rows = await q`UPDATE items SET url = ${url}, title = ${txt(body.title) || "Untitled"}, brand = ${txt(body.brand, 80)},
      price = ${num(body.price)}, size = ${txt(body.size, 40)}, note = ${txt(body.note, 1000)}, image_url = ${image}
      WHERE id = ${id} RETURNING *`;
  } else {
    return NextResponse.json({ error: "Unknown change." }, { status: 400 });
  }
  if (!rows.length) return NextResponse.json({ error: "That piece was removed." }, { status: 404 });
  return NextResponse.json({ item: rowToItem(rows[0]) });
}

export async function DELETE(req, { params }) {
  if (!(await isAuthed(req))) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  await ensureDb();
  await sql()`DELETE FROM items WHERE id = ${Number((await params).id)}`;
  return NextResponse.json({ ok: true });
}
