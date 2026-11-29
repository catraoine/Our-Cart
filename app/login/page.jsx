"use client";
import { useState } from "react";

export default function Login() {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ passcode: f.get("passcode"), name: f.get("name") }) }).catch(() => null);
    if (res?.ok) { location.href = "/"; return; }
    const j = await res?.json().catch(() => ({}));
    setErr(j?.error || "Couldn't sign in. Check your connection.");
    setBusy(false);
  }
  return (
    <main className="gate">
      <div className="strip">The shared wishlist for two</div>
      <h1 className="wordmark">Our Cart</h1>
      <form onSubmit={submit} className="gate-form">
        <label className="lbl">Your name<input id="name" name="name" autoComplete="given-name" placeholder="e.g. Cat" required /></label>
        <label className="lbl">Household passcode<input id="passcode" name="passcode" type="password" autoComplete="current-password" required /></label>
        <div className="err" role="alert">{err}</div>
        <button className="btn solid" disabled={busy}>{busy ? "Signing in…" : "Enter"}</button>
      </form>
    </main>
  );
}
