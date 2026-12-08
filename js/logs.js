// Simple logs (no baseline/introduced/mastered): Walking, Yoga, Fitness class, Calisthenics.
// Saved in store.data.workouts with a "type", so their minutes also add to the water goal.

const LOG_TYPES = {
  walking: {
    type: "Walking",
    fields: [
      { k: "minutes", label: "Minutes", kind: "number", req: true, min: 1, max: 600, ph: "30", unit: "min" },
      { k: "miles", label: "Distance", kind: "number", decimal: true, min: 0.1, max: 50, ph: "1.5", unit: "mi" },
    ],
  },
  yoga: {
    type: "Yoga",
    fields: [
      { k: "minutes", label: "Minutes", kind: "number", req: true, min: 1, max: 600, ph: "45", unit: "min" },
      { k: "style", label: "Style", kind: "text", list: true, ph: "Vinyasa, Yin, Hot…" },
    ],
  },
  class: {
    type: "Fitness Class",
    fields: [
      { k: "className", label: "Class name", kind: "text", req: true, list: true, ph: "Spin, Barre, HIIT…" },
      { k: "minutes", label: "Minutes", kind: "number", req: true, min: 1, max: 600, ph: "50", unit: "min" },
      { k: "effort", label: "Effort (1 = easy, 10 = max)", kind: "effort" },
    ],
  },
  calisthenics: {
    type: "Calisthenics",
    fields: [
      { k: "exercise", label: "Exercise", kind: "text", req: true, list: true, ph: "Dips, L-sit, Muscle up…" },
      { k: "sets", label: "Sets", kind: "number", min: 1, max: 50, ph: "3", half: true },
      { k: "reps", label: "Reps per set", kind: "number", min: 1, max: 500, ph: "10", half: true },
      { k: "minutes", label: "Minutes (optional)", kind: "number", min: 1, max: 600, ph: "20", unit: "min" },
    ],
  },
};

const logForm = { effort: null };

function pickEffort(n) {
  logForm.effort = logForm.effort === n ? null : n;
  document.querySelectorAll(".effort-btn").forEach(b => b.classList.toggle("on", Number(b.dataset.n) === logForm.effort));
}

function logEntries(typeId) {
  const t = LOG_TYPES[typeId];
  return store.data.workouts.filter(w => w.type === t.type).sort((a, b) => b.ts - a.ts);
}

// Things you typed before (class names, styles, exercises), most used first
function pastValues(typeId, k) {
  const counts = {};
  logEntries(typeId).forEach(e => { if (e[k]) counts[e[k]] = (counts[e[k]] || 0) + 1; });
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 12);
}

// ---------- actions ----------
function saveLog(typeId) {
  const t = LOG_TYPES[typeId];
  const err = document.getElementById("l-err");
  const entry = { type: t.type };
  for (const f of t.fields) {
    if (f.kind === "effort") { if (logForm.effort) entry.effort = logForm.effort; continue; }
    const raw = document.getElementById(`l-${f.k}`).value.trim();
    if (!raw) { if (f.req) { err.textContent = `Enter ${f.label.toLowerCase()}`; return; } continue; }
    if (f.kind === "number") {
      const n = f.decimal ? Math.round(Number(raw) * 100) / 100 : Math.round(Number(raw));
      if (!(n >= f.min && n <= f.max)) { err.textContent = `${f.label.replace(/ \(.*\)/, "")} should be ${f.min}–${f.max}`; return; }
      entry[f.k] = n;
    } else entry[f.k] = raw.slice(0, 60);
  }
  const dateVal = document.getElementById("l-date").value;
  let ts = Date.now();
  if (dateVal && dateVal !== dayKey()) {
    if (dateVal > dayKey()) { err.textContent = "The date can't be in the future"; return; }
    const [y, m, d] = dateVal.split("-").map(Number);
    ts = new Date(y, m - 1, d, 12, 0).getTime();
  }
  while (store.data.workouts.some(w => w.ts === ts)) ts++;
  const note = document.getElementById("l-note").value.trim();
  if (note) entry.note = note.slice(0, 120);
  store.data.workouts.push({ ts, ...entry });
  store.save();
  logForm.effort = null;
  render(true);
}

function deleteLog(ts) {
  if (!confirm("Delete this entry?")) return;
  store.data.workouts = store.data.workouts.filter(w => w.ts !== ts);
  store.save();
  render(true);
}

// ---------- page ----------
function logSummary(typeId, list) {
  const weekAgo = new Date(); weekAgo.setHours(0, 0, 0, 0); weekAgo.setDate(weekAgo.getDate() - 6);
  const week = list.filter(e => e.ts >= weekAgo.getTime());
  const mins = week.reduce((s, e) => s + (e.minutes || 0), 0);
  const parts = [`${week.length} time${week.length === 1 ? "" : "s"}`];
  if (mins) parts.push(`${mins} min`);
  if (typeId === "walking") {
    const mi = Math.round(week.reduce((s, e) => s + (e.miles || 0), 0) * 10) / 10;
    if (mi) parts.push(`${mi} mi`);
  }
  if (typeId === "class") {
    const eff = week.filter(e => e.effort);
    if (eff.length) parts.push(`avg effort ${Math.round(eff.reduce((s, e) => s + e.effort, 0) / eff.length * 10) / 10}`);
  }
  if (typeId === "calisthenics") {
    const reps = week.reduce((s, e) => s + (e.sets || 1) * (e.reps || 0), 0);
    if (reps) parts.push(`${reps} reps`);
  }
  const last = list[0];
  return `
    <div class="stat-card">
      <div class="stat-small">Last 7 days</div>
      <div class="stat-big log-big">${parts.join(" · ")}</div>
      <div class="stat-link">${last ? `Last time: <strong>${fmtDate(last.ts, { weekday: "short", month: "short", day: "numeric" })}</strong>` : "Nothing logged yet. Add your first one below."}</div>
    </div>`;
}

function logLine(typeId, e) {
  const bits = [];
  if (e.className) bits.push(`<strong>${esc(e.className)}</strong>`);
  if (e.exercise) bits.push(`<strong>${esc(e.exercise)}</strong>`);
  if (e.style) bits.push(esc(e.style));
  if (e.sets && e.reps) bits.push(`${e.sets} × ${e.reps}`);
  else if (e.reps) bits.push(`${e.reps} reps`);
  else if (e.sets) bits.push(`${e.sets} sets`);
  if (e.minutes) bits.push(`${e.minutes} min`);
  if (e.miles) bits.push(`${e.miles} mi`);
  if (e.effort) bits.push(`effort ${e.effort}/10`);
  return bits.join(" · ");
}

function logPage(typeId) {
  const t = LOG_TYPES[typeId];
  const info = EXERCISE_TYPES.find(x => x.id === typeId);
  const list = logEntries(typeId);

  const fieldHtml = f => {
    if (f.kind === "effort") return `
      <div class="q-label">${f.label}</div>
      <div class="effort-row">
        ${Array.from({ length: 10 }, (_, i) => i + 1).map(n =>
          `<button class="effort-btn${logForm.effort === n ? " on" : ""}" data-n="${n}" onclick="pickEffort(${n})">${n}</button>`).join("")}
      </div>`;
    const past = f.list ? pastValues(typeId, f.k) : [];
    return `
      <label class="crit-field"><span>${f.label}${f.req ? "" : ""}</span>
        <span class="field-row">
          <input id="l-${f.k}" type="${f.kind === "number" ? "number" : "text"}" ${f.kind === "number" ? `inputmode="${f.decimal ? "decimal" : "numeric"}"` : ""}
            placeholder="${f.ph || ""}" ${past.length ? `list="l-${f.k}-list"` : ""} maxlength="60"
            oninput="document.getElementById('l-err').textContent=''">
          ${f.unit ? `<span class="other-unit">${f.unit}</span>` : ""}
        </span>
        ${past.length ? `<datalist id="l-${f.k}-list">${past.map(v => `<option value="${esc(v)}">`).join("")}</datalist>` : ""}
      </label>
      ${past.length ? `<div class="chip-row">${past.slice(0, 6).map(v =>
        `<button class="chip" onclick="document.getElementById('l-${f.k}').value=this.dataset.v" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div>` : ""}`;
  };

  const halves = t.fields.filter(f => f.half), rest = t.fields.filter(f => !f.half);
  const firstRest = rest.filter(f => f.kind === "text"), otherRest = rest.filter(f => f.kind !== "text");

  return `
    ${backButton("/exercise", "Exercise")}
    <h1>${info.icon} ${info.label}</h1>
    ${logSummary(typeId, list)}

    <h2>Log ${info.label.toLowerCase()}</h2>
    <div class="form-card">
      ${firstRest.map(fieldHtml).join("")}
      ${halves.length ? `<div class="crit-grid">${halves.map(fieldHtml).join("")}</div>` : ""}
      ${otherRest.map(fieldHtml).join("")}
      <div class="field-row">
        <label for="l-date" class="field-label">Date</label>
        <input id="l-date" type="date" value="${dayKey()}" max="${dayKey()}">
      </div>
      <input id="l-note" type="text" class="note-input" placeholder="Note (optional)" maxlength="120">
      <button class="primary-btn" onclick="saveLog('${typeId}')">Save</button>
      <p id="l-err" class="error" role="alert"></p>
    </div>

    ${list.length ? `
      <h2>History</h2>
      <div class="entries">
        ${list.slice(0, 60).map(e => `
          <div class="entry log-entry">
            <div class="bp-entry-main">
              <div class="log-line">${logLine(typeId, e)}</div>
              <div class="entry-time bp-meta">${fmtDate(e.ts, { weekday: "short", month: "short", day: "numeric" })}${e.note ? ` · ${esc(e.note)}` : ""}</div>
            </div>
            <button class="entry-del" aria-label="Delete entry from ${fmtDate(e.ts)}" onclick="deleteLog(${e.ts})">✕</button>
          </div>`).join("")}
      </div>` : ""}`;
}
