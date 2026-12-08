// Health tab: Blood pressure (step 4.2) and Weight (step 4.3)

function fmtDate(ts, opts = { month: "short", day: "numeric" }) {
  return new Date(ts).toLocaleDateString(undefined, opts);
}

function sortedWeights() {
  return [...store.data.weights].sort((a, b) => b.ts - a.ts);
}

// ---------- Health menu ----------
function healthPage() {
  const w = sortedWeights()[0];
  const weightSub = w ? `${w.lbs} lbs · ${fmtDate(w.ts)}` : "No weight logged yet";
  const bpLast = [...store.data.bp].sort((a, b) => b.ts - a.ts)[0];
  const bpSub = bpLast ? `${bpLast.sys}/${bpLast.dia} · ${BP_CATEGORIES[bpCategory(bpLast.sys, bpLast.dia)].label} · ${fmtDate(bpLast.ts)}` : "Readings, ranges, and how you feel";
  return `
    ${backButton("/", "Home")}
    <h1>❤️ Health</h1>
    <div class="list">
      <button class="row" onclick="go('/health/bp')">
        <span class="icon">🩺</span>
        <span><span class="label">Blood pressure</span><span class="sub">${bpSub}</span></span>
        <span class="chev">›</span>
      </button>
      <button class="row" onclick="go('/health/weight')">
        <span class="icon">⚖️</span>
        <span><span class="label">Weight</span><span class="sub">${weightSub}</span></span>
        <span class="chev">›</span>
      </button>
      <button class="row" onclick="go('/health/steps')">
        <span class="icon">👟</span>
        <span><span class="label">Steps</span><span class="sub">${stepsOn(dayKey()) ? `${fmtNum(stepsOn(dayKey()))} today · goal ${fmtNum(stepGoal())}` : `Goal ${fmtNum(stepGoal())} a day`}</span></span>
        <span class="chev">›</span>
      </button>
    </div>`;
}

// ---------- Weight actions ----------
function saveWeight() {
  const input = document.getElementById("w-lbs");
  const dateInput = document.getElementById("w-date");
  const note = document.getElementById("w-note").value.trim();
  const err = document.getElementById("w-err");
  const lbs = Number(input.value);
  if (!input.value || !(lbs >= 50 && lbs <= 700)) {
    err.textContent = "Enter a weight between 50 and 700 lbs";
    input.focus();
    return;
  }
  // Use the chosen date; keep the current time if it's today
  let ts = Date.now();
  if (dateInput.value && dateInput.value !== dayKey()) {
    const [y, m, d] = dateInput.value.split("-").map(Number);
    ts = new Date(y, m - 1, d, 12, 0).getTime();
  }
  if (ts > Date.now()) {
    err.textContent = "The date can't be in the future";
    return;
  }
  store.data.weights.push({ ts, lbs: Math.round(lbs * 10) / 10, ...(note && { note }) });
  store.save();
  render(true);
}

function deleteWeight(ts) {
  if (!confirm("Delete this weight entry?")) return;
  store.data.weights = store.data.weights.filter(w => w.ts !== ts);
  store.save();
  render(true);
}

// ---------- Weight page ----------
function weightChart(list) {
  const pts = [...list].sort((a, b) => a.ts - b.ts).slice(-30);
  if (pts.length < 2) return `<p class="empty">Log at least two weights to see your trend.</p>`;
  const W = 320, H = 120, P = 14;
  const min = Math.min(...pts.map(p => p.lbs)), max = Math.max(...pts.map(p => p.lbs));
  const span = Math.max(max - min, 2);
  const t0 = pts[0].ts, t1 = pts[pts.length - 1].ts, tspan = Math.max(t1 - t0, 1);
  const x = p => P + ((p.ts - t0) / tspan) * (W - 2 * P);
  const y = p => P + (1 - (p.lbs - min) / span) * (H - 2 * P);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return `
    <div class="chart-card">
      <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Weight trend from ${pts[0].lbs} to ${last.lbs} lbs">
        <path d="${line}" class="chart-line"/>
        ${pts.map(p => `<circle cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}" r="3.5" class="chart-dot"/>`).join("")}
      </svg>
      <div class="chart-axis"><span>${fmtDate(t0)}</span><span>${min}–${max} lbs</span><span>${fmtDate(t1)}</span></div>
    </div>`;
}

function weightPage() {
  const list = sortedWeights();
  const latest = list[0], prev = list[1];
  let change = "";
  if (latest && prev) {
    const d = Math.round((latest.lbs - prev.lbs) * 10) / 10;
    change = d === 0 ? "No change since last time" : `${d > 0 ? "▲ +" : "▼ −"}${Math.abs(d)} lbs since ${fmtDate(prev.ts)}`;
  }
  const goal = waterGoal();

  return `
    ${backButton("/health", "Health")}
    <h1>⚖️ Weight</h1>

    <div class="stat-card">
      ${latest ? `
        <div class="stat-big">${latest.lbs}<span> lbs</span></div>
        <div class="stat-small">Last logged ${fmtDate(latest.ts, { weekday: "short", month: "short", day: "numeric" })}</div>
        ${change ? `<div class="stat-change">${change}</div>` : ""}`
      : `<div class="stat-small">No weight logged yet. Add your first one below.</div>`}
      <div class="stat-link">💧 Water goal: <strong>${goal.base} oz</strong>${latest ? ` (${latest.lbs} ÷ 2)` : " (default until you log a weight)"}</div>
    </div>

    <h2>Log weight</h2>
    <div class="form-card">
      <div class="field-row">
        <input id="w-lbs" type="number" inputmode="decimal" step="0.1" placeholder="${latest ? latest.lbs : "160"}"
          oninput="document.getElementById('w-err').textContent=''" onkeydown="if(event.key==='Enter') saveWeight()">
        <span class="other-unit">lbs</span>
      </div>
      <div class="field-row">
        <label for="w-date" class="field-label">Date</label>
        <input id="w-date" type="date" value="${dayKey()}" max="${dayKey()}">
      </div>
      <input id="w-note" type="text" class="note-input" placeholder="Note (optional)" maxlength="120">
      <button class="primary-btn" onclick="saveWeight()">Save weight</button>
      <p id="w-err" class="error" role="alert"></p>
    </div>

    ${list.length ? `
      <h2>Trend</h2>
      ${weightChart(list)}
      <h2>History</h2>
      <div class="entries">
        ${list.map(w => `
          <div class="entry">
            <span class="entry-oz">${w.lbs} lbs</span>
            <span class="entry-time">${fmtDate(w.ts, { month: "short", day: "numeric", year: "numeric" })}${w.note ? ` · ${w.note.replace(/[<>&]/g, "")}` : ""}</span>
            <button class="entry-del" aria-label="Delete ${w.lbs} lbs on ${fmtDate(w.ts)}" onclick="deleteWeight(${w.ts})">✕</button>
          </div>`).join("")}
      </div>` : ""}`;
}
