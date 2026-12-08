// Blood pressure tracker (checklist step 4.2)

const DEFAULT_BP_RANGES = { lowSys: 90, lowDia: 60, highSys: 120, highDia: 80 };

const BP_CATEGORIES = {
  low:     { label: "Low",     color: "#7A9CB8", tint: "#E3ECF3", text: "#2E4A61" },
  average: { label: "Average", color: "#8FA876", tint: "#E8EFE1", text: "#3B4D2C" },
  high:    { label: "High",    color: "#A8432A", tint: "#F4DDD5", text: "#6B2412" },
};

const FEELINGS = [
  { id: "good", emoji: "😊", label: "Good", desc: "Alert and energetic" },
  { id: "okay", emoji: "😐", label: "Okay", desc: "Sluggish, tired" },
  { id: "bad",  emoji: "😵‍💫", label: "Bad",  desc: "Dizzy, numbness" },
];

function bpRanges() {
  return { ...DEFAULT_BP_RANGES, ...(store.data.settings.bpRanges || {}) };
}

// Each number gets a category; if they disagree, the one farther outside its range wins
function bpCategory(sys, dia) {
  const r = bpRanges();
  const dev = (v, lo, hi) => (v < lo ? -(lo - v) / lo : v >= hi ? (v - hi) / hi : 0);
  const ds = dev(sys, r.lowSys, r.highSys), dd = dev(dia, r.lowDia, r.highDia);
  const d = Math.abs(ds) >= Math.abs(dd) ? ds : dd;
  if (d < 0) return "low";
  if (d > 0 || sys >= r.highSys || dia >= r.highDia) return "high";
  return "average";
}

function timeOfDay(ts) {
  const h = new Date(ts).getHours();
  if (h >= 5 && h < 12) return "Morning";
  if (h >= 12 && h < 17) return "Afternoon";
  if (h >= 17 && h < 21) return "Evening";
  return "Night";
}

const bpForm = { feeling: null, arm: null };

function pickFeeling(id) {
  bpForm.feeling = id;
  document.querySelectorAll(".feel-btn").forEach(b => b.classList.toggle("on", b.dataset.id === id));
  document.getElementById("bp-err").textContent = "";
}

function pickArm(arm) {
  bpForm.arm = arm;
  document.querySelectorAll(".arm-btn").forEach(b => b.classList.toggle("on", b.dataset.arm === arm));
}

function nowLocalInput() {
  const d = new Date(); d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// ---------- actions ----------
function saveBP() {
  const val = id => document.getElementById(id).value;
  const err = document.getElementById("bp-err");
  const sys = Math.round(Number(val("bp-sys"))), dia = Math.round(Number(val("bp-dia")));
  const pulse = val("bp-pulse") ? Math.round(Number(val("bp-pulse"))) : null;
  const when = val("bp-when");

  if (!(sys >= 50 && sys <= 250)) { err.textContent = "Enter the top number (systolic), 50–250"; return; }
  if (!(dia >= 30 && dia <= 150)) { err.textContent = "Enter the bottom number (diastolic), 30–150"; return; }
  if (dia >= sys) { err.textContent = "The top number should be higher than the bottom number"; return; }
  if (pulse !== null && !(pulse >= 30 && pulse <= 220)) { err.textContent = "Pulse should be 30–220 bpm"; return; }
  if (!bpForm.feeling) { err.textContent = "Pick how you're feeling"; return; }

  // Use the exact current time unless an earlier time was picked
  let ts = when ? new Date(when).getTime() : Date.now();
  if (ts > Date.now() + 60000) { err.textContent = "The time can't be in the future"; return; }
  if (Date.now() - ts < 60000) ts = Date.now();
  while (store.data.bp.some(r => r.ts === ts)) ts++; // every reading gets its own time

  const note = val("bp-note").trim();
  store.data.bp.push({
    ts, sys, dia, ...(pulse && { pulse }),
    feeling: bpForm.feeling, ...(bpForm.arm && { arm: bpForm.arm }), ...(note && { note }),
  });
  if (bpForm.arm) store.data.settings.lastArm = bpForm.arm;
  store.save();
  bpForm.feeling = null;
  render(true);
}

function deleteBP(ts) {
  if (!confirm("Delete this reading?")) return;
  store.data.bp = store.data.bp.filter(r => r.ts !== ts);
  store.save();
  render(true);
}

function saveBPRanges() {
  const n = id => Math.round(Number(document.getElementById(id).value));
  const r = { lowSys: n("r-lowSys"), lowDia: n("r-lowDia"), highSys: n("r-highSys"), highDia: n("r-highDia") };
  const err = document.getElementById("r-err");
  if (Object.values(r).some(v => !(v >= 30 && v <= 250))) { err.textContent = "Each number should be 30–250"; return; }
  if (r.lowSys >= r.highSys || r.lowDia >= r.highDia) { err.textContent = "Low numbers must be below High numbers"; return; }
  store.data.settings.bpRanges = r;
  store.save();
  render(true);
}

function resetBPRanges() {
  delete store.data.settings.bpRanges;
  store.save();
  render(true);
}

// ---------- page ----------
function bpChip(cat) {
  const c = BP_CATEGORIES[cat];
  return `<span class="bp-chip" style="background:${c.tint};color:${c.text}"><span class="bp-dot" style="background:${c.color}"></span>${c.label}</span>`;
}

function bpPage() {
  if (bpForm.arm === null) bpForm.arm = store.data.settings.lastArm || null;
  const list = [...store.data.bp].sort((a, b) => b.ts - a.ts);
  const latest = list[0];
  const r = bpRanges();
  const feel = id => FEELINGS.find(f => f.id === id);
  const when = ts => `${fmtDate(ts, { weekday: "short", month: "short", day: "numeric" })}, ${new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;

  let latestCard = `<div class="stat-card"><div class="stat-small">No readings yet. Log your first one below.</div></div>`;
  if (latest) {
    const cat = bpCategory(latest.sys, latest.dia), c = BP_CATEGORIES[cat], f = feel(latest.feeling);
    latestCard = `
      <div class="stat-card bp-latest" style="border-color:${c.color};background:${c.tint}">
        <div class="bp-latest-top">
          <div class="stat-big" style="color:${c.text}">${latest.sys}/${latest.dia}</div>
          ${bpChip(cat)}
        </div>
        <div class="stat-small" style="color:${c.text}">
          ${latest.pulse ? `${latest.pulse} bpm · ` : ""}${when(latest.ts)} · ${timeOfDay(latest.ts)}
        </div>
        ${f ? `<div class="stat-change" style="color:${c.text}">${f.emoji} ${f.label}: ${f.desc}</div>` : ""}
      </div>`;
  }

  return `
    ${backButton("/health", "Health")}
    <h1>🩺 Blood pressure</h1>
    ${latestCard}

    <h2>New reading</h2>
    <div class="form-card">
      <div class="bp-nums">
        <label class="bp-num"><span>Top (systolic)</span>
          <input id="bp-sys" type="number" inputmode="numeric" placeholder="${latest ? latest.sys : 110}"></label>
        <span class="bp-slash">/</span>
        <label class="bp-num"><span>Bottom (diastolic)</span>
          <input id="bp-dia" type="number" inputmode="numeric" placeholder="${latest ? latest.dia : 70}"></label>
      </div>
      <label class="bp-num"><span>Pulse (bpm)</span>
        <input id="bp-pulse" type="number" inputmode="numeric" placeholder="${latest && latest.pulse ? latest.pulse : 72}"></label>

      <div class="q-label">How are you feeling?</div>
      <div class="feel-row">
        ${FEELINGS.map(f => `
          <button class="feel-btn${bpForm.feeling === f.id ? " on" : ""}" data-id="${f.id}" onclick="pickFeeling('${f.id}')">
            <span class="feel-emoji">${f.emoji}</span><span class="feel-label">${f.label}</span><span class="feel-desc">${f.desc}</span>
          </button>`).join("")}
      </div>

      <div class="q-label">Arm</div>
      <div class="arm-row">
        ${["Left", "Right"].map(a => `<button class="arm-btn${bpForm.arm === a ? " on" : ""}" data-arm="${a}" onclick="pickArm('${a}')">${a}</button>`).join("")}
      </div>

      <div class="field-row">
        <label for="bp-when" class="field-label">When</label>
        <input id="bp-when" type="datetime-local" value="${nowLocalInput()}">
      </div>
      <input id="bp-note" type="text" class="note-input" placeholder="Note (optional)" maxlength="120">
      <button class="primary-btn" onclick="saveBP()">Save reading</button>
      <p id="bp-err" class="error" role="alert"></p>
    </div>

    ${list.length ? `
      <h2>History</h2>
      <div class="entries">
        ${list.map(x => {
          const cat = bpCategory(x.sys, x.dia), f = feel(x.feeling);
          return `
          <div class="entry bp-entry" style="border-left:5px solid ${BP_CATEGORIES[cat].color}">
            <div class="bp-entry-main">
              <div><span class="entry-oz">${x.sys}/${x.dia}</span>${x.pulse ? `<span class="entry-time">${x.pulse} bpm</span>` : ""} ${f ? `<span class="bp-feel" title="${f.label}">${f.emoji}</span>` : ""}</div>
              <div class="entry-time bp-meta">${when(x.ts)} · ${timeOfDay(x.ts)}${x.arm ? ` · ${x.arm} arm` : ""}${x.note ? ` · ${x.note.replace(/[<>&]/g, "")}` : ""}</div>
            </div>
            ${bpChip(cat)}
            <button class="entry-del" aria-label="Delete reading ${x.sys}/${x.dia}" onclick="deleteBP(${x.ts})">✕</button>
          </div>`;
        }).join("")}
      </div>` : ""}

    <h2>Your ranges</h2>
    <div class="form-card">
      <div class="range-row">${bpChip("low")}<span>below</span>
        <input id="r-lowSys" type="number" inputmode="numeric" value="${r.lowSys}"><span>/</span>
        <input id="r-lowDia" type="number" inputmode="numeric" value="${r.lowDia}"></div>
      <div class="range-row">${bpChip("average")}<span class="range-mid">between Low and High</span></div>
      <div class="range-row">${bpChip("high")}<span>at or above</span>
        <input id="r-highSys" type="number" inputmode="numeric" value="${r.highSys}"><span>/</span>
        <input id="r-highDia" type="number" inputmode="numeric" value="${r.highDia}"></div>
      <div class="range-btns">
        <button class="primary-btn" onclick="saveBPRanges()">Save ranges</button>
        <button class="undo" onclick="resetBPRanges()">Reset to 90/60 and 120/80</button>
      </div>
      <p id="r-err" class="error" role="alert"></p>
    </div>`;
}
