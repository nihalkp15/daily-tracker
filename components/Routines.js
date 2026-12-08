"use client";
import { useState } from "react";
import { Ic, I } from "./ui";
import { Head } from "./TkParts";
import { ago } from "../lib/config";
import { days } from "../lib/helpers";

const stepOf = (r) => (r.target <= 5 ? 0.5 : 1);

function Form({ init, onSave, onCancel, onDelete }) {
  const [f, setF] = useState({ text: "", time: "", target: "", unit: "", ...init });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = (e) => {
    e.preventDefault();
    if (!f.text.trim()) return;
    onSave({
      text: f.text.trim(),
      time: f.time || "",
      target: f.target === "" || f.target == null ? null : Number(f.target),
      unit: (f.unit || "").trim(),
    });
  };
  return (
    <form className="tk-form" onSubmit={go}>
      <label className="wide">Action<input value={f.text} onChange={set("text")} placeholder="e.g. Drink water" autoFocus /></label>
      <label>By time<input type="time" value={f.time || ""} onChange={set("time")} /></label>
      <label>Daily target<input type="number" min="0" step="0.5" value={f.target ?? ""} onChange={set("target")} placeholder="optional" /></label>
      <label>Unit<input value={f.unit || ""} onChange={set("unit")} placeholder="L, min" /></label>
      <div className="tk-fa">
        <button className="tk-link pri">Save</button>
        <button type="button" className="tk-link" onClick={onCancel}>Cancel</button>
        {onDelete && <button type="button" className="tk-link danger" onClick={onDelete}>Delete</button>}
      </div>
    </form>
  );
}

export default function Routines({ s, a }) {
  const T = ago(0), D = days(7), [edit, setEdit] = useState(null), [mode, setMode] = useState(false);
  const val = (r, d) => s.routineLog[d]?.[r.id] || 0, done = (r, d) => val(r, d) >= (r.target || 1);
  const n = s.routines.filter((r) => done(r, T)).length, tot = s.routines.length;
  const put = (r, v) => a.setLog("routineLog", T, r.id, Math.max(0, +v.toFixed(1)));
  const bump = (r, dlt) => put(r, val(r, T) + dlt);
  const toggle = (r) => put(r, done(r, T) ? 0 : r.target || 1);

  return (
    <div className="tk-card">
      <Head done={n} total={tot} label="done" empty="Daily habits that repeat every day.">
        <button className="tk-link pri" onClick={() => setEdit("new")}>+ Add</button>
        {tot > 0 && <button className="tk-link" onClick={() => { setMode(!mode); setEdit(null); }}>{mode ? "Done" : "Edit"}</button>}
      </Head>

      {edit === "new" && <Form onSave={(v) => { a.add("routines", v); setEdit(null); }} onCancel={() => setEdit(null)} />}

      {s.routines.map((r, k) => edit === r.id ? (
        <Form key={r.id} init={r} onSave={(v) => { a.patch("routines", r.id, v); setEdit(null); }} onCancel={() => setEdit(null)} onDelete={() => { a.del("routines", r.id); setEdit(null); }} />
      ) : (
        <div className={"tk-row" + (done(r, T) ? " done" : "")} key={r.id} style={{ "--d": Math.min(k, 8) }}>
          <button className="tk-chk" onClick={() => toggle(r)} aria-label={(done(r, T) ? "Mark not done: " : "Mark done: ") + r.text}>
            <Ic d={I.check} s={13} />
          </button>
          <div className="tk-main">
            <div className="tk-txt static">{r.text}</div>
            {(r.time || r.target) && (
              <div className="tk-meta">
                {r.time && <span className="tk-time">by {r.time}</span>}
                {r.time && r.target && <i className="tk-sep-dot">·</i>}
                {r.target ? <span>{val(r, T)} / {r.target} {r.unit}</span> : null}
              </div>
            )}
            {r.target ? <div className="tk-mini"><i style={{ width: Math.min(100, val(r, T) / r.target * 100) + "%" }} /></div> : null}
          </div>

          {!mode && r.target ? (
            <div className="tk-stepper">
              <button type="button" onClick={() => bump(r, -stepOf(r))} aria-label={"Decrease " + r.text}>−</button>
              <i />
              <button type="button" onClick={() => bump(r, stepOf(r))} aria-label={"Increase " + r.text}>+</button>
            </div>
          ) : null}

          {!mode && <div className="tk-dots" title="Last 7 days">{D.map((d) => <i key={d} className={done(r, d) ? "on" : ""} />)}</div>}

          {mode && (
            <div className="tk-order">
              <button type="button" className="tk-btn" disabled={k === 0} onClick={() => a.moveRoutine(r.id, -1)} aria-label={"Move up " + r.text}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 15l-6-6-6 6" /></svg>
              </button>
              <button type="button" className="tk-btn" disabled={k === tot - 1} onClick={() => a.moveRoutine(r.id, 1)} aria-label={"Move down " + r.text}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <button type="button" className="tk-x show" onClick={() => setEdit(r.id)} aria-label={"Edit " + r.text}>
                <Ic d={I.edit} s={15} />
              </button>
            </div>
          )}
        </div>
      ))}

      {!tot && edit !== "new" && <p className="tk-empty">Try “Wake up by 8”, “Drink 3 L water” or “Take supplements”.</p>}
    </div>
  );
}