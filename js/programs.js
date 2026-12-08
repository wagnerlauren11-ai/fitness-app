// Step-by-step programs (ABA task-analysis style) for Push, Pull, Legs, Core, and Endurance.
// Each exercise has steps (weights, reps, times). For each step you record:
//   Baseline (+ = mastered the same day, − = introduced), then practice sessions until mastered.
// Everything shown is worked out from a simple log, so "Undo" just removes the last entry.

const DAY_IDS = { push: "Push", pull: "Pull", legs: "Legs", core: "Core", endurance: "Endurance" };

function exId(ex) {
  return ex.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function findExercise(id) {
  return exercises.find(e => exId(e) === id);
}

function program(id) {
  if (!store.data.programs) store.data.programs = {};
  if (!store.data.programs[id]) store.data.programs[id] = { log: [] };
  return store.data.programs[id];
}

function criteriaFor(ex) {
  const saved = (store.data.programs && store.data.programs[exId(ex)] && store.data.programs[exId(ex)].criteria) || {};
  return { sessionsToMaster: 1, retentionWeeks: 4, ...ex.criteria, ...saved };
}

// ---------- work out the chart from the log ----------
function deriveProgram(ex) {
  const prog = (store.data.programs && store.data.programs[exId(ex)]) || { log: [] };
  const crit = criteriaFor(ex);
  const need = Math.max(1, Number(crit.sessionsToMaster) || 1);
  const steps = ex.steps.map(label => ({ label, baseline: null, introduced: null, mastered: null, sessions: 0, passes: 0 }));
  const rc = [];
  [...prog.log].sort((a, b) => a.ts - b.ts).forEach(e => {
    if (e.kind === "rc") { rc.push(e); return; }
    const s = steps[e.step];
    if (!s) return;
    if (e.kind === "baseline" && !s.baseline) {
      s.baseline = { ts: e.ts, result: e.result };
      if (e.result === "+") s.mastered = s.mastered || e.ts;
      else s.introduced = s.introduced || e.ts;
    } else if (e.kind === "session") {
      s.introduced = s.introduced || e.ts;
      s.sessions++;
      if (e.result === "+") s.passes++;
      if (s.passes >= need && !s.mastered) s.mastered = e.ts;
    }
  });
  const current = steps.findIndex(s => !s.mastered);
  const masteredCount = steps.filter(s => s.mastered).length;
  const allMastered = current === -1;
  const programMasteredTs = allMastered ? Math.max(...steps.map(s => s.mastered)) : null;
  const rcDue = programMasteredTs ? programMasteredTs + (Number(crit.retentionWeeks) || 4) * 7 * 86400000 : null;
  const started = prog.log.some(e => e.kind !== "rc");
  return { steps, current, masteredCount, allMastered, programMasteredTs, rcDue, rc, started, need, crit };
}

function programStatus(ex) {
  const d = deriveProgram(ex);
  if (d.allMastered) {
    const lastRc = d.rc[d.rc.length - 1];
    if (lastRc) return { key: lastRc.result === "+" ? "done" : "progress", text: lastRc.result === "+" ? "Mastered · RC ✓" : "RC not passed" };
    return { key: "done", text: "Mastered" };
  }
  if (!d.started) return { key: "new", text: "Not started" };
  const s = d.steps[d.current];
  const phase = s.introduced ? "Introduced" : "Next: baseline";
  return { key: "progress", text: `${s.label} · ${phase}` };
}

// Turn "20 lbs above bodyweight", "3/4 of bodyweight", etc. into a number using your latest weight
function bodyweightGoal(text) {
  const w = latestWeight();
  if (!w || !text) return null;
  const t = text.toLowerCase();
  if (!t.includes("bodyweight")) return null;
  let m;
  if ((m = t.match(/(\d+)\s*(?:lbs?|pounds?)\s*above/))) return { lbs: Math.round(w + Number(m[1])), w };
  if ((m = t.match(/(\d+)\s*\/\s*(\d+)\s*of/))) return { lbs: Math.round(w * m[1] / m[2]), w };
  if (t.includes("half")) return { lbs: Math.round(w / 2), w };
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*x\s*bodyweight/))) return { lbs: Math.round(w * Number(m[1])), w };
  if (/^\s*bodyweight\.?\s*$/.test(t)) return { lbs: Math.round(w), w };
  return null;
}

// ---------- actions ----------
function logDateTs() {
  const v = document.getElementById("p-date") && document.getElementById("p-date").value;
  if (!v || v === dayKey()) return Date.now();
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0).getTime();
}

function addProgramEntry(id, entry) {
  const p = program(id);
  let ts = logDateTs();
  while (p.log.some(e => e.ts === ts)) ts++;
  p.log.push({ ts, ...entry });
  store.save();
  render(true);
}

function recordBaseline(id, step, result) { addProgramEntry(id, { kind: "baseline", step, result }); }
function recordSession(id, step, result) { addProgramEntry(id, { kind: "session", step, result }); }
function recordRC(id, result) { addProgramEntry(id, { kind: "rc", result }); }

function undoProgram(id) {
  const p = program(id);
  if (!p.log.length) return;
  const last = p.log.reduce((a, b) => (a.ts > b.ts ? a : b));
  if (!confirm("Undo the last entry for this exercise?")) return;
  p.log = p.log.filter(e => e !== last);
  store.save();
  render(true);
}

let editingCriteria = null; // exercise id being edited

function editCriteria(id) { editingCriteria = id; render(true); }
function cancelCriteria() { editingCriteria = null; render(true); }

function saveCriteria(id) {
  const get = k => document.getElementById(`c-${k}`).value.trim();
  const num = k => (get(k) === "" ? null : Number(get(k)));
  const err = document.getElementById("c-err");
  const c = {
    sets: num("sets"),
    repsPerSet: get("reps") === "" ? null : (isNaN(Number(get("reps"))) ? get("reps") : Number(get("reps"))),
    sessionsToMaster: num("sessions"),
    programMastery: get("mastery"),
    retentionWeeks: num("rc"),
    afterMastery: get("after"),
  };
  if (c.sets !== null && !(c.sets >= 1 && c.sets <= 20)) { err.textContent = "Sets should be 1–20"; return; }
  if (!(c.sessionsToMaster >= 1 && c.sessionsToMaster <= 10)) { err.textContent = "Sessions to master should be 1–10"; return; }
  if (!(c.retentionWeeks >= 1 && c.retentionWeeks <= 52)) { err.textContent = "Retention check should be 1–52 weeks"; return; }
  program(id).criteria = c;
  store.save();
  editingCriteria = null;
  render(true);
}

function resetCriteria(id) {
  if (!confirm("Go back to the original criteria from your Numbers chart?")) return;
  delete program(id).criteria;
  store.save();
  editingCriteria = null;
  render(true);
}

function saveWorkoutMinutes(day) {
  const input = document.getElementById("wk-min");
  const err = document.getElementById("wk-err");
  const m = Math.round(Number(input.value));
  if (!(m >= 1 && m <= 600)) { err.textContent = "Enter minutes between 1 and 600"; return; }
  store.data.workouts.push({ ts: Date.now(), minutes: m, type: day });
  store.save();
  render(true);
}

function deleteWorkout(ts) {
  store.data.workouts = store.data.workouts.filter(w => w.ts !== ts);
  store.save();
  render(true);
}

// ---------- pages ----------
const esc = s => String(s).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
const shortDate = ts => new Date(ts).toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "2-digit" });

function dayPage(typeId) {
  const t = EXERCISE_TYPES.find(x => x.id === typeId);
  const list = exercises.filter(e => e.day === t.day);
  const groups = [];
  list.forEach(e => {
    let g = groups.find(x => x.name === e.muscleGroup);
    if (!g) groups.push(g = { name: e.muscleGroup, image: e.image, items: [] });
    g.items.push(e);
  });
  const todayWk = onDay(store.data.workouts, dayKey()).filter(w => w.type === t.day);
  const time = ts => new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return `
    ${backButton("/exercise", "Exercise")}
    <h1>${t.icon} ${t.label}</h1>
    ${groups.map(g => `
      <div class="muscle-head">
        <img src="${g.image}" alt="" class="muscle-thumb">
        <h2>${esc(g.name)}</h2>
      </div>
      <div class="list">
        ${g.items.map(e => {
          const st = programStatus(e);
          const d = deriveProgram(e);
          return `
          <button class="row" onclick="go('/exercise/${typeId}/${exId(e)}')">
            <span class="ex-main">
              <span class="label">${esc(e.name)}</span>
              <span class="sub"><span class="status status-${st.key}">${esc(st.text)}</span> ${d.masteredCount}/${e.steps.length} steps</span>
            </span>
            <span class="chev">›</span>
          </button>`;
        }).join("")}
      </div>`).join("")}

    <h2>Workout time today</h2>
    <div class="form-card">
      <div class="field-row">
        <input id="wk-min" type="number" inputmode="numeric" placeholder="45"
          oninput="document.getElementById('wk-err').textContent=''" onkeydown="if(event.key==='Enter') saveWorkoutMinutes('${t.day}')">
        <span class="other-unit">min</span>
        <button class="other-add" onclick="saveWorkoutMinutes('${t.day}')">Save</button>
      </div>
      <p id="wk-err" class="error" role="alert"></p>
      ${todayWk.map(w => `<div class="entry wk-entry"><span class="entry-oz">${w.minutes} min</span><span class="entry-time">${time(w.ts)}</span><button class="entry-del" aria-label="Delete ${w.minutes} minutes" onclick="deleteWorkout(${w.ts})">✕</button></div>`).join("")}
      <p class="hint">Adds ${OZ_PER_30_MIN} oz to today's water goal for every 30 minutes.</p>
    </div>`;
}

function criteriaCard(ex, d) {
  const id = exId(ex), c = d.crit;
  const goal = bodyweightGoal(c.programMastery);
  if (editingCriteria === id) {
    const field = (k, label, val, type = "text", ph = "") => `
      <label class="crit-field"><span>${label}</span>
        <input id="c-${k}" type="${type}" ${type === "number" ? 'inputmode="numeric"' : ""} value="${val === null || val === undefined ? "" : esc(val)}" placeholder="${ph}"></label>`;
    return `
      <div class="form-card crit-card">
        <div class="crit-title">Edit mastery criteria</div>
        <div class="crit-grid">
          ${field("sets", "Sets", c.sets, "number", "3")}
          ${field("reps", "Reps per set", c.repsPerSet, "text", "10")}
          ${field("sessions", "Sessions to master a step", c.sessionsToMaster, "number", "1")}
          ${field("rc", "Retention check (weeks after)", c.retentionWeeks, "number", "4")}
        </div>
        ${field("mastery", "Program is mastered at", c.programMastery, "text", "20 lbs above bodyweight")}
        ${field("after", "After mastery (optional)", c.afterMastery, "text", "Move on to…")}
        <button class="primary-btn" onclick="saveCriteria('${id}')">Save criteria</button>
        <div class="crit-actions">
          <button class="undo" onclick="cancelCriteria()">Cancel</button>
          <button class="undo" onclick="resetCriteria('${id}')">Reset to original</button>
        </div>
        <p id="c-err" class="error" role="alert"></p>
      </div>`;
  }
  const reps = c.repsPerSet === null || c.repsPerSet === undefined ? "" : (typeof c.repsPerSet === "number" ? `${c.repsPerSet} reps` : c.repsPerSet.toLowerCase());
  return `
    <div class="crit-text">
      ${c.sets ? `<p>Each set consists of ${reps}. ${c.sets} sets per exercise.</p>` : ""}
      ${d.need > 1 ? `<p>A step is mastered after ${d.need} sessions that meet criteria.</p>` : ""}
      <p>Retention check ${c.retentionWeeks} weeks after mastery for the entire program.</p>
      <p>Program is mastered at ${esc(c.programMastery || "the last step")}${goal ? ` <strong>(${goal.lbs} lbs at ${goal.w} lbs bodyweight)</strong>` : ""}.</p>
      ${c.afterMastery ? `<p>After mastery: ${esc(c.afterMastery)}.</p>` : ""}
      <button class="undo crit-edit" onclick="editCriteria('${id}')">✎ Edit criteria</button>
    </div>`;
}

function exercisePageFor(typeId, id) {
  const ex = findExercise(id);
  if (!ex) return dayPage(typeId);
  const d = deriveProgram(ex);
  const c = d.crit;
  const critShort = c.sets ? `${c.sets} × ${c.repsPerSet ?? ""}${typeof c.repsPerSet === "number" ? " reps" : ""}` : "the step";
  let action;

  if (d.allMastered) {
    const lastRc = d.rc[d.rc.length - 1];
    const due = d.rcDue <= Date.now();
    action = `
      <div class="stat-card done-card">
        <div class="stat-big">🎉 Program mastered</div>
        <div class="stat-small">All ${ex.steps.length} steps mastered · ${fmtDate(d.programMasteredTs, { month: "short", day: "numeric", year: "numeric" })}</div>
        <div class="stat-link">
          ${lastRc ? `Last retention check: <strong>${lastRc.result === "+" ? "✓ Passed" : "✗ Not passed"}</strong> on ${fmtDate(lastRc.ts)}<br>` : ""}
          Retention check ${due ? "<strong>is due now</strong>" : `due <strong>${fmtDate(d.rcDue, { month: "short", day: "numeric", year: "numeric" })}</strong>`}
        </div>
        <div class="pass-row">
          <button class="pass-btn yes" onclick="recordRC('${id}','+')">✓ RC passed</button>
          <button class="pass-btn no" onclick="recordRC('${id}','-')">✗ Not passed</button>
        </div>
      </div>`;
  } else {
    const s = d.steps[d.current];
    const isBaseline = !s.baseline && !s.introduced;
    action = `
      <div class="stat-card">
        <div class="step-now">
          <span class="step-label">${esc(s.label)}</span>
          <span class="status status-${isBaseline ? "new" : "progress"}">${isBaseline ? "Baseline" : "Introduced"}</span>
        </div>
        <div class="stat-small">Step ${d.current + 1} of ${ex.steps.length}${!isBaseline && d.need > 1 ? ` · ${s.passes} of ${d.need} sessions met` : ""}${!isBaseline && s.sessions ? ` · ${s.sessions} session${s.sessions > 1 ? "s" : ""} so far` : ""}</div>
        <div class="q-label">${isBaseline ? `Baseline: could you do ${critShort} at this step?` : `Today's session: did you meet ${critShort}?`}</div>
        <div class="pass-row">
          <button class="pass-btn yes" onclick="${isBaseline ? "recordBaseline" : "recordSession"}('${id}',${d.current},'+')">✓ Yes (+)</button>
          <button class="pass-btn no" onclick="${isBaseline ? "recordBaseline" : "recordSession"}('${id}',${d.current},'-')">✗ Not yet (−)</button>
        </div>
        <div class="field-row date-row">
          <label for="p-date" class="field-label">Date</label>
          <input id="p-date" type="date" value="${dayKey()}" max="${dayKey()}">
        </div>
      </div>`;
  }

  const cell = (v, res) => (v ? `${shortDate(v)}${res ? ` (${res === "+" ? "+" : "−"})` : ""}` : "");
  const lastRc = d.rc[d.rc.length - 1];

  return `
    ${backButton(`/exercise/${typeId}`, DAY_IDS[typeId])}
    <div class="ex-head">
      <img src="${ex.image}" alt="${esc(ex.muscleGroup)} muscles" class="ex-img">
      <div>
        <div class="ex-group">${esc(ex.muscleGroup)}</div>
        <h1 class="ex-title">${esc(ex.name)}</h1>
      </div>
    </div>

    ${action}

    <div class="ta-wrap">
      <table class="ta">
        <thead><tr><th>${esc(ex.stepLabel)}</th><th>Baseline</th><th>Introduced</th><th>Mastered</th></tr></thead>
        <tbody>
          ${d.steps.map((s, i) => `
            <tr class="${i === d.current ? "cur" : ""}${s.mastered ? " done" : ""}">
              <td class="ta-step">${esc(s.label)}</td>
              <td>${cell(s.baseline && s.baseline.ts, s.baseline && s.baseline.result)}</td>
              <td>${s.baseline && s.baseline.result === "+" ? "–" : cell(s.introduced)}</td>
              <td>${cell(s.mastered)}</td>
            </tr>`).join("")}
          <tr class="rc-row"><td colspan="4">Retention check: ${lastRc ? `${shortDate(lastRc.ts)} (${lastRc.result === "+" ? "+" : "−"})` : "—"}</td></tr>
        </tbody>
      </table>
    </div>
    ${d.started || d.rc.length ? `<button class="undo" onclick="undoProgram('${id}')">↶ Undo last entry</button>` : ""}

    <h2>Mastery criteria</h2>
    ${criteriaCard(ex, d)}`;
}
