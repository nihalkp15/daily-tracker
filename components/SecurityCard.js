"use client";
import { useState } from "react";
import { Card, Ic, I } from "./ui";
import { PIN_LENGTH as LEN } from "../lib/config";
import { isWeak } from "../lib/pin";

export default function SecurityCard({ s, a, auth, cls = "s8", i }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ cur: "", nw: "", cf: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [cEmail, setCEmail] = useState("");
  const [cPass, setCPass] = useState("");
  const [cMsg, setCMsg] = useState("");
  const [cBusy, setCBusy] = useState(false);

  const ok = (v) => new RegExp("^\\d{" + LEN + "}$").test(v);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") });

  const submit = async (e) => {
    e.preventDefault();
    if (![f.cur, f.nw, f.cf].every(ok)) return setMsg("Use exactly " + LEN + " digits in each box.");
    if (f.nw !== f.cf) return setMsg("The new PINs don’t match.");
    if (isWeak(f.nw)) return setMsg("That PIN is too easy to guess.");
    setBusy(true);
    const done = await auth.change(f.cur, f.nw);
    setBusy(false);
    if (!done) return setMsg("Current PIN is wrong.");
    setF({ cur: "", nw: "", cf: "" });
    setOpen(false);
    setMsg("PIN changed.");
  };

  const cloud = a.cloud;
  const sync = cloud?.syncState || { status: "idle", pending: 0, online: true, error: "" };

  const submitCloud = async (e) => {
    e.preventDefault();
    if (!cEmail.trim() || !cPass || !cloud) return;
    setCBusy(true);
    setCMsg("");
    const res = await cloud.signIn(cEmail.trim(), cPass);
    setCBusy(false);
    if (res?.error) setCMsg(res.error);
    else {
      setCPass("");
      setCMsg("Connected and synced.");
    }
  };

  return (
    <Card className={cls} i={i}>
      <h3>App lock</h3>
      <p className="mu" style={{ margin: "4px 0 12px", fontSize: 13 }}>
        Locks after {s.autoLock || 5} min of inactivity, or when the app is in the background for over a minute.
      </p>
      <div className="fa">
        <button className="white" onClick={() => auth.lock()}><Ic d={I.lock} s={16} /> Lock now</button>
        <button className="ghost" onClick={() => { setOpen(!open); setMsg(""); }}>Change PIN</button>
        <label className="swp">
          Auto-lock
          <select value={s.autoLock || 5} onChange={(e) => a.setAuto(Number(e.target.value))}>
            {[1, 5, 15, 30].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
        </label>
      </div>
      {open && (
        <form className="pinf" onSubmit={submit}>
          {[["cur", "Current PIN"], ["nw", "New PIN"], ["cf", "Confirm new"]].map(([k, l]) => (
            <label key={k}>
              {l}
              <input type="password" inputMode="numeric" autoComplete="off" maxLength={LEN} value={f[k]} onChange={set(k)} />
            </label>
          ))}
          <button className="white" disabled={busy}>Save</button>
        </form>
      )}
      {msg && <p className="mu" role="status" style={{ marginTop: 10, fontSize: 13 }}>{msg}</p>}

      <div className="sec-div" />

      <h3>Cloud sync</h3>
      <p className="mu" style={{ margin: "4px 0 12px", fontSize: 13 }}>
        {!cloud?.configured
          ? "Offline local mode — Supabase environment keys not set."
          : cloud?.user
            ? `Signed in as ${cloud.user.email} · ${sync.pending ? `${sync.pending} queued offline` : "All changes synced"}`
            : "Sign in with your Supabase account to sync Tasks & Daily Routines across devices."}
      </p>

      {cloud?.configured && (
        cloud?.user ? (
          <div className="fa">
            <button type="button" className="white" onClick={() => cloud.syncNow()} disabled={sync.status === "syncing"}>
              {sync.status === "syncing" ? "Syncing…" : "Sync now"}
            </button>
            <button type="button" className="ghost" onClick={() => cloud.signOut()}>Sign out</button>
          </div>
        ) : (
          <form className="pinf" onSubmit={submitCloud}>
            <label>
              Email
              <input type="email" autoComplete="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" autoComplete="current-password" value={cPass} onChange={(e) => setCPass(e.target.value)} required />
            </label>
            <button className="white" disabled={cBusy}>{cBusy ? "…" : "Sign in"}</button>
          </form>
        )
      )}
      {(cMsg || sync.error) && <p className="mu" role="status" style={{ marginTop: 10, fontSize: 13 }}>{sync.error || cMsg}</p>}
    </Card>
  );
}