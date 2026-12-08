"use client";
import { Card, CountUp, LineChart } from "./ui";
import { ago, CUR } from "../lib/config";
import { days, sum, spendOn, dl, catColor } from "../lib/helpers";
import TaskRow from "./TaskRow";
import { TodayMini, RoutineMini, PeriodicMini } from "./DashCards";

export default function Dashboard({ s, a, go }) {
  const T = ago(0);
  const D = days(14), W = D.slice(7), mo = T.slice(0, 7), lg = (d) => s.logs[d] || {};
  const sp = D.map((d) => spendOn(s.expenses, d));
  const open = s.tasks.filter((t) => !t.done);
  const month = sum(s.expenses.filter((e) => e.date.startsWith(mo)).map((e) => e.amt));
  const rDone = s.routines.filter((r) => (s.routineLog[T]?.[r.id] || 0) >= (r.target || 1)).length;
  const avgSleep = sum(W.map((d) => lg(d).sleep || 0)) / 7;

  const nextUp = [...open]
    .sort((x, y) => (x.due || "9999").localeCompare(y.due || "9999") || (x.time || "99:99").localeCompare(y.time || "99:99"))
    .slice(0, 4);

  const kpis = [
    { label: "Open tasks", val: open.length, dec: 0, prefix: "", sub: open.filter((t) => t.due === T).length + " due today", to: "tasks" },
    { label: "Daily routine", val: rDone, dec: 0, prefix: "", suffix: s.routines.length ? `/${s.routines.length}` : "", sub: "completed today", to: "tasks" },
    { label: "Monthly spend", val: month, dec: 0, prefix: CUR, sub: new Date().toLocaleDateString(undefined, { month: "long" }), to: "money" },
    { label: "7-day sleep", val: avgSleep, dec: 1, prefix: "", suffix: "h", sub: "daily average", to: "log" },
  ];

  return (
    <div className="g">
      {kpis.map((k, idx) => (
        <Card key={k.label} className="s3 kpi" i={idx} onClick={() => go(k.to)}>
          <h3>{k.label}</h3>
          <div className="kpi-val">
            <CountUp value={k.val} dec={k.dec} prefix={k.prefix} />
            {k.suffix || ""}
          </div>
          <span className="kpi-sub">{k.sub}</span>
        </Card>
      ))}

      <Card className="s6" i={4}>
        <div className="ch"><h3>Up next</h3><button className="link" onClick={() => go("tasks")}>All tasks</button></div>
        {nextUp.length ? nextUp.map((x, i) => <TaskRow key={x.id} t={x} a={a} i={i} />) : <p className="empty">No open tasks.</p>}
      </Card>

      <Card className="s6" i={5}>
        <div className="ch"><h3>Spending · 14 days</h3><button className="link" onClick={() => go("money")}>Ledger</button></div>
        <LineChart id="d" vals={sp} labels={D.map((d) => dl(d))} unit={CUR} />
      </Card>

      <RoutineMini s={s} a={a} go={go} i={6} />
      <TodayMini s={s} go={go} i={7} />
      <PeriodicMini s={s} go={go} i={8} />

      <Card className="s12" i={9}>
        <div className="ch"><h3>Recent transactions</h3><button className="link" onClick={() => go("money")}>View all</button></div>
        {s.expenses.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 4).map((e) => (
          <div className="erow" key={e.id}>
            <i style={{ background: catColor(s, e.cat) }} />
            <div><b>{e.note || e.cat}</b><span>{e.cat}{e.sub ? " › " + e.sub : ""} · {dl(e.date)}</span></div>
            <strong>{CUR}{e.amt}</strong>
          </div>
        ))}
        {!s.expenses.length && <p className="empty">No transactions recorded.</p>}
      </Card>
    </div>
  );
}