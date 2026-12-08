// Fitness & Health — main app
// Pages are switched with the part of the address after "#", e.g. index.html#/exercise

const APP_VERSION = "2026.12.07-11"; // shown at the bottom of the homepage
const app = document.getElementById("app");
let exercises = [];

// Exercise types shown on the Exercise page.
// "day" matches the "day" field in data/exercises.json; log-style activities have no day.
const EXERCISE_TYPES = [
  { id: "push",         icon: "💪", label: "Push",          day: "Push" },
  { id: "pull",         icon: "🤜", label: "Pull",          day: "Pull" },
  { id: "legs",         icon: "🦵", label: "Legs",          day: "Legs" },
  { id: "core",         icon: "🔥", label: "Core",          day: "Core" },
  { id: "endurance",    icon: "🚴", label: "Endurance",     day: "Endurance", sub: "Elliptical, bike, stairs, treadmill" },
  { id: "walking",      icon: "🚶", label: "Walking",       sub: "Minutes, miles, steps" },
  { id: "yoga",         icon: "🧘", label: "Yoga",          sub: "Minutes and style" },
  { id: "class",        icon: "🎽", label: "Fitness class", sub: "Class name, minutes, effort" },
  { id: "calisthenics", icon: "🤸", label: "Calisthenics",  sub: "Exercise, sets, reps" },
  { id: "pelvic",       icon: "🌸", label: "Pelvic floor",  sub: "Pregnancy checklist", checklist: true },
];

// ---------- helpers ----------
function todayText() {
  return new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

function backButton(to, text = "Back") {
  return `<button class="back" onclick="go('${to}')">‹ ${text}</button>`;
}

function go(path) {
  location.hash = path;
}

function countFor(day) {
  return exercises.filter(e => e.day === day).length;
}

function musclesFor(day) {
  return [...new Set(exercises.filter(e => e.day === day).map(e => e.muscleGroup))].join(", ");
}

// ---------- pages ----------
function homePage() {
  return `
    <p class="date">${todayText()}</p>
    <h1>What are you tracking?</h1>
    <div class="tiles">
      <button class="tile water" onclick="go('/water')">
        <span class="icon">💧</span>
        <span><span class="label">Water</span><span class="sub">${waterTotal()} of ${waterGoal().total} oz today</span></span>
        <span class="chev">›</span>
      </button>
      <button class="tile health" onclick="go('/health')">
        <span class="icon">❤️</span>
        <span><span class="label">Health</span><span class="sub">Blood pressure, weight, and steps</span></span>
        <span class="chev">›</span>
      </button>
      <button class="tile exercise" onclick="go('/exercise')">
        <span class="icon">🏋️</span>
        <span><span class="label">Exercise</span><span class="sub">Gym days and activities</span></span>
        <span class="chev">›</span>
      </button>
    </div>
    <button class="backup-link${backupDue() ? " due" : ""}" onclick="go('/backup')">💾 ${backupDue() ? "Time to back up your data" : "Backup"} · last ${lastBackupText()}</button>
    <p class="version">Version ${APP_VERSION}</p>`;
}

function exercisePage() {
  const row = t => {
    const sub = t.sub || (t.day ? `${countFor(t.day)} exercises · ${musclesFor(t.day)}` : "");
    return `
      <button class="row" onclick="go('/exercise/${t.id}')">
        <span class="icon">${t.icon}</span>
        <span><span class="label">${t.label}</span><span class="sub">${sub}</span></span>
        <span class="chev">›</span>
      </button>`;
  };
  const gym = EXERCISE_TYPES.filter(t => t.day && t.day !== "Endurance");
  const other = EXERCISE_TYPES.filter(t => (!t.day || t.day === "Endurance") && !t.checklist);
  const pelvic = EXERCISE_TYPES.find(t => t.id === "pelvic");
  const pfDone = checksOn(dayKey()).length;
  return `
    ${backButton("/", "Home")}
    <h1>Exercise</h1>
    <div class="list">
      <button class="row" onclick="go('/exercise/progress')">
        <span class="icon">📈</span>
        <span><span class="label">Progress</span><span class="sub">Calendar, minutes, steps mastered, retention checks</span></span>
        <span class="chev">›</span>
      </button>
    </div>
    <h2>Gym days</h2>
    <div class="list">${gym.map(row).join("")}</div>
    <h2>Cardio and activities</h2>
    <div class="list">${other.map(row).join("")}</div>
    <h2>Pregnancy</h2>
    <div class="list">${row({ ...pelvic, sub: pfDone ? `${pfDone} of ${PELVIC.length} done today` : `${PELVIC.length} exercises · tap to check off` })}</div>`;
}

function comingSoon(title, back, backText, note) {
  return `
    ${backButton(back, backText)}
    <h1>${title}</h1>
    <div class="soon"><strong>Coming soon</strong>${note}</div>`;
}

// ---------- router ----------
function render(keepScroll = false) {
  const path = location.hash.replace(/^#/, "") || "/";
  let html;
  if (path === "/") html = homePage();
  else if (path === "/exercise") html = exercisePage();
  else if (path === "/water") html = waterPage();
  else if (path === "/health") html = healthPage();
  else if (path === "/backup") html = backupPage();
  else if (path === "/health/weight") html = weightPage();
  else if (path === "/health/steps") html = stepsPage();
  else if (path === "/health/bp") html = bpPage();
  else if (path === "/health/bp/trends") html = bpTrendsPage();
  else if (path === "/exercise/progress") html = progressPage();
  else if (path === "/exercise/pelvic") html = pelvicPage();
  else if (path.startsWith("/exercise/")) {
    const [, , typeId, exPart] = path.split("/");
    const t = EXERCISE_TYPES.find(x => x.id === typeId);
    if (t && DAY_IDS[typeId]) html = exPart ? exercisePageFor(typeId, exPart) : dayPage(typeId);
    else if (t && LOG_TYPES[typeId]) html = logPage(typeId);
    else html = t ? comingSoon(`${t.icon} ${t.label}`, "/exercise", "Exercise", "This tracker gets built in checklist group 4")
             : homePage();
  } else html = homePage();
  app.innerHTML = html;
  if (!keepScroll) window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => render());

// Turn off pinch-to-zoom (iPhone Safari ignores the viewport setting on its own)
["gesturestart", "gesturechange", "gestureend"].forEach(t =>
  document.addEventListener(t, e => e.preventDefault(), { passive: false }));

fetch("data/exercises.json")
  .then(r => r.json())
  .then(d => { exercises = d.exercises; })
  .catch(() => { /* still show the pages if the list can't load */ })
  .finally(render);
