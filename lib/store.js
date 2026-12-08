"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ago, defaultMoney } from "./config";
import { defaultPlan } from "./exercises";
import { ITER, hasCrypto, hashPin, randSalt, same } from "./crypto";
import { supabase } from "./supabase";
import { vt } from "./vt";

const KEY = "daytrack.v2", PIN = "daytrack.pin", FAIL = "daytrack.fail", QUEUE = "daytrack.syncQueue.v1", LAST_SYNC = "daytrack.lastSync.v1";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const uid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
};

const nowIso = () => new Date().toISOString();
const clone = (o) => JSON.parse(JSON.stringify(o));
const EMPTY = { routines: [], routineLog: {}, meds: [], medLog: {}, appts: [], vitals: [], gym: [], incomes: [], periodic: [], pLog: [] };
const DEFAULTS = () => ({ plan: defaultPlan(), customEx: {}, sess: {}, theme: "ember", money: defaultMoney(), autoLock: 5 });

function seedCore() {
  const T = ago(0), M = defaultMoney(), cats = M.cats.expense, accts = M.accounts.map((x) => x.name), expenses = [], logs = {};
  for (let i = 13; i >= 0; i--) {
    const d = ago(i), c = cats[i % 5];
    expenses.push({ id: uid(), date: d, amt: 120 + (i * 83) % 380, cat: c.name, sub: c.subs[0] || "", acct: accts[i % 3], note: ["Lunch", "Cab", "Shirt", "Bill", "Movie"][i % 5] });
    if (i % 3 === 0) expenses.push({ id: uid(), date: d, amt: 60 + (i * 29) % 90, cat: "Food", sub: "Coffee", acct: "Cash", note: "Coffee" });
    logs[d] = { sleep: +(7 + Math.sin(i) * 1.2).toFixed(1), workout: [0, 30, 45, 60, 40][i % 5], focus: +(4 + Math.cos(i * 0.7) * 2).toFixed(1), mood: 1 + (i * 3) % 5 };
  }
  const t = (text, list, due = "", time = "", done = false) => ({ id: uid(), text, list, due, time, done, updated_at: nowIso() });
  return {
    demo: true, photo: "", expenses, logs,
    tasks: [
      t("Buy apparels", "Buy", T, "17:30"),
      t("Call the bank", "Home", T, "11:00"),
      t("Finish weekly report", "Work", ago(-2), ""),
      t("Buy groceries", "Buy", "", "", true),
      t("Book dentist", "Personal", "", ""),
    ],
  };
}

function seedHealth() {
  const R = [
    { id: uid(), text: "Wake up", time: "08:00", sort_order: 0, updated_at: nowIso() },
    { id: uid(), text: "Drink water", target: 3, unit: "L", sort_order: 1, updated_at: nowIso() },
    { id: uid(), text: "Take supplements", sort_order: 2, updated_at: nowIso() },
    { id: uid(), text: "Walk", target: 20, unit: "min", sort_order: 3, updated_at: nowIso() },
  ];
  const M = [{ id: uid(), name: "Vitamin D", dose: "1 tablet", time: "09:00" }, { id: uid(), name: "Omega-3", dose: "2 capsules", time: "13:00" }];
  const routineLog = {}, medLog = {};
  for (let i = 1; i <= 6; i++) {
    const d = ago(i); routineLog[d] = {}; medLog[d] = {};
    R.forEach((r, j) => { if ((i + j) % 4) routineLog[d][r.id] = r.target || 1; });
    M.forEach((m, j) => { if ((i + j) % 5) medLog[d][m.id] = 1; });
  }
  const gym = [[1, "Bench press", 3, 10, 40], [1, "Squat", 4, 8, 60], [3, "Deadlift", 3, 5, 80], [3, "Barbell row", 3, 10, 35], [5, "Bench press", 3, 10, 37.5], [6, "Squat", 4, 8, 57.5], [2, "Overhead press", 3, 10, 25]].map(([i, ex, sets, reps, kg]) => ({ id: uid(), date: ago(i), ex, sets, reps, kg }));
  return {
    routines: R, routineLog, meds: M, medLog, gym,
    appts: [{ id: uid(), title: "Dental check-up", date: ago(-5), note: "Bring previous reports" }],
    vitals: [0, 1, 2, 3, 4, 5].map((i) => ({ id: uid(), date: ago((5 - i) * 3), weight: +(72.4 - i * 0.3).toFixed(1), sys: 118 + (i % 3) * 2, dia: 78 + (i % 2) * 2 })),
  };
}

function seedExtra() {
  const incomes = [];
  for (let i = 13; i >= 0; i--) incomes.push({ id: uid(), date: ago(i), amt: 900 + (i * 131) % 700, cat: "Daily deposits", sub: i % 2 ? "Cash" : "Card settlements", acct: i % 2 ? "Cash" : "Bank", note: "" });
  incomes.push({ id: uid(), date: ago(5), amt: 420, cat: "Savings", sub: "Interest", acct: "Bank", note: "" });
  const P = (name, period, kind, count) => ({ id: uid(), name, period, kind, count });
  const periodic = [P("Pant", "month", "buy", 1), P("Shirt", "month", "buy", 1), P("T-shirt", "month", "buy", 2), P("PC part or earphones", "month", "buy", 1), P("Dress", "week", "buy", 2), P("Meal prep", "week", "do", 1), P("Laundry", "week", "do", 1), P("Groceries run", "week", "do", 1)];
  return { incomes, periodic, pLog: [{ id: uid(), item: periodic[2].id, date: ago(0) }, { id: uid(), item: periodic[4].id, date: ago(0) }, { id: uid(), item: periodic[5].id, date: ago(0) }] };
}

const fresh = () => ({ ...DEFAULTS(), ...seedCore(), ...seedHealth(), ...seedExtra() });

function migrateIds(raw) {
  const st = { ...DEFAULTS(), ...(raw.demo ? { ...seedHealth(), ...seedExtra() } : EMPTY), ...raw };
  const idMap = {};
  st.tasks = (st.tasks || []).map((t) => ({
    ...t,
    id: UUID_RE.test(t.id) ? t.id : uid(),
    time: t.time || "",
    updated_at: t.updated_at || nowIso(),
  }));
  st.routines = (st.routines || [])
    .map((r, idx) => {
      const nextId = UUID_RE.test(r.id) ? r.id : uid();
      if (nextId !== r.id) idMap[r.id] = nextId;
      return { ...r, id: nextId, sort_order: typeof r.sort_order === "number" ? r.sort_order : idx, updated_at: r.updated_at || nowIso() };
    })
    .sort((a, b) => a.sort_order - b.sort_order);

  if (Object.keys(idMap).length && st.routineLog) {
    const nextLog = {};
    for (const [d, entries] of Object.entries(st.routineLog)) {
      nextLog[d] = {};
      for (const [rid, val] of Object.entries(entries || {})) {
        nextLog[d][idMap[rid] || rid] = val;
      }
    }
    st.routineLog = nextLog;
  }
  return st;
}

// --- Offline write-ahead sync queue ---
const readQueue = () => { try { return JSON.parse(localStorage.getItem(QUEUE) || "{}"); } catch { return {}; } };
const writeQueue = (q) => { try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch {} };

function enqueue(table, key, row) {
  const q = readQueue();
  q[`${table}:${key}`] = { table, row, queued_at: nowIso() };
  writeQueue(q);
  return Object.keys(q).length;
}

const toDbTask = (t, userId) => ({
  id: t.id,
  user_id: userId,
  text: t.text || "",
  list: t.list || "Personal",
  due: t.due || null,
  due_time: t.time || null,
  done: !!t.done,
  updated_at: t.updated_at || nowIso(),
  deleted_at: t.deleted_at || null,
});

const fromDbTask = (r) => ({
  id: r.id,
  text: r.text,
  list: r.list || "Personal",
  due: r.due || "",
  time: r.due_time ? String(r.due_time).slice(0, 5) : "",
  done: !!r.done,
  updated_at: r.updated_at,
});

const toDbRoutine = (r, userId) => ({
  id: r.id,
  user_id: userId,
  text: r.text || "",
  by_time: r.time || null,
  target: r.target ?? null,
  unit: r.unit || "",
  sort_order: typeof r.sort_order === "number" ? r.sort_order : 0,
  updated_at: r.updated_at || nowIso(),
  deleted_at: r.deleted_at || null,
});

const fromDbRoutine = (r) => ({
  id: r.id,
  text: r.text,
  time: r.by_time ? String(r.by_time).slice(0, 5) : "",
  target: r.target == null ? null : Number(r.target),
  unit: r.unit || "",
  sort_order: typeof r.sort_order === "number" ? r.sort_order : 0,
  updated_at: r.updated_at,
});

// --- PIN lock throttle ---
const readFail = () => { try { return JSON.parse(localStorage.getItem(FAIL) || "{}"); } catch { return {}; } };
const waitLeft = () => Math.max(0, Math.ceil(((readFail().until || 0) - Date.now()) / 1000));
function noteFail() {
  const n = (readFail().n || 0) + 1, sec = n < 5 ? 0 : [30, 60, 300, 900, 3600][Math.min(n - 5, 4)];
  try { localStorage.setItem(FAIL, JSON.stringify({ n, until: sec ? Date.now() + sec * 1000 : 0 })); } catch {}
  return { ok: false, left: Math.max(0, 5 - n), wait: sec };
}
const readPin = () => { try { return JSON.parse(localStorage.getItem(PIN)); } catch { return null; } };

export function useStore() {
  const [s, setS] = useState(null);
  const [phase, setPhase] = useState("boot");
  const [user, setUser] = useState(null);
  const [syncState, setSyncState] = useState({ status: "idle", pending: 0, online: true, error: "" });
  const syncingRef = useRef(false);
  const stateRef = useRef(null);
  stateRef.current = s;

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const next = raw ? migrateIds(raw) : fresh();
      localStorage.setItem(KEY, JSON.stringify(next));
      setS(next);
    } catch {
      setS(fresh());
    }
    setPhase(readPin() ? "locked" : "setup");
    setSyncState((prev) => ({
      ...prev,
      pending: Object.keys(readQueue()).length,
      online: typeof navigator !== "undefined" ? navigator.onLine : true,
    }));
  }, []);

  const up = useCallback((fn) => setS((p) => {
    const n = fn(p);
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {}
    return n;
  }), []);

  const flushAndPull = useCallback(async (explicitUser) => {
    const activeUser = explicitUser || user;
    if (!supabase || !activeUser || syncingRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncState((p) => ({ ...p, online: false, status: "offline", pending: Object.keys(readQueue()).length }));
      return;
    }

    syncingRef.current = true;
    setSyncState((p) => ({ ...p, online: true, status: "syncing", error: "" }));

    try {
      // 1. Seed initial local non-demo items on very first cloud sync if queue is empty
      const didInitialSeed = localStorage.getItem(LAST_SYNC);
      const cur = stateRef.current;
      if (!didInitialSeed && cur && !cur.demo) {
        cur.tasks.forEach((t) => enqueue("tasks", t.id, t));
        cur.routines.forEach((r) => enqueue("routines", r.id, r));
        for (const [d, entries] of Object.entries(cur.routineLog || {})) {
          for (const [rid, val] of Object.entries(entries || {})) {
            enqueue("routine_logs", `${rid}:${d}`, { routine_id: rid, log_date: d, val, updated_at: nowIso() });
          }
        }
      }

      // 2. Flush queued offline mutations
      const q = readQueue();
      const entries = Object.entries(q);
      if (entries.length) {
        const taskRows = [], routineRows = [], logRows = [];
        for (const [, item] of entries) {
          if (item.table === "tasks") taskRows.push(toDbTask(item.row, activeUser.id));
          if (item.table === "routines") routineRows.push(toDbRoutine(item.row, activeUser.id));
          if (item.table === "routine_logs") {
            logRows.push({
              id: item.row.id || uid(),
              user_id: activeUser.id,
              routine_id: item.row.routine_id,
              log_date: item.row.log_date,
              val: Number(item.row.val || 0),
              updated_at: item.row.updated_at || nowIso(),
            });
          }
        }

        if (taskRows.length) {
          const { error } = await supabase.from("tasks").upsert(taskRows, { onConflict: "id" });
          if (error) throw error;
        }
        if (routineRows.length) {
          const { error } = await supabase.from("routines").upsert(routineRows, { onConflict: "id" });
          if (error) throw error;
        }
        if (logRows.length) {
          const { error } = await supabase.from("routine_logs").upsert(logRows, { onConflict: "user_id,routine_id,log_date" });
          if (error) throw error;
        }
        writeQueue({});
      }

      // 3. Pull remote Tasks, Routines, and last 35 days of Routine Logs
      const cutoff = ago(35);
      const [tRes, rRes, lRes] = await Promise.all([
        supabase.from("tasks").select("*").eq("user_id", activeUser.id),
        supabase.from("routines").select("*").eq("user_id", activeUser.id).order("sort_order", { ascending: true }),
        supabase.from("routine_logs").select("*").eq("user_id", activeUser.id).gte("log_date", cutoff),
      ]);
      if (tRes.error) throw tRes.error;
      if (rRes.error) throw rRes.error;
      if (lRes.error) throw lRes.error;

      up((p) => {
        const base = p.demo ? { ...p, demo: false, tasks: [], routines: [], routineLog: {} } : p;

        // Merge tasks (last-write-wins by updated_at)
        const taskMap = new Map(base.tasks.map((t) => [t.id, t]));
        for (const row of tRes.data || []) {
          const local = taskMap.get(row.id);
          if (local && local.updated_at && row.updated_at && local.updated_at > row.updated_at) continue;
          if (row.deleted_at) taskMap.delete(row.id);
          else taskMap.set(row.id, fromDbTask(row));
        }

        // Merge routines
        const routineMap = new Map(base.routines.map((r) => [r.id, r]));
        for (const row of rRes.data || []) {
          const local = routineMap.get(row.id);
          if (local && local.updated_at && row.updated_at && local.updated_at > row.updated_at) continue;
          if (row.deleted_at) routineMap.delete(row.id);
          else routineMap.set(row.id, fromDbRoutine(row));
        }
        const mergedRoutines = Array.from(routineMap.values()).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

        // Merge routine logs
        const mergedLogs = clone(base.routineLog || {});
        for (const row of lRes.data || []) {
          if (!mergedLogs[row.log_date]) mergedLogs[row.log_date] = {};
          mergedLogs[row.log_date][row.routine_id] = Number(row.val || 0);
        }

        return { ...base, tasks: Array.from(taskMap.values()), routines: mergedRoutines, routineLog: mergedLogs };
      });

      localStorage.setItem(LAST_SYNC, nowIso());
      setSyncState({ status: "synced", pending: 0, online: true, error: "" });
    } catch (err) {
      setSyncState((p) => ({
        ...p,
        status: "error",
        pending: Object.keys(readQueue()).length,
        error: err?.message || "Sync failed — changes kept locally",
      }));
    } finally {
      syncingRef.current = false;
    }
  }, [user, up]);

  // Auth session + online reconnect listeners
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const u = data?.session?.user || null;
      setUser(u);
      if (u) flushAndPull(u);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      const u = session?.user || null;
      setUser(u);
      if (u) flushAndPull(u);
    });
    const onOnline = () => {
      setSyncState((p) => ({ ...p, online: true }));
      flushAndPull();
    };
    const onOffline = () => setSyncState((p) => ({ ...p, online: false, status: "offline" }));
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      sub?.subscription?.unsubscribe();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [flushAndPull]);

  const queueAndFlush = useCallback((table, key, row) => {
    const pending = enqueue(table, key, row);
    setSyncState((p) => ({ ...p, pending, status: p.online ? p.status : "offline" }));
    if (user && (typeof navigator === "undefined" || navigator.onLine)) flushAndPull();
  }, [user, flushAndPull]);

  const auth = {
    phase, hasCrypto: hasCrypto(), waitLeft,
    async create(pin) {
      const salt = randSalt(), hash = await hashPin(pin, salt);
      try { localStorage.setItem(PIN, JSON.stringify({ salt, iter: ITER, hash })); localStorage.removeItem(FAIL); } catch {}
      vt(() => setPhase("open"));
    },
    async unlock(pin) {
      if (waitLeft() > 0) return { ok: false, wait: waitLeft() };
      const r = readPin(); if (!r) { setPhase("setup"); return { ok: false }; }
      if (same(await hashPin(pin, r.salt, r.iter), r.hash)) { try { localStorage.removeItem(FAIL); } catch {} vt(() => setPhase("open")); return { ok: true }; }
      return noteFail();
    },
    async lock() { vt(() => setPhase("locked")); },
    async change(oldPin, newPin) {
      const r = readPin(); if (!r || !same(await hashPin(oldPin, r.salt, r.iter), r.hash)) return false;
      const salt = randSalt(); try { localStorage.setItem(PIN, JSON.stringify({ salt, iter: ITER, hash: await hashPin(newPin, salt) })); } catch {} return true;
    },
    reset() { try { localStorage.removeItem(PIN); localStorage.removeItem(FAIL); } catch {} setPhase("setup"); },
  };

  return [s, {
    // Cloud Email Auth + Manual Sync controls
    cloud: {
      user,
      syncState,
      configured: !!supabase,
      async signIn(email, password) {
        if (!supabase) return { error: "Supabase env vars missing" };
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        if (data?.user) await flushAndPull(data.user);
        return { ok: true };
      },
      async signUp(email, password) {
        if (!supabase) return { error: "Supabase env vars missing" };
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) return { error: error.message };
        if (data?.user && data?.session) await flushAndPull(data.user);
        return { ok: true, needsConfirm: !data?.session };
      },
      async signOut() {
        if (supabase) await supabase.auth.signOut();
        setUser(null);
        setSyncState((p) => ({ ...p, status: "idle", error: "" }));
      },
      syncNow: () => flushAndPull(),
    },

    // Generic list helpers (with offline sync hooks for routines)
    add: (k, item) => {
      const ts = nowIso();
      up((p) => {
        if (k === "routines") {
          const maxOrder = p.routines.reduce((m, r) => Math.max(m, r.sort_order ?? -1), -1);
          const nextItem = { id: uid(), ...item, sort_order: maxOrder + 1, updated_at: ts };
          queueAndFlush("routines", nextItem.id, nextItem);
          return { ...p, demo: false, routines: [...p.routines, nextItem] };
        }
        return { ...p, [k]: [{ id: uid(), ...item, updated_at: ts }, ...p[k]] };
      });
    },
    patch: (k, id, v) => {
      const ts = nowIso();
      up((p) => {
        const nextList = p[k].map((x) => {
          if (x.id !== id) return x;
          const updated = { ...x, ...v, updated_at: ts };
          if (k === "tasks" || k === "routines") queueAndFlush(k, id, updated);
          return updated;
        });
        return { ...p, demo: k === "tasks" || k === "routines" ? false : p.demo, [k]: nextList };
      });
    },
    del: (k, id) => {
      const ts = nowIso();
      up((p) => {
        const target = p[k].find((x) => x.id === id);
        if (target && (k === "tasks" || k === "routines")) {
          queueAndFlush(k, id, { ...target, updated_at: ts, deleted_at: ts });
        }
        return { ...p, [k]: p[k].filter((x) => x.id !== id) };
      });
    },
    moveRoutine: (id, dir) => {
      const ts = nowIso();
      up((p) => {
        const idx = p.routines.findIndex((r) => r.id === id);
        const swap = idx + dir;
        if (idx < 0 || swap < 0 || swap >= p.routines.length) return p;
        const arr = [...p.routines];
        [arr[idx], arr[swap]] = [arr[swap], arr[idx]];
        const normalized = arr.map((r, i) => ({ ...r, sort_order: i, updated_at: i === idx || i === swap ? ts : r.updated_at }));
        queueAndFlush("routines", normalized[idx].id, normalized[idx]);
        queueAndFlush("routines", normalized[swap].id, normalized[swap]);
        return { ...p, demo: false, routines: normalized };
      });
    },
    setLog: (k, date, id, val) => {
      const ts = nowIso();
      up((p) => {
        if (k === "routineLog") {
          queueAndFlush("routine_logs", `${id}:${date}`, { routine_id: id, log_date: date, val, updated_at: ts });
        }
        return { ...p, demo: k === "routineLog" ? false : p.demo, [k]: { ...p[k], [date]: { ...(p[k][date] || {}), [id]: val } } };
      });
    },

    // Tasks
    addTask: (t) => {
      const ts = nowIso();
      const nextTask = { id: uid(), done: false, time: "", ...t, updated_at: ts };
      up((p) => ({ ...p, demo: false, tasks: [nextTask, ...p.tasks] }));
      queueAndFlush("tasks", nextTask.id, nextTask);
    },
    toggle: (id) => {
      const ts = nowIso();
      up((p) => {
        const tasks = p.tasks.map((t) => {
          if (t.id !== id) return t;
          const updated = { ...t, done: !t.done, updated_at: ts };
          queueAndFlush("tasks", id, updated);
          return updated;
        });
        return { ...p, demo: false, tasks };
      });
    },
    delTask: (id) => {
      const ts = nowIso();
      up((p) => {
        const target = p.tasks.find((t) => t.id === id);
        if (target) queueAndFlush("tasks", id, { ...target, updated_at: ts, deleted_at: ts });
        return { ...p, tasks: p.tasks.filter((t) => t.id !== id) };
      });
    },

    // Unmigrated modules (untouched)
    money: (fn) => up((p) => ({ ...p, money: fn(clone(p.money)) })),
    plan: (fn) => up((p) => ({ ...p, plan: fn(p.plan) })),
    addEx: (name, m) => up((p) => ({ ...p, customEx: { ...p.customEx, [name]: { m, s: [] } } })),
    sess: (date, v) => up((p) => ({ ...p, sess: { ...p.sess, [date]: { ...(p.sess[date] || {}), ...v } } })),
    setTheme: (theme) => up((p) => ({ ...p, theme })),
    setAuto: (autoLock) => up((p) => ({ ...p, autoLock })),
    addExp: (e) => up((p) => ({ ...p, expenses: [{ id: uid(), ...e }, ...p.expenses] })),
    delExp: (id) => up((p) => ({ ...p, expenses: p.expenses.filter((e) => e.id !== id) })),
    saveLog: (d, v) => up((p) => ({ ...p, logs: { ...p.logs, [d]: v } })),
    setPhoto: (photo) => up((p) => ({ ...p, photo })),
    clearDemo: () => up((p) => ({ demo: false, photo: p.photo, theme: p.theme, autoLock: p.autoLock, plan: p.plan, customEx: p.customEx, money: p.money, sess: {}, tasks: [], expenses: [], logs: {}, ...EMPTY })),
  }, auth];
}