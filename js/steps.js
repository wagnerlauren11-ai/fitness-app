// Step tracker (Health tab). One total per day, typed in from your iPhone's Health app.

const DEFAULT_STEP_GOAL = 10000;

function stepGoal() {
  return store.data.settings.stepGoal || DEFAULT_STEP_GOAL;
}

function stepsOn(key) {
  const e = store.data.steps.find(s => dayKey(s.ts) === key);
  return e ? e.steps : 0;
}

const fmtNum = n => n.toLocaleString();

// ---------- actions ----------
function saveSteps() {
  const input = document.getElementById("s-steps");
  const dateInput = document.getElementById("s-date");
  const err = document.getElementById("s-err");
  const steps = Math.round(Number(input.value));
  if (!input.value || !(steps >= 0 && steps <= 100000)) {
    err.textContent = "Enter a step count between 0 and 100,000";
    input.focus();
    return;
  }
  const key = dateInput.value || dayKey();
  if (key > dayKey()) { err.textContent = "The date can't be in the future"; return; }
  const [y, m, d] = key.split("-").map(Number);
  // One entry per day: replace that day's total if it already exists
  store.data.steps = store.data.steps.filter(s => dayKey(s.ts) !== key);
  store.data.steps.push({ ts: new Date(y, m - 1, d, 12, 0).getTime(), steps });
  store.save();
  render(true);
}

function deleteSteps(ts) {
  if (!confirm("Delete this day's steps?")) return;
  store.data.steps = store.data.steps.filter(s => s.ts !== ts);
  store.save();
  render(true);
}

function saveStepGoal() {
  const input = document.getElementById("s-goal");
  const err = document.getElementById("s-goal-err");
  const goal = Math.round(Number(input.value));
  if (!(goal >= 500 && goal <= 50000)) {
    err.textContent = "Enter a goal between 500 and 50,000";
    return;
  }
  store.data.settings.stepGoal = goal;
  store.save();
  render(true);
}

// ---------- page ----------
function stepsWeek() {
  const goal = stepGoal();
  let html = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    const n = stepsOn(dayKey(d.getTime()));
    const pct = Math.min(n / goal, 1);
    html += `
      <div class="week-day${i === 0 ? " today" : ""}" title="${fmtNum(n)} steps">
        <div class="week-bar"><div class="week-fill${n >= goal ? " hit" : ""}" style="height:${Math.round(pct * 100)}%"></div></div>
        <div class="week-label">${d.toLocaleDateString(undefined, { weekday: "narrow" })}</div>
      </div>`;
  }
  return `<div class="week">${html}</div>`;
}

function stepsPage() {
  const goal = stepGoal();
  const today = stepsOn(dayKey());
  const pct = Math.min(today / goal, 1);
  const list = [...store.data.steps].sort((a, b) => b.ts - a.ts);
  const last7 = [];
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); last7.push(stepsOn(dayKey(d.getTime()))); }
  const logged7 = last7.filter(n => n > 0);
  const avg = logged7.length ? Math.round(logged7.reduce((a, b) => a + b, 0) / logged7.length) : 0;

  return `
    ${backButton("/health", "Health")}
    <h1>👟 Steps</h1>

    <div class="stat-card">
      <div class="stat-big">${fmtNum(today)}<span> steps today</span></div>
      <div class="progress"><div class="progress-fill${today >= goal ? " hit" : ""}" style="width:${Math.round(pct * 100)}%"></div></div>
      <div class="stat-small">${today >= goal ? "Goal reached! 🎉" : `${fmtNum(goal - today)} to go`} · Goal ${fmtNum(goal)}</div>
      ${avg ? `<div class="stat-link">7-day average: <strong>${fmtNum(avg)}</strong> steps</div>` : ""}
    </div>

    <h2>Log steps</h2>
    <div class="form-card">
      <div class="field-row">
        <input id="s-steps" type="number" inputmode="numeric" placeholder="${today ? today : "8000"}"
          oninput="document.getElementById('s-err').textContent=''" onkeydown="if(event.key==='Enter') saveSteps()">
        <span class="other-unit">steps</span>
      </div>
      <div class="field-row">
        <label for="s-date" class="field-label">Date</label>
        <input id="s-date" type="date" value="${dayKey()}" max="${dayKey()}">
      </div>
      <button class="primary-btn" onclick="saveSteps()">Save steps</button>
      <p id="s-err" class="error" role="alert"></p>
      <p class="hint">Find today's total in the iPhone Health app → Steps. Saving again for the same day replaces it.</p>
    </div>

    <h2>This week</h2>
    ${stepsWeek()}

    <h2>Daily goal</h2>
    <div class="form-card">
      <div class="field-row">
        <input id="s-goal" type="number" inputmode="numeric" value="${goal}"
          oninput="document.getElementById('s-goal-err').textContent=''">
        <button class="other-add" onclick="saveStepGoal()">Save</button>
      </div>
      <p id="s-goal-err" class="error" role="alert"></p>
    </div>

    ${list.length ? `
      <h2>History</h2>
      <div class="entries">
        ${list.map(s => `
          <div class="entry">
            <span class="entry-oz">${fmtNum(s.steps)}</span>
            <span class="entry-time">${fmtDate(s.ts, { weekday: "short", month: "short", day: "numeric" })}${s.steps >= goal ? " · ✅" : ""}</span>
            <button class="entry-del" aria-label="Delete steps for ${fmtDate(s.ts)}" onclick="deleteSteps(${s.ts})">✕</button>
          </div>`).join("")}
      </div>` : ""}`;
}
