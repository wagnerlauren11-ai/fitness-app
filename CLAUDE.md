# L Fitness — notes for Claude

A personal fitness and health tracker for one person, used as a home-screen web app on their iPhone.
This is their first app: they are new to coding and GitHub.

- Live site: https://wagnerlauren11-ai.github.io/fitness-app/ (GitHub Pages, branch `main`, root folder)
- Repo: github.com/wagnerlauren11-ai/fitness-app (public)
- Progress and decisions: `CHECKLIST.md`. Exercise list: `EXERCISES.md`.

## How to work with this user

- **One task at a time.** Don't stack several questions in one message. When a choice is needed, ask one thing.
- **"What's next"** → give the next step, or 3 options.
- **Move on automatically** to the next checklist step when one is finished. Only stop when you need a decision or something only they can do.
- **Keep `CHECKLIST.md` up to date after every request:** grouped sections, a progress bar (20 characters, `█` and `░`) with overall count and %, a group table, "Current step", and finished items moved to the ✅ Completed section.
- **GitHub steps must be very specific:** say which app (GitHub Desktop vs. github.com in a browser), where on screen, and the exact button name. They push with GitHub Desktop → **Push origin**.
- **Tell them when something is worth pushing** (they don't need to push after every change).
- **Background tasks:** give an update every 10 minutes from when the task starts, and right away if it finishes or gets stuck.
- When asked to pick colors or similar, they like a numbered list of choices.
- Ask before deleting anything.

## Privacy and safety rules

- Never ask for or handle their GitHub password. Sign-ins happen on GitHub's own site or in GitHub Desktop.
- Commits use the private GitHub noreply email: `366241561+wagnerlauren11-ai@users.noreply.github.com`. Never their personal email.
- The repo is public. **Health entries stay on the phone** (browser localStorage) and are never added to the repo or uploaded anywhere.
- Commit messages end with a `Co-Authored-By:` line for Claude.

## How the app is built

Plain HTML, CSS and JavaScript. No build step, no frameworks, no npm.

- `index.html` loads `css/style.css` and the scripts in `js/` (order matters: `store.js` first, `app.js` last).
- Pages are switched with hash routes (`#/water`, `#/health/bp`, `#/exercise/pull/<exercise-id>`); the router is `render()` in `js/app.js`.
- Data is saved in localStorage under the key `lfitness-v1` (see `EMPTY_DATA` in `js/store.js`). Add new keys there, and to `BACKUP_KEYS` in `js/backup.js`.
- `manifest.json` and `images/icons/` make it work as a home-screen app named "L Fitness".

| File | What it does |
|---|---|
| `js/store.js` | Saving/loading, `dayKey()`, `latestWeight()` |
| `js/app.js` | Homepage, Exercise page, exercise type list, router, `APP_VERSION` |
| `js/water.js` | Water: goal = last weight ÷ 2 oz, +12 oz per 30 workout minutes |
| `js/health.js`, `bp.js`, `bptrends.js`, `steps.js` | Health tab: weight, blood pressure (own Low/Average/High ranges, "How are you feeling?"), BP trends, steps |
| `js/programs.js` | Step-by-step (ABA task analysis) tracker for Push, Pull, Legs, Core, Endurance |
| `js/logs.js` | Simple logs: Walking, Yoga, Fitness class, Calisthenics |
| `js/pelvic.js` | Pelvic floor (pregnancy) daily checklist with ⓘ info panels |
| `js/progress.js` | Progress page |
| `js/backup.js` | Save/restore a backup file |
| `data/exercises.json` | The 35 step-by-step exercises: steps, criteria, muscle picture |
| `tools/muscles.py` | Draws `images/muscles/*.svg`: `python3 tools/muscles.py images/muscles` |

### Step-by-step (TA) rules
Each exercise has steps (weights, reps or times). For each step: **Baseline** (+ = mastered that same day, − = introduced), then practice sessions until mastered. Mastery criteria show at the bottom of each exercise and can be edited on the phone. Retention check (RC) is due N weeks after the whole program is mastered. Everything is worked out from a log, so Undo removes the last entry.

## Every time you change the app

1. **Bump the version** so the phone gets the new files (GitHub Pages caches for 10 minutes): change `APP_VERSION` in `js/app.js` **and** every `?v=...` in `index.html` to the same new value (format `YYYY.MM.DD-N`). The version shows at the bottom of the homepage.
2. **Test at phone size** (375 × 812) with a local server: `python3 -m http.server 8080` in this folder. Check there's no sideways scrolling.
3. If you add test data while testing, **back up localStorage first and restore it afterward**.
4. Commit, update `CHECKLIST.md`, and tell the user whether it's worth pushing.

## Design choices already made

- Colors: Terracotta (`data/theme.json`, CSS variables in `css/style.css`).
- Homepage stays simple: Water, Health, Exercise tiles (plus a small Backup link).
- No pinch-zoom. Pages don't scroll unless the content needs it.
- Pull emoji is 🤜. Muscle pictures show only the highlighted side, with an F or B badge.
- No sodium tracking (too tedious). No "which arm" for blood pressure.
- Started with a clean slate: old Numbers dates were not imported.
- Pelvic floor exercises are a simple checklist, not step-by-step tracking.
