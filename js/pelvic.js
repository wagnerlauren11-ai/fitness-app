// Pelvic floor (pregnancy): a simple daily checklist. Tap an exercise to mark "I did this today".
// Saved in store.data.checks as { "2026-12-07": ["slow-kegels", ...] }

const PELVIC = [
  { id: "slow-kegels", name: "Slow Kegels", group: "Pelvic Floor", img: "pelvic-floor",
    steps: ["Sit, stand, or lie on your side and breathe normally.", "Squeeze the muscles you'd use to stop peeing and lift them up and in.", "Hold for 5–10 seconds without holding your breath or squeezing your glutes.", "Let go completely and rest for the same amount of time."],
    try: "10 reps, up to 3 times a day", tip: "The relax part matters as much as the squeeze. If you can't hold long, start with 3 seconds." },
  { id: "ball-squeezes", name: "Ball Squeezes", group: "Pelvic Floor", img: "pelvic-floor",
    steps: ["Sit tall on a chair (or do a supported bridge) with a small ball or pillow between your knees.", "Breathe in to get ready.", "Breathe out, lift your pelvic floor, and squeeze the ball with your inner thighs.", "Hold 3–10 seconds, then release slowly."],
    try: "2 sets of 10" },
  { id: "tva-breathing", name: "TVA Breathing", group: "Deep Core", img: "deep-core",
    steps: ["Sit tall or get on hands and knees.", "Breathe in and let your belly and ribs expand.", "Breathe out slowly and gently draw your belly button in, like hugging the baby toward your spine.", "Relax completely on the next breath in."],
    try: "10–20 slow breaths", tip: "Gentle only. No bracing, crunching, or holding your breath." },
  { id: "glute-bridges", name: "Glute Bridges", group: "Glutes", img: "glutes",
    steps: ["Lie back with knees bent and feet flat, hip-width apart.", "Breathe out, lift your pelvic floor, and press through your heels to lift your hips.", "Squeeze your glutes at the top, keeping your ribs down.", "Lower slowly with control."],
    try: "3 sets of 10–15", tip: "After about 20 weeks, prop your upper back on a wedge, couch edge, or pillows instead of lying flat." },
  { id: "clamshells", name: "Clamshells", group: "Glutes", img: "glutes",
    steps: ["Lie on your side with hips and knees bent, feet together. Support your head and belly with pillows.", "Keep your feet touching and lift your top knee up like a clamshell opening.", "Don't let your hips roll back.", "Lower slowly. Switch sides after your set."],
    try: "3 sets of 10–20 each side", tip: "Too easy? Add a light resistance band above your knees." },
  { id: "fire-hydrants", name: "Fire Hydrants", group: "Glutes", img: "glutes",
    steps: ["Start on hands and knees, hands under shoulders, knees under hips.", "Keep the knee bent and lift one leg out to the side.", "Keep your back flat and hips level. Only go as high as you can without tipping.", "Lower slowly. Switch sides after your set."],
    try: "3 sets of 10–15 each side" },
  { id: "bodyweight-squats", name: "Bodyweight Squats", group: "Hips and Legs", img: "hips-legs",
    steps: ["Stand with feet about shoulder-width apart, toes slightly out.", "Breathe in as you sit your hips back and down like sitting in a chair.", "Keep your chest up and knees in line with your toes.", "Breathe out and lift your pelvic floor as you stand back up."],
    try: "3 sets of 10–20", tip: "Hold a counter or squat to a chair if your balance feels off." },
  { id: "sumo-squats", name: "Sumo Squats", group: "Hips and Legs", img: "hips-legs",
    steps: ["Stand with feet wider than your hips, toes turned out.", "Lower straight down, letting your knees open toward your toes.", "Hold 3 seconds at the bottom and breathe into your hips.", "Breathe out and lift your pelvic floor as you stand."],
    try: "3 sets of 8–15" },
  { id: "deep-squat-hold", name: "Deep Squat Hold", group: "Hips and Legs", img: "hips-legs",
    steps: ["Stand with feet wide and toes out.", "Lower into a deep squat, heels down if you can.", "Press your elbows gently into your inner knees with hands together.", "Breathe slowly and let your pelvic floor relax and widen."],
    try: "Hold 30 seconds to 2 minutes", tip: "Hold onto a counter or sit on a yoga block if you need support. Skip if your provider says to avoid deep squats." },
  { id: "cat-cow", name: "Cat-Cow", group: "Back and Core", img: "back-core",
    steps: ["Start on hands and knees.", "Breathe in, let your belly drop, and lift your chest and tailbone (cow).", "Breathe out, round your back toward the ceiling, and tuck your chin and tailbone (cat).", "Move slowly with each breath."],
    try: "8–15 rounds" },
  { id: "bird-dogs", name: "Bird Dogs", group: "Back and Core", img: "back-core",
    steps: ["Start on hands and knees with a flat back.", "Breathe out, gently lift your pelvic floor, and reach one arm forward and the opposite leg back.", "Keep your hips level, like balancing a cup on your back.", "Return slowly and switch sides."],
    try: "3 sets of 8–12 each side", tip: "Wobbly? Slide the leg back along the floor instead of lifting it." },
  { id: "childs-pose", name: "Child's Pose (Wide Knees)", group: "Back and Core", img: "back-core",
    steps: ["Kneel with big toes together and knees wide to make room for your belly.", "Sit your hips back toward your heels and walk your hands forward.", "Rest your head on your hands, a pillow, or a block.", "Breathe slowly into your back and the back of your pelvis."],
    try: "Hold 30 seconds to 2 minutes" },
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
let pelvicInfoOpen = null;  // which exercise's info is showing

function togglePelvicInfo(id) {
  pelvicInfoOpen = pelvicInfoOpen === id ? null : id;
  render(true);
}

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
          const open = pelvicInfoOpen === x.id;
          return `
          <div class="check-item${on ? " on" : ""}${open ? " open" : ""}">
            <button class="check-row" onclick="togglePelvic('${x.id}')" aria-pressed="${on}">
              <span class="check-box">${on ? "✓" : ""}</span>
              <span class="label">${x.name}</span>
            </button>
            <button class="info-btn" onclick="togglePelvicInfo('${x.id}')" aria-expanded="${open}" aria-label="How to do ${x.name}">${open ? "✕" : "i"}</button>
            ${open ? `
              <div class="info-panel">
                <ol>${x.steps.map(st => `<li>${st}</li>`).join("")}</ol>
                <div class="info-try"><strong>Try:</strong> ${x.try}</div>
                ${x.tip ? `<div class="info-tip">💡 ${x.tip}</div>` : ""}
              </div>` : ""}
          </div>`;
        }).join("")}
      </div>`).join("")}

    <h2>This week</h2>
    ${pelvicWeek()}
    <p class="hint tr-foot">Check with your OB or midwife about which exercises are right for you. Stop if you have pain, bleeding, leaking fluid, dizziness, or contractions.</p>`;
}
