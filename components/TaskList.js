"use client";
import { useState } from "react";
import { Ic, I } from "./ui";
import { LISTS, ago } from "../lib/config";
import { dl } from "../lib/helpers";

function fmtTime(hhmm) {
  if (!hhmm) return "";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  return `${h % 12 || 12}:${mStr} ${h >= 12 ? "PM" : "AM"}`;
}

const byChrono = (x, y) => {
  if (x.due !== y.due) return (x.due || "9999").localeCompare(y.due || "9999");
  if (x.time && y.time) return x.time.localeCompare(y.time);
  if (x.time) return -1;
  if (y.time) return 1;
  return 0;
};

export default function TaskList({ s, a }) {
  const T = ago(0), TM = ago(-1);
  const [text, setText] = useState(""), [list, setList] = useState("Buy"), [due, setDue] = useState(""), [time, setTime] = useState(""), [flt, setFlt] = useState("All");
  const [leaving, setLeaving] = useState(null), [edit, setEdit] = useState(null), [draft, setDraft] = useState({ text: "", due: "", time: "", list: "Buy" }), [showDone, setShowDone] = useState(false);

  const inList = (t) => flt === "All" || t.list === flt;
  const open = s.tasks.filter((t) => !t.done && inList(t)), done = s.tasks.filter((t) => t.done && inList(t));

  const groups = [
    ["Overdue", open.filter((t) => t.due && t.due < T).sort(byChrono), "late"],
    ["Today", open.filter((t) => t.due === T).sort(byChrono), "today"],
    ["Upcoming", open.filter((t) => t.due > T).sort(byChrono), ""],
    ["Anytime", open.filter((t) => !t.due).sort(byChrono), ""],
  ].filter((g) => g[1].length);

  const all = s.tasks.length, doneAll = s.tasks.filter((t) => t.done).length;

  const onTimeChange = (val) => {
    setTime(val);
    if (val && !due) setDue(T);
  };

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    a.addTask({ text: text.trim(), list, due, time });
    setText("");
    setDue("");
    setTime("");
  };

  const tick = (t) => {
    if (t.done) return a.toggle(t.id);
    setLeaving(t.id);
    setTimeout(() => { a.toggle(t.id); setLeaving(null); }, 220);
  };

  const startEdit = (t) => {
    setEdit(t.id);
    setDraft({ text: t.text, due: t.due || "", time: t.time || "", list: t.list || "Personal" });
  };

  const saveEdit = (t) => {
    const v = draft.text.trim();
    if (v) {
      const nextDue = draft.time && !draft.due ? T : draft.due;
      a.patch("tasks", t.id, { text: v, due: nextDue, time: draft.time, list: draft.list });
    }
    setEdit(null);
  };

  const dueLabel = (t) => (!t.due ? null : t.due === T ? ["Today", "today"] : t.due === TM ? ["Tomorrow", ""] : t.due < T ? ["Overdue · " + dl(t.due), "late"] : [dl(t.due), ""]);
  const custom = due && due !== T && due !== TM ? due : "";

  const row = (t, i) => {
    const dd = dueLabel(t);
    return (
      <div className={"tk-row" + (t.done ? " done" : "") + (leaving === t.id ? " leave" : "") + (edit === t.id ? " editing" : "")} key={t.id} style={{ "--d": Math.min(i, 8) }}>
        <button className="tk-chk" onClick={() => tick(t)} aria-label={(t.done ? "Mark not done: " : "Mark done: ") + t.text}>
          <Ic d={I.check} s={13} />
        </button>
        <div className="tk-main">
          {edit === t.id ? (
            <div className="tk-edit-box">
              <input
                className="tk-edit"
                autoFocus
                aria-label="Edit task"
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") saveEdit(t); if (e.key === "Escape") setEdit(null); }}
              />
              <div className="tk-edit-opts">
                <select value={draft.list} onChange={(e) => setDraft({ ...draft, list: e.target.value })}>
                  {LISTS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
                <input type="date" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} aria-label="Edit date" />
                <input type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} aria-label="Edit time" />
                {draft.time && <button type="button" className="tk-chip" onClick={() => setDraft({ ...draft, time: "" })}>Anytime</button>}
                <button type="button" className="tk-link pri" onClick={() => saveEdit(t)}>Save</button>
                <button type="button" className="tk-link" onClick={() => setEdit(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <button className="tk-txt" onClick={() => startEdit(t)}>{t.text}</button>
              <div className="tk-meta">
                <span className="tk-tag" data-list={t.list}>{t.list}</span>
                {dd && !t.done && <><i className="tk-sep-dot">·</i><span className={"tk-due " + dd[1]}>{dd[0]}</span></>}
                {!t.done && (
                  <>
                    <i className="tk-sep-dot">·</i>
                    {t.time ? <span className="tk-time">{fmtTime(t.time)}</span> : <span className="tk-anytime">Anytime</span>}
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {edit !== t.id && (
          <button className="tk-x" onClick={() => a.delTask(t.id)} aria-label={"Delete " + t.text}>
            <Ic d={I.x} s={15} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="tk-stack">
      <form className="tk-card tk-add" onSubmit={add}>
        <div className="tk-in">
          <input aria-label="New task" placeholder="New task…" value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done" />
          <button className="tk-plus" aria-label="Add task"><Ic d={I.plus} s={18} /></button>
        </div>

        <div className="tk-strip" role="group" aria-label="List">
          {LISTS.map((l) => (
            <button type="button" key={l} className={"tk-chip" + (list === l ? " on" : "")} onClick={() => setList(l)}>
              {l}
            </button>
          ))}
        </div>

        <div className="tk-strip" role="group" aria-label="Schedule">
          {[["", "No date"], [T, "Today"], [TM, "Tomorrow"]].map(([v, l]) => (
            <button type="button" key={l} className={"tk-chip" + (due === v ? " on" : "")} onClick={() => setDue(v)}>
              {l}
            </button>
          ))}
          <label className={"tk-chip tk-picker" + (custom ? " on" : "")}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span>{custom ? dl(custom) : "Date"}</span>
            <input type="date" aria-label="Pick a due date" value={custom} onChange={(e) => setDue(e.target.value)} />
          </label>
          <label className={"tk-chip tk-picker" + (time ? " on time" : "")}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>{time ? fmtTime(time) : "Anytime"}</span>
            <input type="time" aria-label="Pick a time" value={time} onChange={(e) => onTimeChange(e.target.value)} />
          </label>
          {time && (
            <button type="button" className="tk-clear" onClick={() => setTime("")} aria-label="Reset to Anytime">×</button>
          )}
        </div>
      </form>

      <div className="tk-strip tk-filters" role="group" aria-label="Filter by list">
        {["All", ...LISTS].map((f) => <button key={f} className={"tk-ft" + (flt === f ? " on" : "")} onClick={() => setFlt(f)}>{f}</button>)}
      </div>

      <div className="tk-card">
        <div className="tk-sum">
          <span><b>{s.tasks.filter((t) => !t.done).length}</b> open</span>
          <span>{doneAll} of {all} done</span>
        </div>
        {groups.map(([title, items, cls]) => (
          <div key={title}>
            <div className={"tk-lab " + cls}>{title}<span>{items.length}</span></div>
            {items.map(row)}
          </div>
        ))}
        {!open.length && (
          <p className="tk-empty">
            {all && !s.tasks.some((t) => !t.done) ? "All clear." : flt !== "All" && s.tasks.some((t) => !t.done) ? "Nothing in " + flt + "." : "No tasks yet."}
          </p>
        )}
        {done.length > 0 && (
          <>
            <button className={"tk-done" + (showDone ? " open" : "")} onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>
              <span>Completed · {done.length}</span>
              <Ic d={I.next} s={15} />
            </button>
            {showDone && (
              <div className="tk-completed">
                {done.map(row)}
                <button className="tk-link" onClick={() => confirm("Delete all completed tasks?") && done.forEach((t) => a.delTask(t.id))}>
                  Clear completed
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}