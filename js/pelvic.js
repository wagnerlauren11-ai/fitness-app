// Pelvic floor (pregnancy): a simple daily checklist. Tap an exercise to mark "I did this today".
// Saved in store.data.checks as { "2026-12-07": ["slow-kegels", ...] }

const PELVIC = [
  { id: "slow-kegels", name: "Slow Kegels", group: "Pelvic Floor", img: "pelvic-floor", how: "Hold 5–10 sec, relax the same", tip: "Squeeze and lift, then relax fully for as long as you held. Keep breathing." },
  { id: "ball-squeezes", name: "Ball Squeezes", group: "Pelvic Floor", img: "pelvic-floor", how: "Ball or pillow between knees", tip: "Seated or in a supported bridge. Lift the pelvic floor as you squeeze." },
  { id: "tva-breathing", name: "TVA Breathing", group: "Deep Core", img: "deep-core", how: "Breathe out, hug baby to spine", tip: "No bracing or breath holding." },
  { id: "glute-bridges", name: "Glute Bridges", group: "Glutes", img: "glutes", how: "Lift hips, squeeze glutes", tip: "After about 20 weeks, prop your upper back on a wedge or pillows instead of lying flat." },
  { id: "clamshells", name: "Clamshells", group: "Glutes", img: "glutes", how: "On your side, open and close knees" },
  { id: "fire-hydrants", name: "Fire Hydrants", group: "Glutes", img: "glutes", how: "Hands and knees, knee out to side" },
  { id: "bodyweight-squats", name: "Bodyweight Squats", group: "Hips and Legs", img: "hips-legs", how: "Lift pelvic floor as you stand" },
  { id: "sumo-squats", name: "Sumo Squats", group: "Hips and Legs", img: "hips-legs", how: "Wide stance, hold low" },
  { id: "deep-squat-hold", name: "Deep Squat Hold", group: "Hips and Legs", img: "hips-legs", how: "Hold a low squat", tip: "Hold onto a counter or sit on a yoga block if you need support." },
  { id: "cat-cow", name: "Cat-Cow", group: "Back and Core", img: "back-core", how: "Arch and round with your breath" },
  { id: "bird-dogs", name: "Bird Dogs", group: "Back and Core", img: "back-core", how: "Reach opposite arm and leg" },
  { id: "childs-pose", name: "Child's Pose (Wide Knees)", group: "Back and Core", img: "back-core", how: "Knees wide, breathe into your pelvis" },
];

function checksOn(key) {
  return (store.data.checks && store.data.checks[key]) || [];
}

function pelvicDate() {
  const el = document.getElementById("pf-date");
  return (el && el.value) || dayKey();
}

function togglePelvic(id) {
  if (!store.data.checks) store.data.checks = {};
  const key = pelvicDate();
  const list = checksOn(key);
  store.data.checks[key] = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  if (!store.data.checks[key].length) delete store.data.checks[key];
  store.save();
  pelvicViewDate = key;
  render(true);
}

let pelvicViewDate = null; // lets you check off an earlier day

function changePelvicDate(v) {
  pelvicViewDate = v && v <= dayKey() ? v : dayKey();
  render(true);
}

function pelvicWeek() {
  let html = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
    const n = checksOn(dayKey(d.getTime())).length;
    html += `
      <div class="week-day${i === 0 ? " today" : ""}" title="${n} done">
        <div class="week-num">${n || ""}</div>
        <div class="week-bar"><div class="week-fill hit" style="height:${Math.round(n / PELVIC.length * 100)}%"></div></div>
        <div class="week-label">${d.toLocaleDateString(undefined, { weekday: "narrow" })}</div>
      </div>`;
  }
  return `<div class="week">${html}</div>`;
}

function pelvicPage() {
  const key = pelvicViewDate && pelvicViewDate <= dayKey() ? pelvicViewDate : dayKey();
  const done = checksOn(key);
  const isToday = key === dayKey();
  const groups = [];
  PELVIC.forEach(x => {
    let g = groups.find(y => y.name === x.group);
    if (!g) groups.push(g = { name: x.group, img: x.img, items: [] });
    g.items.push(x);
  });

  return `
    ${backButton("/exercise", "Exercise")}
    <h1>🌸 Pelvic floor</h1>

    <div class="stat-card">
      <div class="stat-big">${done.length}<span> of ${PELVIC.length} done ${isToday ? "today" : fmtDate(key + "T12:00", { weekday: "short", month: "short", day: "numeric" })}</span></div>
      <div class="progress"><div class="progress-fill hit" style="width:${Math.round(done.length / PELVIC.length * 100)}%"></div></div>
      <div class="field-row date-row">
        <label for="pf-date" class="field-label">Date</label>
        <input id="pf-date" type="date" value="${key}" max="${dayKey()}" onchange="changePelvicDate(this.value)">
      </div>
    </div>

    ${groups.map(g => `
      <div class="muscle-head">
        <img src="images/muscles/${g.img}.svg" alt="" class="muscle-thumb">
        <h2>${g.name}</h2>
      </div>
      <div class="list">
        ${g.items.map(x => {
          const on = done.includes(x.id);
          return `
          <button class="row check-row${on ? " on" : ""}" onclick="togglePelvic('${x.id}')" aria-pressed="${on}">
            <span class="check-box">${on ? "✓" : ""}</span>
            <span class="ex-main"><span class="label">${x.name}</span><span class="sub">${x.how}</span>
              ${x.tip ? `<span class="check-tip">💡 ${x.tip}</span>` : ""}</span>
          </button>`;
        }).join("")}
      </div>`).join("")}

    <h2>This week</h2>
    ${pelvicWeek()}
    <p class="hint tr-foot">Check with your OB or midwife about which exercises are right for you. Stop if you have pain, bleeding, leaking fluid, dizziness, or contractions.</p>`;
}
