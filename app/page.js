"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { useAutoLock } from "../lib/useAutoLock";
import { Ic, I, vt } from "../components/ui";
import { MODULES } from "../components/modules";
import LockScreen from "../components/LockScreen";
import { withBase } from "../lib/base";

export default function Page() {
  const [s, a, auth] = useStore();
  const [v, setV] = useState("dashboard");
  const [sub, setSub] = useState(null);
  const file = useRef(null);

  const open = auth.phase === "open" && !!s;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("daytrack.theme");
      document.documentElement.dataset.theme = saved === "light" ? "light" : "dark";
    } catch {}
  }, []);

  useEffect(() => {
    if (!s) return;
    const mode = s.theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = mode;
    try { localStorage.setItem("daytrack.theme", mode); } catch {}
  }, [s?.theme]);

  useAutoLock(open, s?.autoLock || 5, auth.lock);
  if (auth.phase === "boot" || !s) return <div className="stage" />;
  if (!open) return <LockScreen auth={auth} />;

  const idx = MODULES.findIndex((m) => m.id === v);
  const cur = MODULES[idx] || MODULES[0];
  const View = cur.View;
  const photo = s.photo || withBase("/photo.jpg");

  const nav = (to) => {
    const [m, sb] = to.split(":");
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
  const syncLabel = !cloud?.user
    ? "Local"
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
          <div className="logo"><Ic d={I.spark} s={18} /><span>Tracker</span></div>
          <nav aria-label="Primary navigation">
            {MODULES.map((m) => (
              <button key={m.id} className={v === m.id ? "on" : ""} onClick={() => nav(m.id)} aria-label={m.label}>
                <Ic d={m.icon} s={16} />
                <span>{m.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="content">
          <header>
            <div>
              <h1>{v === "dashboard" ? hello : cur.label}</h1>
              <small>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</small>
            </div>

            <div className="hi">
              <button type="button" className={"pill" + syncTone} onClick={() => nav("admin")} aria-label="Open Admin sync settings">
                <i className="sync-dot" />
                <span>{syncLabel}</span>
              </button>
              <button className="ibtn" onClick={() => auth.lock()} aria-label="Lock app"><Ic d={I.lock} s={16} /></button>
              <button className="av" onClick={() => nav("admin")} aria-label="Open Admin"><img src={photo} alt="" /></button>
              <input ref={file} type="file" accept="image/*" hidden onChange={onPhoto} />
            </div>
          </header>

          <div key={v} className="pg"><View s={s} a={a} go={nav} pick={pick} sub={sub} auth={auth} /></div>
        </section>
      </div>
    </div>
  );
}