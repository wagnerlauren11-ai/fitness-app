// Water tracker (checklist step 4.1)

const WATER_BUTTONS = [
  { label: "Cup", oz: 8 },
  { label: "Glass", oz: 12 },
  { label: "Bottle", oz: 16 },
  { label: "Large bottle", oz: 24 },
];
const DEFAULT_WATER_GOAL = 64; // used until a weight is logged
const OZ_PER_30_MIN = 12;

// Goal = last recorded weight ÷ 2, plus 12 oz for every 30 workout minutes that day
function waterGoal(key = dayKey()) {
  const weight = latestWeight();
  const base = weight ? Math.round(weight / 2) : DEFAULT_WATER_GOAL;
  let bonus = 0;
  if (store.data.settings.waterWorkoutBonus) {
    const minutes = onDay(store.data.workouts, key).reduce((s, w) => s + (w.minutes || 0), 0);
    bonus = Math.floor(minutes / 30) * OZ_PER_30_MIN;
  }
  return { base, bonus, total: base + bonus, fromWeight: weight };
}

function waterTotal(key = dayKey()) {
  return onDay(store.data.water, key).reduce((s, e) => s + e.oz, 0);
}

// ---------- actions ----------
function addWater(oz) {
  store.data.water.push({ ts: Date.now(), oz });
  store.save();
  render(true);
}

function addOtherWater() {
  const input = document.getElementById("other-oz");
  const err = document.getElementById("other-err");
  const oz = Number(input.value);
  if (!input.value || !(oz > 0) || oz > 200) {
    err.textContent = "Enter an amount between 1 and 200 oz";
    input.focus();
    return;
  }
  addWater(Math.round(oz * 10) / 10);
}

function undoWater() {
  const today = onDay(store.data.water, dayKey());
  if (!today.length) return;
  const last = today.reduce((a, b) => (a.ts > b.ts ? a : b));
  store.data.water = store.data.water.filter(e => e !== last);
  store.save();
  render(true);
}

function deleteWater(ts) {
  store.data.water = store.data.water.filter(e => e.ts !== ts);
  store.save();
  render(true);
}

// ---------- page ----------
function waterRing(total, goal) {
  const r = 84, c = 2 * Math.PI * r;
  const pct = Math.min(total / goal, 1);
  const done = total >= goal;
  return `
    <div class="ring-wrap">
      <svg viewBox="0 0 200 200" class="ring" aria-hidden="true">
        <circle cx="100" cy="100" r="${r}" class="ring-track"/>
        <circle cx="100" cy="100" r="${r}" class="ring-fill"
          stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"
          transform="rotate(-90 100 100)"/>
      </svg>
      <div class="ring-center">
        <div class="ring-big">${total}<span> oz</span></div>
        <div class="ring-small">${done ? "Goal reached! 🎉" : `${goal - total} oz to go`}</div>
      </div>
    </div>`;
}

function weekBars() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    const key = dayKey(d.getTime());
    const total = waterTotal(key), goal = waterGoal(key).total;
    days.push({ label: d.toLocaleDateString(undefined, { weekday: "narrow" }), total, pct: Math.min(total / goal, 1), today: i === 0, hit: total >= goal });
  }
  return `
    <div class="week">
      ${days.map(d => `
        <div class="week-day${d.today ? " today" : ""}" title="${d.total} oz">
          <div class="week-bar"><div class="week-fill${d.hit ? " hit" : ""}" style="height:${Math.round(d.pct * 100)}%"></div></div>
          <div class="week-label">${d.label}</div>
        </div>`).join("")}
    </div>`;
}

function waterPage() {
  const goal = waterGoal();
  const total = waterTotal();
  const today = onDay(store.data.water, dayKey()).sort((a, b) => b.ts - a.ts);
  const time = ts => new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  const goalNote = goal.fromWeight
    ? `Goal ${goal.total} oz · ${goal.fromWeight} lbs ÷ 2${goal.bonus ? ` + ${goal.bonus} oz workout bonus` : ""}`
    : `Goal ${goal.total} oz · log your weight in Health to personalize it`;

  return `
    ${backButton("/", "Home")}
    <h1>💧 Water</h1>
    ${waterRing(total, goal.total)}
    <p class="goal-note">${goalNote}</p>

    <div class="quick">
      ${WATER_BUTTONS.map(b => `
        <button class="quick-btn" onclick="addWater(${b.oz})">
          <span class="quick-oz">+${b.oz}</span><span class="quick-label">${b.label}</span>
        </button>`).join("")}
    </div>

    <div class="other">
      <input id="other-oz" type="number" inputmode="decimal" min="1" max="200" placeholder="Other amount"
        oninput="document.getElementById('other-err').textContent=''"
        onkeydown="if(event.key==='Enter') addOtherWater()">
      <span class="other-unit">oz</span>
      <button class="other-add" onclick="addOtherWater()">Add</button>
    </div>
    <p id="other-err" class="error" role="alert"></p>

    <h2>Today</h2>
    ${today.length ? `
      <div class="entries">
        ${today.map(e => `
          <div class="entry">
            <span class="entry-oz">${e.oz} oz</span>
            <span class="entry-time">${time(e.ts)}</span>
            <button class="entry-del" aria-label="Delete ${e.oz} oz at ${time(e.ts)}" onclick="deleteWater(${e.ts})">✕</button>
          </div>`).join("")}
      </div>
      <button class="undo" onclick="undoWater()">↶ Undo last</button>`
    : `<p class="empty">No water logged yet today. Tap a button above to start.</p>`}

    <h2>This week</h2>
    ${weekBars()}`;
}
