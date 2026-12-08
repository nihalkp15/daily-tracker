"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { useAutoLock } from "../lib/useAutoLock";
import { loggingStreak } from "../lib/streak";
import { Ic, I, vt } from "../components/ui";
import { MODULES } from "../components/modules";
import LockScreen from "../components/LockScreen";
import { withBase } from "../lib/base";

export default function Page() {
  const [s, a, auth] = useStore();
  const [v, setV] = useState("dashboard");
  const [sub, setSub] = useState(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef(null);

  const open = auth.phase === "open" && !!s;
  useEffect(() => {
    try {
      const t = localStorage.getItem("daytrack.theme");
      if (t) document.documentElement.dataset.theme = t;
    } catch {}
  }, []);
  useEffect(() => {
    if (s?.theme) {
      document.documentElement.dataset.theme = s.theme;
      try { localStorage.setItem("daytrack.theme", s.theme); } catch {}
    }
  }, [s?.theme]);

  useAutoLock(open, s?.autoLock || 5, auth.lock);
  if (auth.phase === "boot" || !s) return <div className="stage" />;
  if (!open) return <LockScreen auth={auth} />;

  const idx = MODULES.findIndex((m) => m.id === v);
  const cur = MODULES[idx];
  const View = cur.View;
  const photo = s.photo || withBase("/photo.jpg");
  const st = loggingStreak(s);

  const nav = (to) => {
    const [m, sb] = to.split(":");
    setCloudOpen(false);
    vt(() => {
      setV(m);
      setSub(sb || null);
      window.scrollTo(0, 0);
    }, true);
  };

  const onPhoto = (ev) => {
    const f = ev.target.files?.[0];
    ev.target.value = "";
    if (!f || !f.type.startsWith("image/") || f.size > 15e6) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      a.setPhoto(c.toDataURL("image/jpeg", 0.82));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const pick = () => file.current.click();
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";

  const cloud = a.cloud;
  const sync = cloud?.syncState || { status: "idle", pending: 0, online: true, error: "" };

  const submitCloud = async (e) => {
    e.preventDefault();
    if (!email.trim() || !pass || !cloud) return;
    setBusy(true);
    setErr("");
    const res = await cloud.signIn(email.trim(), pass);
    setBusy(false);
    if (res?.error) setErr(res.error);
    else {
      setPass("");
      setCloudOpen(false);
    }
  };

  const syncLabel = !cloud?.configured
    ? "Local"
    : !cloud?.user
      ? "Sync off"
      : !sync.online
        ? `Offline${sync.pending ? ` · ${sync.pending}` : ""}`
        : sync.status === "syncing"
          ? "Syncing…"
          : sync.pending
            ? `${sync.pending} queued`
            : "Synced";

  const syncTone = !cloud?.user ? "" : !sync.online || sync.error ? " warn" : " live";

  return (
    <div className="stage">
      <div className="bg"><i /><i /><i /></div>
      <div className="frame">
        <aside className="side">
          <div className="logo"><Ic d={I.spark} s={22} /></div>
          <nav style={{ "--idx": idx }}>
            <i className="navpill" />
            {MODULES.map((m) => (
              <button key={m.id} data-tip={m.label} className={v === m.id ? "on" : ""} onClick={() => nav(m.id)} aria-label={m.label}>
                <Ic d={m.icon} />
              </button>
            ))}
          </nav>
        </aside>

        <section className="content">
          <header>
            <div>
              <h1>{v === "dashboard" ? hello : cur.label}</h1>
              <small>
                {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
                {st > 0 && <span className="stk sm">🔥 {st}-day streak</span>}
              </small>
            </div>

            <div className="hi">
              {s.demo && (
                <button className="pill" onClick={() => confirm("Remove the demo data and start fresh?") && a.clearDemo()}>
                  Demo · Clear
                </button>
              )}
              <button
                type="button"
                className={"pill sync-pill" + syncTone}
                onClick={() => { setCloudOpen(!cloudOpen); setErr(""); }}
                aria-expanded={cloudOpen}
                aria-label="Cloud sync status"
              >
                <i className="sync-dot" />
                <span>{syncLabel}</span>
              </button>
              <button className="ibtn" onClick={() => auth.lock()} aria-label="Lock app"><Ic d={I.lock} s={18} /></button>
              <button className="av" onClick={pick} aria-label="Change photo"><img src={photo} alt="" /></button>
              <input ref={file} type="file" accept="image/*" hidden onChange={onPhoto} />
            </div>

            {cloudOpen && (
              <div className="cloud-pop" role="dialog" aria-label="Supabase Cloud Sync">
                {!cloud?.configured ? (
                  <p className="cloud-note">Supabase keys are not configured in this build. Data is saved locally on this device.</p>
                ) : cloud?.user ? (
                  <div className="cloud-active">
                    <div>
                      <strong>{cloud.user.email}</strong>
                      <small>{sync.error || (sync.pending ? `${sync.pending} offline change(s) waiting to upload` : "Encrypted session · Auto-sync active")}</small>
                    </div>
                    <div className="cloud-acts">
                      <button type="button" className="pill" onClick={() => cloud.syncNow()} disabled={sync.status === "syncing"}>
                        {sync.status === "syncing" ? "Syncing…" : "Sync now"}
                      </button>
                      <button type="button" className="pill danger" onClick={() => { cloud.signOut(); setCloudOpen(false); }}>
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="cloud-form" onSubmit={submitCloud}>
                    <div className="cloud-head">
                      <strong>Cloud Backup & Sync</strong>
                      <button type="button" className="cloud-close" onClick={() => setCloudOpen(false)} aria-label="Close">×</button>
                    </div>
                    <input type="email" placeholder="Supabase email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <input type="password" placeholder="Password" value={pass} onChange={(e) => setPass(e.target.value)} required />
                    {err && <p className="cloud-err">{err}</p>}
                    <button className="pill pri" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
                  </form>
                )}
              </div>
            )}
          </header>

          <div key={v} className="pg"><View s={s} a={a} go={nav} pick={pick} sub={sub} auth={auth} /></div>
        </section>
      </div>
    </div>
  );
}