import { NextResponse } from "next/server";
import { ensureDb, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

// Plain status check. Shows only yes/no facts, never secrets.
export async function GET() {
  const out = {
    passcodeSet: !!process.env.CART_PASSCODE,
    databaseUrlSet: !!(process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL),
    databaseUrlName: ["NETLIFY_DATABASE_URL", "DATABASE_URL", "POSTGRES_URL"].find((k) => process.env[k]) || null,
    databaseConnects: false,
    items: null,
    error: null,
  };
  try {
    await ensureDb();
    const rows = await sql()`SELECT count(*)::int AS n FROM items`;
    out.databaseConnects = true;
    out.items = rows[0]?.n ?? 0;
  } catch (e) {
    out.error = e?.message || String(e);
  }
  return NextResponse.json(out, { status: out.error ? 500 : 200 });
}
