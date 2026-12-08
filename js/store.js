// Saves everything on this phone (in the browser's local storage).
// Nothing here is ever uploaded to GitHub.

const STORE_KEY = "lfitness-v1";

const EMPTY_DATA = {
  water: [],     // { ts: time in ms, oz: number }
  weights: [],   // { ts, lbs }                       (Health tab, step 4.3)
  steps: [],     // { ts (noon of that day), steps }  (Health tab)
  bp: [],        // { ts, sys, dia, pulse, ... }      (Health tab, step 4.2)
  workouts: [],  // { ts, minutes, type, ... }        (Exercise trackers)
  checks: {},    // { "YYYY-MM-DD": [exercise ids] }  (Pelvic floor checklist)
  programs: {},  // { [exercise id]: { log: [...], criteria? } }  (step-by-step charts)
  settings: {
    waterWorkoutBonus: true,  // add 12 oz per 30 workout minutes
  },
};

const store = {
  data: null,

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      this.data = { ...structuredClone(EMPTY_DATA), ...saved };
      this.data.settings = { ...EMPTY_DATA.settings, ...(saved && saved.settings) };
    } catch {
      this.data = structuredClone(EMPTY_DATA);
    }
  },

  save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(this.data));
  },
};

// "2026-12-07" style key for the local calendar day of a time
function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function onDay(list, key) {
  return list.filter(e => dayKey(e.ts) === key);
}

function latestWeight() {
  const w = [...store.data.weights].sort((a, b) => b.ts - a.ts)[0];
  return w ? w.lbs : null;
}

store.load();
