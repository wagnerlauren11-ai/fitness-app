// Progress view (checklist step 4.10): everything from the exercise trackers in one place.

// Every day you did something: workout minutes, an activity log, or a step-by-step entry
function activeDays() {
  const days = {};
  const add = (ts, what) => { const k = dayKey(ts); (days[k] = days[k] || new Set()).add(what); };
  store.data.workouts.forEach(w => add(w.ts, w.type || "Workout"));
  Object.entries(store.data.programs || {}).forEach(([id, p]) => {
    const ex = findExercise(id);
    if (ex) p.log.forEach(e => add(e.ts, ex.day));
  });
  Object.entries(store.data.checks || {}).forEach(([k, l]) => { if (l.length) (days[k] = days[k] || new Set()).add("Pelvic floor"); });
  return days;
}

function minutesOn(key) {
  return onDay(store.data.workouts, key).reduce((s, w) => s + (w.minutes || 0), 0);
}

function calendarGrid(days) {
  // Last 5 weeks, Sunday to Saturday
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today); start.setDate(today.getDate() - today.getDay() - 28);
  const head = ["S", "M", "T", "W", "T", "F", "S"].map(l => `<div class="cal-head">${l}</div>`).join("");
  let cells = "";
  for (let i = 0; i < 35; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = dayKey(d.getTime());
    const future = d > today;
    const what = days[k] ? [...days[k]] : [];
    const lvl = what.length >= 2 ? 2 : what.length;
    cells += `<div class="cal-cell lvl${future ? "-f" : lvl}${k === dayKey() ? " today" : ""}" title="${k}${what.length ? ": " + what.join(", ") : ""}">${d.getDate()}</div>`;
  }
  return `<div class="cal">${head}${cells}</div>`;
}

function minutesWeek() {
  const vals = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    vals.push({ d, n: minutesOn(dayKey(d.getTime())) });
  }
  const top = Math.max(60, ...vals.map(v => v.n));
  return `<div class="week">${vals.map((v, i) => `
    <div class="week-day${i === 6 ? " today" : ""}" title="${v.n} min">
      <div class="week-num">${v.n || ""}</div>
      <div class="week-bar"><div class="week-fill hit" style="height:${Math.round(v.n / top * 100)}%"></div></div>
      <div class="week-label">${v.d.toLocaleDateString(undefined, { weekday: "narrow" })}</div>
    </div>`).join("")}</div>`;
}

function progressPage() {
  const days = activeDays();
  const weekAgo = new Date(); weekAgo.setHours(0, 0, 0, 0); weekAgo.setDate(weekAgo.getDate() - 6);
  const daysThisWeek = Object.keys(days).filter(k => k >= dayKey(weekAgo.getTime())).length;
  const minsThisWeek = store.data.workouts.filter(w => w.ts >= weekAgo.getTime()).reduce((s, w) => s + (w.minutes || 0), 0);

  // Step-by-step programs
  const all = exercises.filter(e => Object.values(DAY_IDS).includes(e.day)).map(e => ({ e, d: deriveProgram(e) }));
  const monthAgo = Date.now() - 30 * 86400000;
  const masteredRecent = [];
  all.forEach(({ e, d }) => d.steps.forEach(s => { if (s.mastered) masteredRecent.push({ e, s }); }));
  masteredRecent.sort((a, b) => b.s.mastered - a.s.mastered);
  const last30 = masteredRecent.filter(x => x.s.mastered >= monthAgo).length;

  const typeOf = e => Object.keys(DAY_IDS).find(k => DAY_IDS[k] === e.day);
  const byDay = Object.keys(DAY_IDS).map(id => {
    const list = all.filter(x => x.e.day === DAY_IDS[id]);
    const done = list.reduce((s, x) => s + x.d.masteredCount, 0);
    const total = list.reduce((s, x) => s + x.e.steps.length, 0);
    const progs = list.filter(x => x.d.allMastered).length;
    return { id, t: EXERCISE_TYPES.find(t => t.id === id), done, total, progs, count: list.length };
  });

  const working = all.filter(x => x.d.started && !x.d.allMastered)
    .map(x => ({ ...x, lastTs: Math.max(...program(exId(x.e)).log.map(l => l.ts)) }))
    .sort((a, b) => b.lastTs - a.lastTs);
  const rcList = all.filter(x => x.d.allMastered).sort((a, b) => a.d.rcDue - b.d.rcDue);

  const link = x => `go('/exercise/${typeOf(x.e)}/${exId(x.e)}')`;

  return `
    ${backButton("/exercise", "Exercise")}
    <h1>📈 Progress</h1>

    <div class="stat-grid">
      <div class="stat-card mini"><div class="mini-big">${daysThisWeek}</div><div class="mini-label">active days<br>last 7 days</div></div>
      <div class="stat-card mini"><div class="mini-big">${minsThisWeek}</div><div class="mini-label">workout min<br>last 7 days</div></div>
      <div class="stat-card mini"><div class="mini-big">${last30}</div><div class="mini-label">steps mastered<br>last 30 days</div></div>
    </div>

    <h2>Last 5 weeks</h2>
    ${calendarGrid(days)}
    <div class="cal-key"><span class="cal-cell lvl1"></span> one thing <span class="cal-cell lvl2"></span> two or more</div>

    <h2>Workout minutes this week</h2>
    ${minutesWeek()}

    <h2>Steps mastered</h2>
    <div class="form-card prog-days">
      ${byDay.map(b => `
        <button class="prog-day" onclick="go('/exercise/${b.id}')">
          <span class="prog-top"><span>${b.t.icon} ${b.t.label}</span><span class="prog-num">${b.done} / ${b.total}${b.progs ? ` · ${b.progs} of ${b.count} programs 🎉` : ""}</span></span>
          <span class="progress"><span class="progress-fill hit" style="width:${b.total ? Math.round(b.done / b.total * 100) : 0}%"></span></span>
        </button>`).join("")}
    </div>

    <h2>Working on</h2>
    ${working.length ? `<div class="list">${working.slice(0, 8).map(x => {
      const s = x.d.steps[x.d.current];
      return `
      <button class="row" onclick="${link(x)}">
        <span class="ex-main"><span class="label">${esc(x.e.name)}</span>
          <span class="sub">${esc(s.label)} · ${s.introduced ? `introduced ${fmtDate(s.introduced)}` : "baseline next"} · last ${fmtDate(x.lastTs)}</span></span>
        <span class="chev">›</span>
      </button>`;
    }).join("")}</div>` : `<p class="empty">Nothing started yet. Pick an exercise and record a baseline.</p>`}

    <h2>Recently mastered</h2>
    ${masteredRecent.length ? `<div class="entries">${masteredRecent.slice(0, 8).map(x => `
      <div class="entry log-entry">
        <div class="bp-entry-main"><div class="log-line"><strong>${esc(x.s.label)}</strong> · ${esc(x.e.name)}</div></div>
        <span class="entry-time">${fmtDate(x.s.mastered)}</span>
      </div>`).join("")}</div>` : `<p class="empty">Mastered steps will show up here.</p>`}

    ${rcList.length ? `
      <h2>Retention checks</h2>
      <div class="list">${rcList.map(x => {
        const last = x.d.rc[x.d.rc.length - 1];
        const due = x.d.rcDue <= Date.now();
        return `
        <button class="row" onclick="${link(x)}">
          <span class="ex-main"><span class="label">${esc(x.e.name)}</span>
            <span class="sub">${last ? `${last.result === "+" ? "✓ Passed" : "✗ Not passed"} ${fmtDate(last.ts)} · ` : ""}${due ? "<strong>Due now</strong>" : `Due ${fmtDate(x.d.rcDue)}`}</span></span>
          <span class="chev">›</span>
        </button>`;
      }).join("")}</div>` : ""}`;
}
