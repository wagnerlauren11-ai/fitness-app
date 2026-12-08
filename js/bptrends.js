// Blood pressure trends (checklist step 4.11)
// When is it low (time of day), how water and exercise line up with it, and how you felt in each range.

const TIMES = ["Morning", "Afternoon", "Evening", "Night"];
const WATER_BUCKETS = [
  { label: "Under 16 oz", test: oz => oz < 16 },
  { label: "16–39 oz", test: oz => oz >= 16 && oz < 40 },
  { label: "40 oz or more", test: oz => oz >= 40 },
];
const MIN_READINGS = 3;

// Water logged that day up to the moment of the reading
function waterBefore(ts) {
  const key = dayKey(ts);
  return store.data.water.filter(w => w.ts <= ts && dayKey(w.ts) === key).reduce((s, w) => s + w.oz, 0);
}

// Did you exercise that day? (workout minutes, an activity log, or a step-by-step entry)
function exercisedOn(key) {
  if (store.data.workouts.some(w => dayKey(w.ts) === key)) return true;
  return Object.values(store.data.programs || {}).some(p => p.log.some(e => dayKey(e.ts) === key));
}

function groupStats(list) {
  const n = list.length;
  if (!n) return { n: 0 };
  const cats = { low: 0, average: 0, high: 0 };
  list.forEach(r => cats[r.cat]++);
  return {
    n,
    sys: Math.round(list.reduce((s, r) => s + r.sys, 0) / n),
    dia: Math.round(list.reduce((s, r) => s + r.dia, 0) / n),
    cats,
    lowPct: Math.round(cats.low / n * 100),
  };
}

// One row: label, average, and a stacked Low / Average / High bar
function trendRow(label, st) {
  if (!st.n) return `
    <div class="tr-row"><div class="tr-top"><span class="tr-label">${label}</span><span class="tr-avg">no readings</span></div>
      <div class="tr-bar empty-bar"></div></div>`;
  const seg = k => st.cats[k] ? `<span style="width:${st.cats[k] / st.n * 100}%;background:${BP_CATEGORIES[k].color}"></span>` : "";
  return `
    <div class="tr-row">
      <div class="tr-top"><span class="tr-label">${label}</span>
        <span class="tr-avg">avg <strong>${st.sys}/${st.dia}</strong> · ${st.n} reading${st.n > 1 ? "s" : ""}${st.cats.low ? ` · <span class="tr-low">${st.lowPct}% low</span>` : ""}</span></div>
      <div class="tr-bar">${seg("low")}${seg("average")}${seg("high")}</div>
    </div>`;
}

function bpTrendsPage() {
  const all = store.data.bp.map(r => ({
    ...r, cat: bpCategory(r.sys, r.dia), time: timeOfDay(r.ts),
    water: waterBefore(r.ts), exercised: exercisedOn(dayKey(r.ts)),
  }));
  const back = backButton("/health/bp", "Blood pressure");

  if (all.length < MIN_READINGS) return `
    ${back}
    <h1>📊 BP trends</h1>
    <div class="soon"><strong>Log ${MIN_READINGS - all.length} more reading${MIN_READINGS - all.length > 1 ? "s" : ""}</strong>
      Trends need at least ${MIN_READINGS} readings. The more you log at different times of day, the clearer they get.</div>`;

  const overall = groupStats(all);
  const byTime = TIMES.map(t => ({ t, st: groupStats(all.filter(r => r.time === t)) }));
  const byWater = WATER_BUCKETS.map(b => ({ b, st: groupStats(all.filter(r => b.test(r.water))) }));
  const ex = groupStats(all.filter(r => r.exercised)), rest = groupStats(all.filter(r => !r.exercised));

  // Plain-language takeaways (only when there's something to say)
  const notes = [];
  const lowTimes = byTime.filter(x => x.st.n && x.st.cats.low).sort((a, b) => b.st.lowPct - a.st.lowPct || b.st.n - a.st.n);
  if (overall.cats.low && lowTimes.length) {
    const top = lowTimes[0];
    notes.push(`Low readings happen most in the <strong>${top.t.toLowerCase()}</strong> (${top.st.cats.low} of ${top.st.n} readings, ${top.st.lowPct}%).`);
  } else if (!overall.cats.low) notes.push("No low readings so far.");
  const wLow = byWater[0].st, wHigh = byWater[2].st;
  if (wLow.n && wHigh.n && wLow.lowPct !== wHigh.lowPct)
    notes.push(`With 40+ oz of water before a reading, <strong>${wHigh.lowPct}%</strong> were low, compared to <strong>${wLow.lowPct}%</strong> with under 16 oz.`);
  if (ex.n && rest.n) {
    const d = ex.sys - rest.sys;
    notes.push(`On workout days your average top number is <strong>${Math.abs(d)} ${d >= 0 ? "higher" : "lower"}</strong> than on rest days (${ex.sys} vs ${rest.sys}).`);
  }
  const badLow = all.filter(r => r.feeling === "bad");
  if (badLow.length) {
    const lows = badLow.filter(r => r.cat === "low").length;
    notes.push(`You felt <strong>Bad</strong> ${badLow.length} time${badLow.length > 1 ? "s" : ""}; ${lows} of those ${lows === 1 ? "was" : "were"} a low reading.`);
  }

  const feel = FEELINGS;
  const cell = (cat, f) => {
    const n = all.filter(r => r.cat === cat && r.feeling === f).length;
    const tot = all.filter(r => r.cat === cat).length;
    return `<td>${n ? `<strong>${n}</strong><span class="ft-pct">${Math.round(n / tot * 100)}%</span>` : "–"}</td>`;
  };

  return `
    ${back}
    <h1>📊 BP trends</h1>

    <div class="stat-card">
      <div class="stat-small">All ${overall.n} readings</div>
      <div class="stat-big">${overall.sys}/${overall.dia}<span> average</span></div>
      <div class="tr-bar big">${["low", "average", "high"].map(k => overall.cats[k] ? `<span style="width:${overall.cats[k] / overall.n * 100}%;background:${BP_CATEGORIES[k].color}"></span>` : "").join("")}</div>
      <div class="tr-legend">${["low", "average", "high"].map(k => `<span><span class="bp-dot" style="background:${BP_CATEGORIES[k].color}"></span>${BP_CATEGORIES[k].label} ${overall.cats[k]}</span>`).join("")}</div>
      ${notes.length ? `<ul class="tr-notes">${notes.map(n => `<li>${n}</li>`).join("")}</ul>` : ""}
    </div>

    <h2>Time of day</h2>
    <div class="form-card tr-card">${byTime.map(x => trendRow(x.t, x.st)).join("")}</div>

    <h2>Water before the reading</h2>
    <div class="form-card tr-card">${byWater.map(x => trendRow(x.b.label, x.st)).join("")}
      <p class="hint">Counts water logged that day up to the time of the reading.</p></div>

    <h2>Exercise</h2>
    <div class="form-card tr-card">${trendRow("Workout days", ex)}${trendRow("Rest days", rest)}
      <p class="hint">A workout day is any day with workout minutes, an activity, or a step-by-step entry.</p></div>

    <h2>How you felt in each range</h2>
    <div class="ta-wrap">
      <table class="ta feel-table">
        <thead><tr><th></th>${feel.map(f => `<th>${f.emoji} ${f.label}</th>`).join("")}</tr></thead>
        <tbody>${["low", "average", "high"].map(cat => `
          <tr><td class="ta-step">${bpChip(cat)}</td>${feel.map(f => cell(cat, f.id)).join("")}</tr>`).join("")}
        </tbody>
      </table>
    </div>
    <p class="hint tr-foot">These are patterns in your own readings, not medical advice. Share anything worrying with your doctor.</p>`;
}
