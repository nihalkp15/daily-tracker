"use client";
// One-off tasks: quick add, grouped by due date, tap the circle to complete, tap the text to edit.
import { useState } from "react";
import { Ic, I } from "./ui";
import { LISTS, ago } from "../lib/config";
import { dl } from "../lib/helpers";

export default function TaskList({ s, a }) {
  const T = ago(0), TM = ago(-1);
  const [text, setText] = useState(""), [list, setList] = useState("Buy"), [due, setDue] = useState(""), [flt, setFlt] = useState("All");
  const [leaving, setLeaving] = useState(null), [edit, setEdit] = useState(null), [draft, setDraft] = useState(""), [showDone, setShowDone] = useState(false);
  const inList = (t) => flt === "All" || t.list === flt;
  const open = s.tasks.filter((t) => !t.done && inList(t)), done = s.tasks.filter((t) => t.done && inList(t));
  const groups = [
    ["Overdue", open.filter((t) => t.due && t.due < T), "late"],
    ["Today", open.filter((t) => t.due === T), ""],
    ["Upcoming", open.filter((t) => t.due > T).sort((x, y) => x.due.localeCompare(y.due)), ""],
    ["Anytime", open.filter((t) => !t.due), ""],
  ].filter((g) => g[1].length);
  const all = s.tasks.length, doneAll = s.tasks.filter((t) => t.done).length;

  const add = (e) => { e.preventDefault(); if (!text.trim()) return; a.addTask({ text: text.trim(), list, due }); setText(""); setDue(""); };
  const tick = (t) => { if (t.done) return a.toggle(t.id); setLeaving(t.id); setTimeout(() => { a.toggle(t.id); setLeaving(null); }, 280); };
  const save = (t) => { const v = draft.trim(); if (v && v !== t.text) a.patch("tasks", t.id, { text: v }); setEdit(null); };
  const dueLabel = (t) => (!t.due ? null : t.due === T ? ["Today", "today"] : t.due === TM ? ["Tomorrow", ""] : t.due < T ? ["Overdue · " + dl(t.due), "late"] : [dl(t.due), ""]);
  const custom = due && due !== T && due !== TM ? due : "";

  const row = (t, i) => {
    const dd = dueLabel(t);
    return (
      <div className={"tk-row" + (t.done ? " done" : "") + (leaving === t.id ? " leave" : "")} key={t.id} style={{ "--d": Math.min(i, 10) }}>
        <button className="tk-chk" onClick={() => tick(t)} aria-label={(t.done ? "Mark not done: " : "Mark done: ") + t.text}><Ic d={I.check} s={14} /></button>
        <div className="tk-main">
          {edit === t.id
            ? <input className="tk-edit" autoFocus aria-label="Edit task" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(t)} onKeyDown={(e) => { if (e.key === "Enter") save(t); if (e.key === "Escape") setEdit(null); }} />
            : <button className="tk-txt" onClick={() => { setEdit(t.id); setDraft(t.text); }}>{t.text}</button>}
          <div className="tk-meta"><span className="tk-tag">{t.list}</span>{dd && !t.done && <span className={"tk-due " + dd[1]}>{dd[0]}</span>}</div>
        </div>
        <button className="tk-x" onClick={() => a.delTask(t.id)} aria-label={"Delete " + t.text}><Ic d={I.x} s={15} /></button>
      </div>
    );
  };

  return (
    <div className="tk-stack">
      <form className="tk-card tk-add" onSubmit={add}>
        <div className="tk-in">
          <input aria-label="New task" placeholder="Add a task" value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done" />
          <button className="tk-plus" aria-label="Add task"><Ic d={I.plus} s={20} /></button>
        </div>
        <div className="tk-opts">
          {LISTS.map((l) => <button type="button" key={l} className={"tk-pill" + (list === l ? " on" : "")} onClick={() => setList(l)} aria-label={"List: " + l}>{l}</button>)}
          <span className="tk-sep" />
          {[["", "No date"], [T, "Today"], [TM, "Tomorrow"]].map(([v, l]) => <button type="button" key={l} className={"tk-pill" + (due === v ? " on" : "")} onClick={() => setDue(v)}>{l}</button>)}
          <input type="date" className={"tk-date" + (custom ? " on" : "")} aria-label="Pick a due date" value={custom} onChange={(e) => setDue(e.target.value)} />
        </div>
      </form>

      <div className="tk-filter" role="group" aria-label="Filter by list">
        {["All", ...LISTS].map((f) => <button key={f} className={"tk-ft" + (flt === f ? " on" : "")} onClick={() => setFlt(f)}>{f}</button>)}
      </div>

      <div className="tk-card">
        <div className="tk-sum"><span><b>{s.tasks.filter((t) => !t.done).length}</b> open</span><span>{doneAll} of {all} done</span></div>
        {groups.map(([title, items, cls]) => <div key={title}><div className={"tk-lab " + cls}>{title}<span>{items.length}</span></div>{items.map(row)}</div>)}
        {!open.length && <p className="tk-empty">{all && !s.tasks.some((t) => !t.done) ? "All done. Nice work." : flt !== "All" && s.tasks.some((t) => !t.done) ? "Nothing in " + flt + "." : "Nothing here yet. Add your first task above."}</p>}
        {done.length > 0 && (
          <>
            <button className={"tk-done" + (showDone ? " open" : "")} onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>
              <span>Completed · {done.length}</span><Ic d={I.next} s={16} />
            </button>
            {showDone && <div className="tk-completed">{done.map(row)}<button className="tk-link" onClick={() => confirm("Delete all completed tasks?") && done.forEach((t) => a.delTask(t.id))}>Clear completed</button></div>}
          </>
        )}
      </div>
    </div>
  );
}
