// Backup and restore (checklist step 5.2)
// Your entries live only on this phone. This saves them to a file you keep (Files, iCloud Drive, email to yourself)
// and can load that file back. Nothing is sent anywhere by the app.

const BACKUP_KEYS = ["water", "weights", "steps", "bp", "workouts", "programs", "checks", "settings"];
const BACKUP_REMIND_DAYS = 14;

function backupCounts(d) {
  const programEntries = Object.values(d.programs || {}).reduce((s, p) => s + ((p.log && p.log.length) || 0), 0);
  return [
    ["Water entries", (d.water || []).length],
    ["Weights", (d.weights || []).length],
    ["Step days", (d.steps || []).length],
    ["BP readings", (d.bp || []).length],
    ["Workouts and activities", (d.workouts || []).length],
    ["Step-by-step entries", programEntries],
    ["Pelvic floor check-offs", Object.values(d.checks || {}).reduce((s, l) => s + l.length, 0)],
  ];
}

function lastBackupText() {
  const ts = store.data.settings.lastBackup;
  return ts ? fmtDate(ts, { month: "short", day: "numeric", year: "numeric" }) : "never";
}

function backupDue() {
  const ts = store.data.settings.lastBackup;
  const hasData = backupCounts(store.data).some(([, n]) => n > 0);
  return hasData && (!ts || Date.now() - ts > BACKUP_REMIND_DAYS * 86400000);
}

// ---------- actions ----------
async function saveBackup() {
  const msg = document.getElementById("b-msg");
  const done = () => {
    store.data.settings.lastBackup = Date.now();
    store.save();
    render(true);
    document.getElementById("b-msg").textContent = "✓ Backup saved.";
  };
  const payload = { app: "L Fitness", version: APP_VERSION, savedAt: new Date().toISOString(), data: store.data };
  const name = `L-Fitness-backup-${dayKey()}.json`;
  const file = new File([JSON.stringify(payload, null, 1)], name, { type: "application/json" });

  // On iPhone this opens the Share sheet: pick "Save to Files" (or Mail to yourself)
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      done();
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") { // closed the Share sheet without saving
      msg.textContent = "Backup not saved. Tap the button again when you're ready.";
      return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  done();
}

function pickRestoreFile() {
  document.getElementById("b-file").click();
}

function restoreBackup(input) {
  const err = document.getElementById("b-err");
  const f = input.files && input.files[0];
  input.value = "";
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try { parsed = JSON.parse(reader.result); } catch { err.textContent = "That file isn't an L Fitness backup."; return; }
    const d = parsed && parsed.data;
    const looksRight = d && typeof d === "object" && Array.isArray(d.water) && Array.isArray(d.bp) && d.settings;
    if (!looksRight) { err.textContent = "That file isn't an L Fitness backup."; return; }
    const summary = backupCounts(d).filter(([, n]) => n).map(([l, n]) => `${n} ${l.toLowerCase()}`).join(", ") || "no entries";
    const when = parsed.savedAt ? new Date(parsed.savedAt).toLocaleString() : "unknown date";
    if (!confirm(`Replace everything on this phone with the backup from ${when}?\n\nIt has ${summary}.\n\nAnything logged since that backup will be lost.`)) return;
    const restored = structuredClone(EMPTY_DATA);
    BACKUP_KEYS.forEach(k => { if (d[k] !== undefined) restored[k] = d[k]; });
    restored.settings = { ...EMPTY_DATA.settings, ...d.settings };
    const savedAt = Date.parse(parsed.savedAt);
    if (savedAt) restored.settings.lastBackup = Math.max(restored.settings.lastBackup || 0, savedAt);
    store.data = restored;
    store.save();
    render(true);
    document.getElementById("b-msg").textContent = "✓ Backup restored.";
  };
  reader.readAsText(f);
}

// ---------- page ----------
function backupPage() {
  const counts = backupCounts(store.data);
  return `
    ${backButton("/", "Home")}
    <h1>💾 Backup</h1>

    <div class="stat-card">
      <div class="stat-small">Last backup</div>
      <div class="stat-big log-big">${lastBackupText()}</div>
      <div class="stat-link backup-counts">
        ${counts.map(([l, n]) => `<div><span>${l}</span><strong>${n}</strong></div>`).join("")}
      </div>
    </div>

    <h2>Save a backup</h2>
    <div class="form-card">
      <button class="primary-btn" onclick="saveBackup()">Save backup file</button>
      <p id="b-msg" class="hint backup-msg" role="status"></p>
      <p class="hint">Your entries are only stored on this phone. When the Share menu opens, tap <strong>Save to Files</strong> and pick <strong>iCloud Drive</strong>. Doing this every couple of weeks keeps everything safe if Safari's data is ever cleared or you get a new phone.</p>
    </div>

    <h2>Restore</h2>
    <div class="form-card">
      <button class="undo restore-btn" onclick="pickRestoreFile()">Load a backup file…</button>
      <input id="b-file" type="file" accept=".json,application/json" hidden onchange="restoreBackup(this)">
      <p id="b-err" class="error" role="alert"></p>
      <p class="hint">Replaces what's on this phone with the backup. You'll be asked to confirm first.</p>
    </div>`;
}
