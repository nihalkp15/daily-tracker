"use client";
// Tasks section: three focused views behind one segmented control (Tasks, Daily routine, Monthly & weekly).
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
  const open = s.tasks.filter((t) => !t.done).length;
  const rDone = s.routines.filter((r) => (s.routineLog[T]?.[r.id] || 0) >= (r.target || 1)).length;
  const need = sum(s.periodic.map((r) => r.count)), got = sum(s.periodic.map((r) => Math.min(doneCount(s, r, T), r.count)));
  const TABS = [["tasks", "Tasks", open || ""], ["routine", "Daily routine", s.routines.length ? rDone + "/" + s.routines.length : ""], ["periodic", "Monthly & weekly", need ? got + "/" + need : ""]];
  const idx = TABS.findIndex((x) => x[0] === tab);
  return (
    <div className="tk">
      <div className="tk-tabs" role="tablist" aria-label="Task views" style={{ "--n": TABS.length, "--i": idx }}>
        <i className="tk-ind" />
        {TABS.map(([k, l, b]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}{b !== "" && <em>{b}</em>}</button>)}
      </div>
      <div key={tab} className="tk-body">
        {tab === "tasks" ? <TaskList s={s} a={a} /> : tab === "routine" ? <Routines s={s} a={a} /> : <Periodic s={s} a={a} />}
      </div>
    </div>
  );
}
