// Serves shop photos through the app so shops that block outside embedding still show.
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!(await isAuthed(req))) return new Response("Sign in first.", { status: 401 });
  const u = new URL(req.url).searchParams.get("u") || "";
  let target;
  try { target = new URL(u); } catch { return new Response("Bad link", { status: 400 }); }
  if (!/^https?:$/.test(target.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(target.hostname)) return new Response("Bad link", { status: 400 });
  const res = await fetch(target, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0", accept: "image/*" } }).catch(() => null);
  const type = res?.headers.get("content-type") || "";
  if (!res?.ok || !type.startsWith("image/")) return new Response("No image", { status: 404 });
  return new Response(res.body, { headers: { "content-type": type, "cache-control": "private, max-age=604800" } });
}
