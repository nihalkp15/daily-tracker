"use client";
import { useState } from "react";
import "../styles/tasks.css";
import TaskList from "./TaskList";
import Routines from "./Routines";
import Periodic from "./Periodic";
import { ago } from "../lib/config";
import { sum } from "../lib/helpers";
import { doneCount } from "../lib/periodic";

export default function Tasks({ s, a }) {
  const [tab, setTab] = useState("tasks"), T = ago(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const open = s.tasks.filter((t) => !t.done).length;
  const rDone = s.routines.filter((r) => (s.routineLog[T]?.[r.id] || 0) >= (r.target || 1)).length;
  const need = sum(s.periodic.map((r) => r.count)), got = sum(s.periodic.map((r) => Math.min(doneCount(s, r, T), r.count)));
  const TABS = [
    ["tasks", "Tasks", open || ""],
    ["routine", "Daily routine", s.routines.length ? rDone + "/" + s.routines.length : ""],
    ["periodic", "Monthly & weekly", need ? got + "/" + need : ""],
  ];
  const idx = TABS.findIndex((x) => x[0] === tab);
  const cloud = a.cloud;
  const st = cloud?.syncState || { status: "idle", pending: 0, online: true, error: "" };

  const submitAuth = async (e) => {
    e.preventDefault();
    if (!email.trim() || !pass) return;
    setBusy(true); setMsg("");
    const res = mode === "signin" ? await cloud.signIn(email.trim(), pass) : await cloud.signUp(email.trim(), pass);
    setBusy(false);
    if (res.error) setMsg(res.error);
    else if (res.needsConfirm) setMsg("Account created. Check your email to confirm, then sign in.");
    else { setAuthOpen(false); setPass(""); }
  };

  const badgeText = !cloud?.user
    ? "Local · Sign in to sync"
    : !st.online
      ? `Offline${st.pending ? ` · ${st.pending} queued` : ""}`
      : st.status === "syncing"
        ? "Syncing…"
        : st.pending
          ? `${st.pending} queued`
          : "Synced";

  return (
    <div className="tk">
      <div className="tk-top">
        <div>
          <span className="tk-kicker">Halcyon Workspace</span>
          <h2 className="tk-serif-title">Focus & <em>rhythm</em></h2>
        </div>
        <button type="button" className={"tk-sync-pill" + (cloud?.user && st.online ? " live" : "")} onClick={() => setAuthOpen(!authOpen)}>
          <i className="tk-dot" />
          <span>{badgeText}</span>
        </button>
      </div>

      {authOpen && (
        <div className="tk-card tk-auth">
          {cloud?.user ? (
            <div className="tk-auth-row">
              <div>
                <strong>{cloud.user.email}</strong>
                <small>{st.error || (st.pending ? `${st.pending} offline change(s) waiting to upload` : "Cloud backup active")}</small>
              </div>
              <div className="tk-acts">
                <button type="button" className="tk-link" onClick={() => cloud.syncNow()} disabled={st.status === "syncing"}>Sync now</button>
                <button type="button" className="tk-link danger" onClick={() => { cloud.signOut(); setAuthOpen(false); }}>Sign out</button>
              </div>
            </div>
          ) : (
            <form className="tk-auth-form" onSubmit={submitAuth}>
              <div className="tk-auth-head">
                <strong>{mode === "signin" ? "Supabase Cloud Sync" : "Create Sync Account"}</strong>
                <button type="button" className="tk-text-btn" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(""); }}>
                  {mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
                </button>
              </div>
              <div className="tk-auth-fields">
                <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password (min 6 chars)" value={pass} onChange={(e) => setPass(e.target.value)} required minLength={6} />
                <button className="tk-link pri" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create"}</button>
              </div>
              {msg && <p className="tk-auth-msg">{msg}</p>}
            </form>
          )}
        </div>
      )}

      <div className="tk-tabs" role="tablist" aria-label="Task views" style={{ "--n": TABS.length, "--i": idx }}>
        <i className="tk-ind" />
        {TABS.map(([k, l, b]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {l}{b !== "" && <em>{b}</em>}
          </button>
        ))}
      </div>

      <div key={tab} className="tk-body">
        {tab === "tasks" ? <TaskList s={s} a={a} /> : tab === "routine" ? <Routines s={s} a={a} /> : <Periodic s={s} a={a} />}
      </div>
    </div>
  );
}