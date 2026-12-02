"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const FILTERS = [["all", "All"], ["tobuy", "To buy"], ["both", "We both love"], ["mine", "My picks"], ["bought", "Bought"]];
const COLORS = ["#7A5C3E", "#3E5C7A", "#7A3E5C", "#3E7A5C", "#5C3E7A", "#7A6A3E"];

const money = (n, c) => (c || "$") + Number(n).toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const imgSrc = (u) => !u ? null : u.startsWith("/seed/") ? u : /^https?:\/\//.test(u) ? "/api/img?u=" + encodeURIComponent(u) : null;
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : null);
const colorFor = (name) => COLORS[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const first = (n) => String(n || "Someone").split(" ")[0];

function Avatar({ name }) {
  return <span className="av" style={{ background: colorFor(name) }} title={name}>{(name || "?").charAt(0).toUpperCase()}</span>;
}

function Heart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function Price({ it }) {
  if (it.price == null) return null;
  const sale = it.wasPrice != null && it.wasPrice > it.price;
  return (
    <div className="price">
      <span className={sale ? "now" : ""}>{money(it.price, it.currency)}</span>
      {sale && <s aria-label="was">{money(it.wasPrice, it.currency)}</s>}
    </div>
  );
}

function Tile({ it, big, children }) {
  const [broken, setBroken] = useState(false);
  const src = imgSrc(it.imageUrl);
  return (
    <div className="tile">
      <span className="mono">{(it.brand || it.store || it.title || "?").charAt(0)}</span>
      {src && !broken && <img src={src} alt="" loading={big ? "eager" : "lazy"} onError={() => setBroken(true)} />}
      {it.bought ? <span className="flag sold">Bought</span> : it.likes.length >= 2 ? <span className="flag">Both love</span> : null}
      {children}
    </div>
  );
}

export default function Cart({ me }) {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState("all");
  const [status, setStatus] = useState("");
  const [sheet, setSheet] = useState(null); // {mode:'detail'|'form', id?}
  const [toast, setToast] = useState("");
  const toastTimer = useRef();

  const say = (m) => { setToast(m); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2400); };

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/items", { cache: "no-store" });
      if (r.status === 401) { location.href = "/login"; return; }
      const text = await r.text();
      let j = null; try { j = JSON.parse(text); } catch {}
      if (!r.ok || !j || !Array.isArray(j.items)) {
        setStatus("The cart's server said: " + ((j && j.error) || ("error " + r.status)) + " (open /api/health for details)");
        return;
      }
      setItems(j.items); setStatus("");
    } catch { setStatus("Can't reach the cart right now. Check your connection."); }
  }, []);

  useEffect(() => {
    try { const f = localStorage.getItem("oc-filter"); if (f) setFilter(f); } catch {}
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 20000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [load]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setSheet(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const list = items || [];
  const matches = (it, f) => f === "all" ? true : f === "tobuy" ? !it.bought : f === "bought" ? it.bought
    : f === "both" ? it.likes.length >= 2 : f === "mine" ? it.addedBy === me : true;
  const shown = list.filter((it) => matches(it, filter));

  const summary = useMemo(() => {
    if (!items) return "Loading your edit…";
    if (!items.length) return "Nothing saved yet";
    const open = items.filter((i) => !i.bought);
    const by = {};
    open.forEach((i) => { if (i.price != null) by[i.currency] = (by[i.currency] || 0) + i.price; });
    const totals = Object.entries(by).map(([c, n]) => money(Math.round(n * 100) / 100, c)).join(" + ");
    return `${items.length} ${items.length === 1 ? "piece" : "pieces"} · ${totals ? totals + " to go" : open.length + " to buy"}`;
  }, [items]);

  async function patch(it, body) {
    const r = await fetch(`/api/items/${it.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (!r?.ok) { say("Couldn't save. Try again"); return null; }
    const { item } = await r.json();
    setItems((xs) => xs.map((x) => (x.id === item.id ? item : x)));
    return item;
  }
  const toggleLike = (it) => patch(it, { action: "like", on: !it.likes.includes(me) });
  const toggleBought = (it) => patch(it, { action: "bought", on: !it.bought });
  async function remove(it) {
    const r = await fetch(`/api/items/${it.id}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return say("Couldn't remove. Try again");
    setItems((xs) => xs.filter((x) => x.id !== it.id)); setSheet(null); say("Removed");
  }

  const current = sheet?.id ? list.find((x) => x.id === sheet.id) : null;

  return (
    <>
      <div className="wrap">
        <div className="strip">The shared wishlist for two</div>
        <header className="mast">
          <h1>Our Cart</h1>
          <p>{summary}</p>
        </header>
        <nav className="tabs" aria-label="Filter">
          {FILTERS.map(([key, label]) => (
            <button key={key} className="tab" aria-pressed={filter === key}
              onClick={() => { setFilter(key); try { localStorage.setItem("oc-filter", key); } catch {} }}>
              {label}<sup>{list.filter((it) => matches(it, key)).length}</sup>
            </button>
          ))}
        </nav>
        {status && <div className="note">{status}</div>}
        <div className="grid">
          {items && !items.length && (
            <div className="empty"><b>The edit starts here</b><span>Tap Add a piece, or share a product page to Our Cart from your phone.</span></div>
          )}
          {items && !!items.length && !shown.length && (
            <div className="empty"><b>Nothing here yet</b><span>Try another tab.</span></div>
          )}
          {shown.map((it) => {
            const liked = it.likes.includes(me);
            return (
              <div key={it.id} className={"piece" + (it.bought ? " bought" : "")} role="button" tabIndex={0}
                onClick={() => setSheet({ mode: "detail", id: it.id })}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSheet({ mode: "detail", id: it.id }); } }}>
                <Tile it={it}>
                  <button className="heart" aria-pressed={liked} aria-label={liked ? "Remove from my favourites" : "Add to my favourites"}
                    onClick={(e) => { e.stopPropagation(); toggleLike(it); }}><Heart /></button>
                </Tile>
                <div className="store">{it.brand || it.store || "—"}</div>
                <div className="name">{it.title}</div>
                <Price it={it} />
                <div className="by">
                  {it.addedBy && <><Avatar name={it.addedBy} />{it.addedBy === me ? "Your pick" : `${first(it.addedBy)}'s pick`}</>}
                  {!!it.likes.length && (
                    <span className="stack" style={{ marginLeft: "auto" }} aria-label={"Loved by " + it.likes.join(" and ")}>
                      {it.likes.map((n) => <Avatar key={n} name={n} />)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="toolsrow"><a href="/shortcut">Set up the Share button</a></div>
      </div>

      <div className="bar"><button onClick={() => setSheet({ mode: "form" })}>Add a piece</button></div>

      {sheet && (
        <>
          <div className="scrim" onClick={() => setSheet(null)} />
          <aside className="sheet" role="dialog" aria-modal="true" aria-label="Item">
            <div className="sheet-top">
              <span className="eyebrow">{sheet.mode === "form" ? (current ? "Edit piece" : "New piece") : current?.store || "Item"}</span>
              <button className="x" aria-label="Close" onClick={() => setSheet(null)}>×</button>
            </div>
            {sheet.mode === "detail" && current && (
              <Detail it={current} me={me} onLike={() => toggleLike(current)} onBought={() => toggleBought(current)}
                onEdit={() => setSheet({ mode: "form", id: current.id })} onRemove={() => remove(current)} />
            )}
            {sheet.mode === "form" && (
              <PieceForm it={current} me={me}
                onCancel={() => setSheet(current ? { mode: "detail", id: current.id } : null)}
                onSaved={(item, isNew, fetched) => {
                  setItems((xs) => isNew ? [item, ...xs] : xs.map((x) => (x.id === item.id ? item : x)));
                  setSheet(isNew ? null : { mode: "detail", id: item.id });
                  say(isNew ? (fetched ? "Added to the cart" : "Added. The shop didn't share its details") : "Saved");
                }} />
            )}
          </aside>
        </>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function Detail({ it, me, onLike, onBought, onEdit, onRemove }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  const url = safeUrl(it.url);
  const liked = it.likes.includes(me);
  return (
    <div className="detail">
      <Tile it={it} big />
      <div className="store">{it.brand || it.store}</div>
      <h2>{it.title}</h2>
      <Price it={it} />
      {it.note && <div className="memo">{it.note}</div>}
      <div className="btns">
        {url && <a className="btn solid wide" href={url} target="_blank" rel="noopener noreferrer">View at {it.store || "shop"} ↗</a>}
        <button className="btn" aria-pressed={liked} onClick={onLike}>{liked ? "♥ Loved" : "♡ Love it"}</button>
        <button className="btn" onClick={onBought}>{it.bought ? "Not bought" : "Mark bought"}</button>
        <button className="btn quiet" onClick={onEdit}>Edit</button>
        <button className="btn danger" onClick={() => (armed ? onRemove() : setArmed(true))}>{armed ? "Tap again to remove" : "Remove"}</button>
      </div>
      <dl className="facts">
        {it.addedBy && <><dt>Picked by</dt><dd><Avatar name={it.addedBy} />{it.addedBy === me ? "You" : it.addedBy}</dd></>}
        <dt>Loved by</dt><dd>{it.likes.length ? <><span className="stack">{it.likes.map((n) => <Avatar key={n} name={n} />)}</span>{it.likes.map((n) => (n === me ? "You" : first(n))).join(" & ")}</> : "No one yet"}</dd>
        {it.size && <><dt>Size</dt><dd>{it.size}</dd></>}
        {it.details && <><dt>Details</dt><dd>{it.details}</dd></>}
        {it.bought && <><dt>Bought</dt><dd>{it.boughtBy ? "by " + (it.boughtBy === me ? "you" : first(it.boughtBy)) : "Yes"}</dd></>}
        <dt>Added</dt><dd>{new Date(it.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</dd>
      </dl>
    </div>
  );
}

function PieceForm({ it, onCancel, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    if (!it && !/https?:\/\//i.test(f.url || "")) { setErr("Paste a product link."); return; }
    setBusy(true); setErr("");
    const res = it
      ? await fetch(`/api/items/${it.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "edit", ...f }) }).catch(() => null)
      : await fetch("/api/items", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: f.url, note: f.note }) }).catch(() => null);
    const j = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) { setErr(j?.error || "Couldn't save. Check your connection and try again."); return; }
    onSaved(j.item, !it, j.fetched);
  }
  if (!it) {
    return (
      <form onSubmit={submit}>
        <h2>Add a piece</h2>
        <label className="lbl">Link<input id="f-url" name="url" type="url" inputMode="url" placeholder="Paste a product link" autoComplete="off" autoFocus /></label>
        <label className="lbl">Note<textarea id="f-note" name="note" placeholder="Size, colour, why you love it" /></label>
        <p className="fetching">The photo, name and price fill in by themselves.</p>
        <div className="err" role="alert">{err}</div>
        <div className="btns">
          <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn solid" disabled={busy}>{busy ? "Fetching details…" : "Add"}</button>
        </div>
      </form>
    );
  }
  return (
    <form onSubmit={submit}>
      <h2>Edit piece</h2>
      <label className="lbl">Name<input id="e-title" name="title" defaultValue={it.title} /></label>
      <div className="row">
        <label className="lbl">Brand<input id="e-brand" name="brand" defaultValue={it.brand} /></label>
        <label className="lbl">Price<input id="e-price" name="price" inputMode="decimal" defaultValue={it.price ?? ""} /></label>
      </div>
      <label className="lbl">Size<input id="e-size" name="size" defaultValue={it.size} /></label>
      <label className="lbl">Link<input id="e-url" name="url" type="url" defaultValue={it.url} /></label>
      <label className="lbl">Photo link<input id="e-image" name="imageUrl" type="text" defaultValue={it.imageUrl || ""} placeholder="https://…" /></label>
      <label className="lbl">Note<textarea id="e-note" name="note" defaultValue={it.note} /></label>
      <div className="err" role="alert">{err}</div>
      <div className="btns">
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn solid" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}
