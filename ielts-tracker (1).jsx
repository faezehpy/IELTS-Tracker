import { useState, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://lwncrrzvcfxpaotuffxp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3bmNycnp2Y2Z4cGFvdHVmZnhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MjY0MzEsImV4cCI6MjA5NjMwMjQzMX0.u0IRkJbnqgHVCNGxrWjLl3mje_jMSVeX1zhjrJZ9lRw";

const sb = async (path, opts = {}) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: opts.prefer || "return=representation",
    },
    ...opts,
  });
  if (!r.ok) {
    const e = await r.text();
    throw new Error(e);
  }
  const text = await r.text();
  return text ? JSON.parse(text) : null;
};

const setupDB = async () => {
  try {
    await sb("task_completions?limit=1");
    return true;
  } catch {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sql: `
            CREATE TABLE IF NOT EXISTS task_completions (
              id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
              day_number integer NOT NULL,
              task_key text NOT NULL,
              task_label text NOT NULL,
              completed_at timestamptz DEFAULT now(),
              date_str text NOT NULL,
              UNIQUE(day_number, task_key)
            );
            ALTER TABLE task_completions ENABLE ROW LEVEL SECURITY;
            CREATE POLICY IF NOT EXISTS "allow_all" ON task_completions FOR ALL USING (true) WITH CHECK (true);
          `,
        }),
      });
      return true;
    } catch {
      return false;
    }
  }
};

// ── برنامه ۲۴۰ روز (نمونه کامل همه روزها با منطق تکرار) ──────────────────
const START_DATE = new Date("2026-06-06");
const TOTAL_DAYS = 240;

const PHASES = [
  { id: 1, name: "فاز ۱ – پایه‌سازی", days: [1, 60], color: "#4f9e6f", bg: "#e8f5ee" },
  { id: 2, name: "فاز ۲ – مهارت‌سازی", days: [61, 150], color: "#2d7dd2", bg: "#e6f1fb" },
  { id: 3, name: "فاز ۳ – شبیه‌سازی", days: [151, 240], color: "#c0392b", bg: "#fde8e7" },
];

const BOOKS = {
  grammar1: { name: "Grammar in Use Basic", total: 114, phase: 1 },
  vocab1: { name: "Oxford Word Skills Basic", total: 30, phase: 1 },
  listening1: { name: "Tactics for Listening Basic", total: 30, phase: 1 },
  reading1: { name: "Fact & Figures", total: 12, phase: 1 },
  vocab2: { name: "Oxford Word Skills Intermediate", total: 40, phase: 2 },
  cambridge10: { name: "Cambridge IELTS 10-14 Listening", total: 25, phase: 2 },
  cambridge_r: { name: "Cambridge IELTS 10-14 Reading", total: 25, phase: 2 },
  cambridge15: { name: "Cambridge IELTS 15-18 Listening", total: 19, phase: 3 },
  cambridge15r: { name: "Cambridge IELTS 15-18 Reading", total: 19, phase: 3 },
  grammar3: { name: "Grammar Review + Error Log", total: 28, phase: 3 },
  vocab3: { name: "Vocabulary Review + AWL", total: 19, phase: 3 },
};

const MILESTONES = [
  { date: "2026-06-06", label: "🚀 شروع برنامه مطالعاتی", type: "start" },
  { date: "2026-06-20", label: "📝 اولین Mock Writing", type: "check" },
  { date: "2026-07-01", label: "📊 چک‌پوینت ۱ | گرامر یونیت ۳۰", type: "check" },
  { date: "2026-07-15", label: "🎧 پایان Tactics Listening Basic", type: "done" },
  { date: "2026-08-04", label: "✅ پایان فاز ۱ | Mock Test اول", type: "phase" },
  { date: "2026-08-05", label: "🛒 خرید Cambridge IELTS 10 و 11", type: "buy" },
  { date: "2026-09-01", label: "📊 چک‌پوینت ۳ | هدف Band 6.0", type: "check" },
  { date: "2026-10-01", label: "📊 چک‌پوینت ۴ | هدف Band 6.5", type: "check" },
  { date: "2026-11-02", label: "✅ پایان فاز ۲ | هدف Band 6.5", type: "phase" },
  { date: "2026-11-03", label: "🔴 شروع فاز ۳ | شبیه‌سازی", type: "start" },
  { date: "2026-11-15", label: "📊 چک‌پوینت ۵ | هدف Band 7.0", type: "check" },
  { date: "2027-01-20", label: "🎯 ثبت‌نام آزمون IELTS", type: "exam" },
  { date: "2027-02-06", label: "🏆 پایان ۲۴۰ روز | آزمون IELTS", type: "end" },
];

// ساخت داده روز بر اساس فایل اکسل
function buildDayData(dayNum) {
  const date = new Date(START_DATE);
  date.setDate(date.getDate() + dayNum - 1);
  const dateStr = date.toISOString().split("T")[0];
  const weekDays = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];
  const dayName = weekDays[date.getDay()];

  let phase, tasks = [];

  if (dayNum <= 60) {
    phase = PHASES[0];
    // گرامر
    const grammarUnits = [1,2,3,4,5,6,8,9,10,11,12,13,15,16,17,18,19,20,22,23,24,25,26,27,29,30,31,32,33,34,36,37,38,39,40,41,43,44,45,46,47,48,50,51,52,53,54,55,57,58,59,60,61,62,64,65,66,67,68,69];
    const grammarUnit = grammarUnits[Math.min(dayNum - 1, grammarUnits.length - 1)];
    tasks.push({ key: "grammar", label: `گرامر`, detail: `Grammar in Use Basic | یونیت ${grammarUnit}`, book: "grammar1", unit: grammarUnit, duration: 30 });

    // واژگان
    const vocabUnit = Math.ceil(dayNum / 2);
    tasks.push({ key: "vocab", label: `واژگان`, detail: `Oxford Word Skills Basic | یونیت ${Math.min(vocabUnit, 30)}`, book: "vocab1", unit: Math.min(vocabUnit, 30), duration: 30 });

    // لیسنینگ
    const listenUnit = Math.ceil(dayNum / 2);
    tasks.push({ key: "listening", label: `لیسنینگ`, detail: `Tactics for Listening Basic | یونیت ${Math.min(listenUnit, 30)}`, book: "listening1", unit: Math.min(listenUnit, 30), duration: 30 });

    // تکلیف اصلی روز
    const mainTask = (dayNum % 7 === 0 || dayNum % 7 === 2)
      ? { key: "main", label: "رایتینگ", detail: "Journal Writing – یک صفحه آزاد", duration: 30 }
      : (dayNum % 7 === 1 || dayNum % 7 === 3)
      ? { key: "main", label: "اسپیکینگ", detail: "Speaking Practice + Mirror", duration: 30 }
      : { key: "main", label: "ریدینگ", detail: `Fact & Figures | یونیت ${Math.min(Math.ceil(dayNum / 5), 12)}`, book: "reading1", unit: Math.min(Math.ceil(dayNum / 5), 12), duration: 30 };
    tasks.push(mainTask);

  } else if (dayNum <= 150) {
    phase = PHASES[1];
    const d = dayNum - 60;
    const grammarUnits2 = [71,71,71,72,72,73,73,74,74,75,75,76,76,77,77,78,78,79,79,80,80,81,81,82,82,83,83,84,84,85,85,86,86,87,87,88,88,89,89,90,90,91,91,92,92,93,93,93,94,94,95,95,96,96,97,97,98,98,99,99,100,100,101,101,102,102,103,103,104,104,105,105,106,106,107,107,108,108,109,109,110,110,111,111,112,112,113,113,114,114];
    const gUnit = grammarUnits2[Math.min(d - 1, grammarUnits2.length - 1)];
    tasks.push({ key: "grammar", label: "گرامر", detail: `Grammar in Use Basic | یونیت ${gUnit}`, book: "grammar1", unit: gUnit, duration: 30 });

    const vUnit = Math.min(Math.ceil(d / 2.25), 40);
    tasks.push({ key: "vocab", label: "واژگان", detail: `Oxford Word Skills Intermediate | یونیت ${vUnit}`, book: "vocab2", unit: vUnit, duration: 30 });

    const lUnit = Math.min(Math.ceil(d / 4.5), 25);
    tasks.push({ key: "listening", label: "لیسنینگ", detail: `Cambridge IELTS 10-14 | لیسنینگ یونیت ${lUnit}`, book: "cambridge10", unit: lUnit, duration: 30 });

    const isWritingDay = d % 7 === 0 || d % 7 === 2;
    const isReadingDay = d % 7 === 1 || d % 7 === 4;
    if (isWritingDay) {
      tasks.push({ key: "main", label: "رایتینگ", detail: "IELTS Task 1 & Task 2", duration: 30 });
    } else if (isReadingDay) {
      const rUnit = Math.min(Math.ceil(d / 6), 25);
      tasks.push({ key: "main", label: "ریدینگ", detail: `Cambridge IELTS 10-14 | ریدینگ یونیت ${rUnit}`, book: "cambridge_r", unit: rUnit, duration: 30 });
    } else {
      tasks.push({ key: "main", label: "اسپیکینگ", detail: "IELTS Speaking Parts 1-3", duration: 30 });
    }

  } else {
    phase = PHASES[2];
    const d = dayNum - 150;
    const gUnit = Math.min(Math.ceil(d / 3.2), 28);
    tasks.push({ key: "grammar", label: "گرامر", detail: `Grammar Review + Error Log | یونیت ${gUnit}`, book: "grammar3", unit: gUnit, duration: 30 });

    const vUnit = Math.min(Math.ceil(d / 4.75), 19);
    tasks.push({ key: "vocab", label: "واژگان", detail: `Vocabulary Review + AWL | یونیت ${vUnit}`, book: "vocab3", unit: vUnit, duration: 30 });

    const lUnit = Math.min(Math.ceil(d / 4.7), 19);
    tasks.push({ key: "listening", label: "لیسنینگ", detail: `Cambridge IELTS 15-18 | لیسنینگ یونیت ${lUnit}`, book: "cambridge15", unit: lUnit, duration: 30 });

    const isWritingDay = d % 7 === 0 || d % 7 === 6;
    const isReadingDay = d % 7 === 1 || d % 7 === 4;
    if (isWritingDay) {
      tasks.push({ key: "main", label: "رایتینگ", detail: "Mock Writing + Correction", duration: 30 });
    } else if (isReadingDay) {
      const rUnit = Math.min(Math.ceil(d / 4.7), 19);
      tasks.push({ key: "main", label: "ریدینگ", detail: `Cambridge IELTS 15-18 | ریدینگ یونیت ${rUnit}`, book: "cambridge15r", unit: rUnit, duration: 30 });
    } else {
      tasks.push({ key: "main", label: "اسپیکینگ", detail: "Mock Speaking + Recording", duration: 30 });
    }
  }

  return { dayNum, dateStr, dayName, phase, tasks };
}

function getTodayDayNumber() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(START_DATE);
  start.setHours(0, 0, 0, 0);
  const diff = Math.floor((today - start) / 86400000) + 1;
  return Math.max(1, Math.min(diff, TOTAL_DAYS));
}

function getDaysUntilDeadline() {
  const deadline = new Date("2027-02-06");
  const today = new Date();
  return Math.max(0, Math.ceil((deadline - today) / 86400000));
}

// ── Styles ──────────────────────────────────────────────────────────────────
const FONT = "'Vazirmatn', sans-serif";
const C = {
  bg: "#0f1117",
  card: "#1a1d26",
  card2: "#21253a",
  border: "#2a2f45",
  text: "#e8eaf0",
  muted: "#7a8199",
  accent: "#5c7cfa",
  green: "#4caf80",
  amber: "#f0a040",
  red: "#e05555",
  purple: "#9b72cf",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.bg}; color: ${C.text}; font-family: ${FONT}; direction: rtl; min-height: 100vh; }
  ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: ${C.bg}; } ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
  .app { max-width: 900px; margin: 0 auto; padding: 24px 16px 60px; }
  .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; }
  .logo { font-size: 22px; font-weight: 700; color: ${C.accent}; letter-spacing: -0.5px; }
  .logo span { color: ${C.text}; font-weight: 300; }
  .streak { display: flex; align-items: center; gap: 8px; background: ${C.card}; border: 1px solid ${C.border}; border-radius: 40px; padding: 8px 16px; font-size: 14px; font-weight: 600; color: ${C.amber}; }
  .tabs { display: flex; gap: 4px; background: ${C.card}; border-radius: 12px; padding: 4px; margin-bottom: 24px; border: 1px solid ${C.border}; }
  .tab { flex: 1; padding: 10px; text-align: center; border-radius: 9px; cursor: pointer; font-family: ${FONT}; font-size: 14px; font-weight: 500; border: none; background: transparent; color: ${C.muted}; transition: all .2s; }
  .tab.active { background: ${C.accent}; color: #fff; }
  .card { background: ${C.card}; border: 1px solid ${C.border}; border-radius: 16px; padding: 20px; margin-bottom: 16px; }
  .card-title { font-size: 13px; color: ${C.muted}; margin-bottom: 12px; font-weight: 500; display: flex; align-items: center; gap: 6px; }
  .phase-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; }
  .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }
  .stat { background: ${C.card2}; border-radius: 12px; padding: 14px; text-align: center; }
  .stat-num { font-size: 26px; font-weight: 700; line-height: 1; margin-bottom: 4px; }
  .stat-label { font-size: 12px; color: ${C.muted}; }
  .task-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid ${C.border}; cursor: pointer; transition: background .15s; }
  .task-row:last-child { border-bottom: none; }
  .task-row:hover { background: rgba(255,255,255,.03); border-radius: 8px; padding-right: 8px; padding-left: 8px; }
  .checkbox { width: 24px; height: 24px; border-radius: 8px; border: 2px solid ${C.border}; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all .2s; }
  .checkbox.done { background: ${C.green}; border-color: ${C.green}; }
  .task-info { flex: 1; }
  .task-name { font-size: 15px; font-weight: 600; margin-bottom: 3px; }
  .task-detail { font-size: 12px; color: ${C.muted}; }
  .task-time { font-size: 12px; color: ${C.muted}; background: ${C.card2}; padding: 4px 10px; border-radius: 20px; flex-shrink: 0; }
  .missed-banner { background: rgba(224,85,85,.12); border: 1px solid rgba(224,85,85,.3); border-radius: 12px; padding: 14px 18px; margin-bottom: 16px; display: flex; align-items: center; gap: 10px; font-size: 14px; color: ${C.red}; }
  .progress-bar { height: 8px; background: ${C.card2}; border-radius: 4px; overflow: hidden; margin-top: 8px; }
  .progress-fill { height: 100%; border-radius: 4px; transition: width .5s ease; }
  .book-row { padding: 14px 0; border-bottom: 1px solid ${C.border}; }
  .book-row:last-child { border-bottom: none; }
  .book-name { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
  .book-meta { font-size: 12px; color: ${C.muted}; margin-bottom: 8px; }
  .milestone-item { display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-bottom: 1px dashed ${C.border}; }
  .milestone-item:last-child { border-bottom: none; }
  .milestone-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 4px; flex-shrink: 0; }
  .milestone-text { font-size: 13px; flex: 1; }
  .milestone-date { font-size: 11px; color: ${C.muted}; margin-top: 2px; }
  .weekly-card { background: ${C.card2}; border-radius: 12px; padding: 16px; margin-bottom: 12px; }
  .weekly-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .skill-bars { display: flex; flex-direction: column; gap: 8px; }
  .skill-bar-row { display: flex; align-items: center; gap: 10px; font-size: 13px; }
  .skill-bar-label { width: 60px; color: ${C.muted}; }
  .skill-bar-track { flex: 1; height: 6px; background: ${C.border}; border-radius: 3px; }
  .skill-bar-fill { height: 100%; border-radius: 3px; }
  .btn { padding: 10px 20px; border-radius: 10px; border: none; font-family: ${FONT}; font-size: 14px; font-weight: 600; cursor: pointer; transition: all .2s; }
  .btn-primary { background: ${C.accent}; color: #fff; }
  .btn-primary:hover { background: #4a6be8; }
  .btn-outline { background: transparent; color: ${C.muted}; border: 1px solid ${C.border}; }
  .btn-outline:hover { color: ${C.text}; border-color: ${C.muted}; }
  .half-mode-row { display: flex; gap: 8px; margin-bottom: 16px; }
  .day-nav { display: flex; align-items: center; gap: 10px; }
  .day-nav button { background: ${C.card2}; border: 1px solid ${C.border}; color: ${C.text}; border-radius: 8px; width: 32px; height: 32px; cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center; }
  .day-nav button:disabled { opacity: 0.3; cursor: not-allowed; }
  .loading { display: flex; align-items: center; justify-content: center; height: 200px; color: ${C.muted}; font-size: 15px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner { width: 20px; height: 20px; border: 2px solid ${C.border}; border-top-color: ${C.accent}; border-radius: 50%; animation: spin .7s linear infinite; margin-left: 10px; }
`;

// ── Component ────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [viewDay, setViewDay] = useState(getTodayDayNumber());
  const [completions, setCompletions] = useState({});
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(false);
  const [halfMode, setHalfMode] = useState(false);
  const [weeklyData, setWeeklyData] = useState(null);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [weeklyText, setWeeklyText] = useState("");

  const todayDay = getTodayDayNumber();
  const dayData = buildDayData(viewDay);

  // Load completions from Supabase
  const loadCompletions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await sb("task_completions?select=day_number,task_key,completed_at&order=day_number");
      const map = {};
      (data || []).forEach(r => {
        if (!map[r.day_number]) map[r.day_number] = {};
        map[r.day_number][r.task_key] = r.completed_at;
      });
      setCompletions(map);
    } catch {
      setDbError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setupDB().then(() => loadCompletions());
  }, [loadCompletions]);

  const toggleTask = async (task) => {
    const done = completions[viewDay]?.[task.key];
    const key = `${viewDay}-${task.key}`;

    if (done) {
      // Delete
      setCompletions(prev => {
        const n = { ...prev };
        if (n[viewDay]) { delete n[viewDay][task.key]; }
        return n;
      });
      try {
        await sb(`task_completions?day_number=eq.${viewDay}&task_key=eq.${task.key}`, {
          method: "DELETE",
          prefer: "return=minimal",
        });
      } catch { loadCompletions(); }
    } else {
      // Insert
      const now = new Date().toISOString();
      setCompletions(prev => ({
        ...prev,
        [viewDay]: { ...(prev[viewDay] || {}), [task.key]: now },
      }));
      try {
        await sb("task_completions", {
          method: "POST",
          body: JSON.stringify({
            day_number: viewDay,
            task_key: task.key,
            task_label: task.detail,
            date_str: dayData.dateStr,
          }),
        });
      } catch { loadCompletions(); }
    }
  };

  // Streak calculation
  const streak = (() => {
    let s = 0;
    let d = todayDay;
    while (d >= 1) {
      const dc = completions[d];
      const dayD = buildDayData(d);
      const allDone = dayD.tasks.every(t => dc?.[t.key]);
      if (allDone) { s++; d--; }
      else if (d === todayDay) { d--; } // today not done yet
      else break;
    }
    return s;
  })();

  // Missed days
  const missedDays = (() => {
    const m = [];
    for (let d = 1; d < todayDay; d++) {
      const dc = completions[d];
      const dayD = buildDayData(d);
      const doneCnt = dayD.tasks.filter(t => dc?.[t.key]).length;
      if (doneCnt === 0) m.push(d);
    }
    return m;
  })();

  // Book progress
  const bookProgress = (() => {
    const bp = {};
    Object.values(completions).forEach(dayComp => {
      // We need to know which units were done per book — infer from day completions
    });
    // Compute from all completed tasks
    const unitsDone = {};
    for (let d = 1; d <= todayDay; d++) {
      const dc = completions[d];
      if (!dc) continue;
      const dayD = buildDayData(d);
      dayD.tasks.forEach(t => {
        if (dc[t.key] && t.book && t.unit) {
          if (!unitsDone[t.book]) unitsDone[t.book] = new Set();
          unitsDone[t.book].add(t.unit);
        }
      });
    }
    Object.keys(BOOKS).forEach(bk => {
      bp[bk] = { ...BOOKS[bk], done: unitsDone[bk]?.size || 0 };
    });
    return bp;
  })();

  // Weekly Claude review
  const loadWeeklyReview = async () => {
    setWeeklyLoading(true);
    setWeeklyText("");
    const startD = Math.max(1, todayDay - 6);
    const summary = [];
    for (let d = startD; d <= todayDay; d++) {
      const dc = completions[d];
      const dd = buildDayData(d);
      const done = dd.tasks.filter(t => dc?.[t.key]).map(t => t.label);
      const missed = dd.tasks.filter(t => !dc?.[t.key]).map(t => t.label);
      summary.push(`روز ${d} (${dd.dayName}): انجام‌شده=[${done.join(",")}] نشده=[${missed.join(",")}]`);
    }

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `تو یه دستیار یادگیری زبان انگلیسی هستی. برنامه مطالعاتی این دانش‌آموز برای رسیدن به IELTS Band 7 هست.

خلاصه هفته گذشته:
${summary.join("\n")}

روز امروز: ${todayDay} از ۲۴۰
Streak: ${streak} روز متوالی
روزهای از دست رفته کل: ${missedDays.length}

یه بررسی هفتگی کوتاه و انگیزه‌بخش فارسی بنویس (حداکثر ۱۵۰ کلمه) شامل:
۱. چه مهارت‌هایی بیشتر انجام شدن
۲. کجا ضعیف‌تر بودم
۳. یه پیشنهاد مشخص برای هفته بعد
۴. یه جمله انگیزشی در پایان`
          }]
        })
      });
      const data = await res.json();
      setWeeklyText(data.content?.[0]?.text || "خطا در دریافت بررسی هفتگی");
    } catch {
      setWeeklyText("خطا در اتصال به Claude. لطفاً دوباره تلاش کن.");
    }
    setWeeklyLoading(false);
  };

  const tasksToShow = halfMode
    ? dayData.tasks.slice(0, 2)
    : dayData.tasks;

  const completedToday = tasksToShow.filter(t => completions[viewDay]?.[t.key]).length;
  const totalToday = tasksToShow.length;
  const progressPct = totalToday ? Math.round((completedToday / totalToday) * 100) : 0;

  if (loading) return (
    <>
      <style>{css}</style>
      <div className="loading">در حال بارگذاری... <div className="spinner" /></div>
    </>
  );

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {/* Header */}
        <div className="header">
          <div className="logo">IELTS<span> Tracker</span></div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {dbError && <span style={{ color: C.red, fontSize: 12 }}>⚠ خطای اتصال</span>}
            <div className="streak">🔥 {streak} روز</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {[["dashboard", "📅 داشبورد"], ["tracking", "📊 پیشرفت"], ["milestones", "🏆 مایلستون‌ها"]].map(([id, label]) => (
            <button key={id} className={`tab${tab === id ? " active" : ""}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        {/* ── DASHBOARD TAB ── */}
        {tab === "dashboard" && (
          <>
            {/* Stats */}
            <div className="stats-grid">
              <div className="stat">
                <div className="stat-num" style={{ color: C.accent }}>{todayDay}</div>
                <div className="stat-label">روز از ۲۴۰</div>
              </div>
              <div className="stat">
                <div className="stat-num" style={{ color: C.amber }}>{getDaysUntilDeadline()}</div>
                <div className="stat-label">روز تا آزمون</div>
              </div>
              <div className="stat">
                <div className="stat-num" style={{ color: missedDays.length > 0 ? C.red : C.green }}>{missedDays.length}</div>
                <div className="stat-label">روز جا مونده</div>
              </div>
            </div>

            {/* Missed banner */}
            {missedDays.length > 0 && (
              <div className="missed-banner">
                ⚠️ {missedDays.length} روز انجام نشده — فردا {Math.min(missedDays.length, 2)} تسک اضافه داری
              </div>
            )}

            {/* Phase info */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-title">📍 موقعیت فعلی</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <div className="phase-badge" style={{ background: dayData.phase.bg, color: dayData.phase.color }}>
                  {dayData.phase.name}
                </div>
                <div style={{ fontSize: 13, color: C.muted }}>
                  {Math.round((todayDay / TOTAL_DAYS) * 100)}٪ از کل برنامه
                </div>
              </div>
              <div className="progress-bar" style={{ marginTop: 12 }}>
                <div className="progress-fill" style={{ width: `${(todayDay / TOTAL_DAYS) * 100}%`, background: dayData.phase.color }} />
              </div>
            </div>

            {/* Day selector */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div className="card-title" style={{ margin: 0 }}>
                  {viewDay === todayDay ? "📌 برنامه امروز" : `📅 روز ${viewDay}`} — {dayData.dayName} {dayData.dateStr}
                </div>
                <div className="day-nav">
                  <button onClick={() => setViewDay(v => Math.max(1, v - 1))} disabled={viewDay <= 1}>‹</button>
                  <button onClick={() => setViewDay(todayDay)} style={{ fontSize: 11, width: "auto", padding: "0 8px" }}>امروز</button>
                  <button onClick={() => setViewDay(v => Math.min(TOTAL_DAYS, v + 1))} disabled={viewDay >= TOTAL_DAYS}>›</button>
                </div>
              </div>

              {/* Half mode */}
              {viewDay === todayDay && (
                <div className="half-mode-row">
                  <button className={`btn ${!halfMode ? "btn-primary" : "btn-outline"}`} onClick={() => setHalfMode(false)}>
                    ۲ ساعت کامل (۴ تسک)
                  </button>
                  <button className={`btn ${halfMode ? "btn-primary" : "btn-outline"}`} onClick={() => setHalfMode(true)}>
                    ۱ ساعت (۲ تسک مهم)
                  </button>
                </div>
              )}

              {/* Progress */}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.muted, marginBottom: 8 }}>
                <span>{completedToday} از {totalToday} تسک</span>
                <span style={{ color: progressPct === 100 ? C.green : C.accent }}>{progressPct}٪</span>
              </div>
              <div className="progress-bar" style={{ marginBottom: 16 }}>
                <div className="progress-fill" style={{ width: `${progressPct}%`, background: progressPct === 100 ? C.green : C.accent }} />
              </div>

              {/* Tasks */}
              {tasksToShow.map((task, i) => {
                const done = !!completions[viewDay]?.[task.key];
                const colors = [C.accent, C.green, C.purple, C.amber];
                return (
                  <div key={task.key} className="task-row" onClick={() => toggleTask(task)}>
                    <div className={`checkbox${done ? " done" : ""}`} style={{ borderColor: done ? C.green : colors[i] }}>
                      {done && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <div className="task-info">
                      <div className="task-name" style={{ color: done ? C.muted : C.text, textDecoration: done ? "line-through" : "none" }}>
                        {task.label}
                      </div>
                      <div className="task-detail">{task.detail}</div>
                    </div>
                    <div className="task-time">{task.duration} دقیقه</div>
                  </div>
                );
              })}

              {progressPct === 100 && (
                <div style={{ textAlign: "center", marginTop: 16, padding: "12px", background: "rgba(76,175,128,.12)", borderRadius: 10, color: C.green, fontWeight: 600 }}>
                  🎉 روز کامل شد! عالی بودی
                </div>
              )}
            </div>

            {/* Weekly Review */}
            <div className="card">
              <div className="card-title">🤖 بررسی هفتگی با Claude</div>
              {weeklyText ? (
                <div style={{ fontSize: 14, lineHeight: 1.9, color: C.text, whiteSpace: "pre-wrap" }}>{weeklyText}</div>
              ) : (
                <div style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>هر هفته Claude پیشرفتت رو تحلیل می‌کنه و پیشنهاد میده.</div>
              )}
              <button className="btn btn-primary" style={{ marginTop: 12, width: "100%" }} onClick={loadWeeklyReview} disabled={weeklyLoading}>
                {weeklyLoading ? "در حال تحلیل..." : weeklyText ? "🔄 بررسی مجدد" : "📊 دریافت بررسی هفتگی"}
                {weeklyLoading && <div className="spinner" style={{ display: "inline-block" }} />}
              </button>
            </div>
          </>
        )}

        {/* ── TRACKING TAB ── */}
        {tab === "tracking" && (
          <>
            <div className="card">
              <div className="card-title">📚 پیشرفت منابع</div>
              {Object.entries(bookProgress).map(([key, book]) => {
                const pct = Math.min(100, Math.round((book.done / book.total) * 100));
                const phaseColors = [C.green, C.accent, C.red];
                const color = phaseColors[book.phase - 1];
                return (
                  <div key={key} className="book-row">
                    <div className="book-name">{book.name}</div>
                    <div className="book-meta">
                      {book.done} از {book.total} یونیت • {pct}٪ • فاز {book.phase}
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Skill breakdown */}
            <div className="card">
              <div className="card-title">🎯 تفکیک مهارت‌ها (کل برنامه)</div>
              {(() => {
                const skills = { grammar: 0, vocab: 0, listening: 0, main: 0 };
                Object.entries(completions).forEach(([d, dc]) => {
                  Object.keys(skills).forEach(sk => { if (dc[sk]) skills[sk]++; });
                });
                const max = Math.max(...Object.values(skills), 1);
                const labels = { grammar: "گرامر", vocab: "واژگان", listening: "لیسنینگ", main: "مهارت اصلی" };
                const colors = { grammar: C.accent, vocab: C.green, listening: C.purple, main: C.amber };
                return (
                  <div className="skill-bars">
                    {Object.entries(skills).map(([sk, cnt]) => (
                      <div key={sk} className="skill-bar-row">
                        <div className="skill-bar-label">{labels[sk]}</div>
                        <div className="skill-bar-track">
                          <div className="skill-bar-fill" style={{ width: `${(cnt / max) * 100}%`, background: colors[sk] }} />
                        </div>
                        <div style={{ fontSize: 12, color: C.muted, minWidth: 30, textAlign: "left" }}>{cnt}</div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Completion heatmap (last 30 days) */}
            <div className="card">
              <div className="card-title">📅 ۳۰ روز اخیر</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {Array.from({ length: 30 }, (_, i) => {
                  const d = Math.max(1, todayDay - 29 + i);
                  const dc = completions[d];
                  const dd = buildDayData(d);
                  const done = dd.tasks.filter(t => dc?.[t.key]).length;
                  const pct = done / dd.tasks.length;
                  const bg = pct === 1 ? C.green : pct > 0 ? C.amber : d > todayDay ? C.card2 : "#3a1a1a";
                  return (
                    <div key={d} onClick={() => { setViewDay(d); setTab("dashboard"); }}
                      title={`روز ${d}`}
                      style={{ width: 28, height: 28, borderRadius: 6, background: bg, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "rgba(255,255,255,.5)" }}>
                      {d}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 12, fontSize: 11, color: C.muted }}>
                <span><span style={{ background: C.green, borderRadius: 3, padding: "2px 8px", marginLeft: 4 }}> </span>کامل</span>
                <span><span style={{ background: C.amber, borderRadius: 3, padding: "2px 8px", marginLeft: 4 }}> </span>ناقص</span>
                <span><span style={{ background: "#3a1a1a", borderRadius: 3, padding: "2px 8px", marginLeft: 4 }}> </span>انجام نشده</span>
              </div>
            </div>
          </>
        )}

        {/* ── MILESTONES TAB ── */}
        {tab === "milestones" && (
          <div className="card">
            <div className="card-title">🏆 رویدادها و چک‌پوینت‌ها</div>
            {MILESTONES.map((m, i) => {
              const mDate = new Date(m.date);
              const today = new Date();
              const isPast = mDate < today;
              const isNear = !isPast && (mDate - today) < 14 * 86400000;
              const typeColors = {
                start: C.green, phase: C.purple, check: C.accent,
                buy: C.amber, exam: C.red, end: C.green, done: C.green,
              };
              const color = typeColors[m.type] || C.muted;
              return (
                <div key={i} className="milestone-item">
                  <div className="milestone-dot" style={{ background: isPast ? "#333" : color, border: isNear ? `2px solid ${color}` : "none" }} />
                  <div>
                    <div className="milestone-text" style={{ color: isPast ? C.muted : C.text, textDecoration: isPast ? "line-through" : "none" }}>
                      {m.label}
                      {isNear && <span style={{ marginRight: 8, fontSize: 11, background: color, color: "#000", borderRadius: 10, padding: "1px 7px" }}>زود!</span>}
                    </div>
                    <div className="milestone-date">{m.date}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
