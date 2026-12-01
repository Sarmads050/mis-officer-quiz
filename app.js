/* MIS Officer Practice Test - app logic (v4, simple English).
   Data: data/questions.js (window.MIS_QUESTIONS). Progress: localStorage "mis.state". AI key: localStorage "mis.ai" (never in backups).
   Modes: learn (instant feedback), mock (timed exam, 90 min), revision (spaced repetition), AI tutor / generator / coach. */
(function () {
  "use strict";
  const TEST_DATE = new Date(2026, 11, 5);
  const SEC = { ana: "Analytical Reasoning", passage: "Passage Comprehension", math: "Basic Maths", eng: "English", iq: "IQ", excel: "MS Excel" };
  const SEC_SHORT = { ana: "Analytical", passage: "Passage", math: "Maths", eng: "English", iq: "IQ", excel: "Excel" };
  const FULL = [["ana", 28], ["passage", 20], ["math", 18], ["eng", 14], ["iq", 10], ["excel", 10]];
  const QUICK = [["ana", 6], ["passage", 10], ["math", 5], ["eng", 3], ["iq", 3], ["excel", 3]];
  const L = "ABCDEFGH";
  const HINTG = { Synonyms: "Pick the word that means the same.", Antonyms: "Pick the word that means the opposite.", Analogies: "Pick the pair with the same relationship." };
  const ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></svg>',
    practice: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/></svg>',
    stats: '<svg viewBox="0 0 24 24"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    cross: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>'
  };
  const D = window.MIS_QUESTIONS;
  const root = document.getElementById("app");
  const tabbar = document.getElementById("tabbar");
  let BYID = {}, ST = null, CUR = null, AI = null, installEvt = null, toastT = null, lastRoute = null, timerId = null, busy = false;

  /* ---------- helpers ---------- */
  const h = (s) => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0; return x.toString(16); };
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const dkey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dkey(new Date());
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dkey(d); };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = () => { try { localStorage.setItem("mis.state", JSON.stringify(ST)); } catch (e) {} };
  const saveAI = () => { try { localStorage.setItem("mis.ai", JSON.stringify(AI)); } catch (e) {} };
  const fmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3000);
  }

  /* ---------- topics and easy methods (pen and paper, no calculator) ---------- */
  const TIPS = [
    ["Series", /next number|series|sequence|wrong term/i, /\d\s*,\s*\d/, "First find the DIFFERENCE between the numbers (+ or -). If it is not equal, look at the difference of the differences, or try multiply/divide (x2, /2), squares (4, 9, 16, 25), cubes (8, 27, 64, 125) and primes (2, 3, 5, 7, 11, 13)."],
    ["Percentage", /%|percent/i, null, "10% = remove one zero. 5% = half of 10%. 20% = double 10%. 25% = one quarter. Increase or decrease % = (change / OLD number) x 100."],
    ["Average", /average|mean/i, null, "Total = average x count. If the numbers have equal gaps, the average is the middle one. If one number changes, find the change in the total, then divide again."],
    ["Ratio", /ratio|proportion|:\s*\d+\s*::/i, null, "Add the parts, divide the total by that sum, then multiply by the part you need. For proportion, cross-multiply (a:b = c:d means a x d = b x c)."],
    ["Profit/Loss", /profit|loss|cost price|selling price|discount|marked/i, null, "Profit or loss % = (profit or loss / COST price) x 100. Always divide by the cost price. Discount % is taken on the marked price."],
    ["Speed", /km\/h|speed|train|distance/i, null, "Distance = speed x time. To change km/h to m/s, multiply by 5/18. Moving in opposite directions: add the speeds. Same direction: subtract them."],
    ["Work", /workers|days to|complete a job|can finish|can do a/i, null, "Total work = workers x days. For a new number of workers, divide the total work by it. For different workers, take the LCM of the days as the total work, add what each does in one day, then divide."],
    ["Interest", /simple interest|interest/i, null, "Find 1% first, then multiply by the rate and the years. Simple interest = P x R x T / 100."],
    ["Age", /years old|\bage\b|ages/i, null, "Call one age x, write the other age using x, then solve the equation. You can also test the options."],
    ["Coding", /code|coded|written as/i, null, "Compare each letter of the word with its code (how many steps forward or back). Use the same rule on the new word. Write A=1, B=2 ... Z=26 to help."],
    ["Relations", /brother|sister|mother|father|uncle|aunt|nephew|niece|cousin|\bson\b|daughter|grand/i, null, "Make the sentence short ('my mother = your sister'). Then ask: who is my parent's brother or sister? Mother's brother = maternal uncle, mother's sister = maternal aunt, father's brother = paternal uncle, father's sister = paternal aunt."],
    ["Direction", /north|south|east|west|turns|walks|direction/i, null, "Draw a plus (+): North up, South down, East right, West left. Draw each move as an arrow. A left turn is 90 degrees anticlockwise."],
    ["Syllogism", /all .* are|some .* are|no .* is|no .* are|conclusion|statements?:/i, null, "Draw circles. 'All A are B' = circle A inside circle B. 'Some' = circles that partly overlap. Never reverse 'All'. Pick only the conclusion that is SURE."],
    ["Position", /from the (top|bottom|left|right)|rank|position|row of|stand in a line/i, null, "Position from the other side = total + 1 - position. If both positions are given, total = top position + bottom position - 1."],
    ["Days/Calendar", /what day|day of the week|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i, null, "Remove multiples of 7 (7 days = one week). Move ahead by the days that are left."],
    ["Clock", /clock|hands of|o'clock/i, null, "Difference in hours x 30 degrees. 3:00 = 90, 6:00 = 180. With minutes, each minute is 6 degrees and the hour hand moves 0.5 degree a minute."],
    ["Odd one out", /odd one|different from|does not belong|odd man/i, null, "For numbers, check even/odd, prime, square, cube and multiples. For words, find the group (fruit, bird, device). The rule that fits 3 items but not 1 gives the answer."],
    ["Analogy", /analogy|::/i, null, "Write the first pair's relationship in one sentence ('X is used to do Y'). Then try the same sentence on every option."],
    ["Vocabulary", /synonym|closest in meaning|antonym|opposite in meaning|opposite/i, null, "Put each option in the sentence in place of the word. Match the feeling (good, bad, strong). Do not be fooled by words that only look alike."],
    ["Excel", /excel|formula|worksheet|vlookup|pivot|sum\(|=\s*[a-z]+\(/i, null, "A formula starts with =. A1:A5 means A1 to A5. SUM adds, AVERAGE averages, MAX/MIN give the biggest/smallest, COUNT counts numbers only, COUNTA counts all non-empty cells, IF(test, yes, no). A $ sign locks a cell (absolute)."],
    ["Grammar", /since|preposition|_{2,}|blank/i, null, "Look at the words around the blank. since = a point in time, for = a period. After Neither/Each/Every use a singular verb. After 'did not' use the first form. Read the sentence with each option."],
    ["Passage", /passage|according to|author|writer/i, null, "Read the question first. Then find the keyword in the passage and re-read that sentence. For 'NOT' questions, check each option against the passage."]
  ];
  const DEFAULT_TIP = "For maths, write small numbers on paper, or test the middle options. If you are not sure, first remove the options that are clearly wrong.";
  function tipIdx(q) {
    if (q._ti !== undefined) return q._ti;
    const txt = q.q + " " + q.o.join(" ");
    q._ti = -1;
    for (let i = 0; i < TIPS.length; i++) { const t = TIPS[i]; if (t[1].test(txt) && (!t[2] || t[2].test(txt))) { q._ti = i; break; } }
    return q._ti;
  }
  const tipFor = (q) => { const i = tipIdx(q); return i >= 0 ? TIPS[i][3] : DEFAULT_TIP; };
  const noteLabel = (q) => (q.s && /^AI/.test(q.s) ? "AI solution" : q.s && /^Model Paper/.test(q.s) ? "Working" : "Website note");

  /* ---------- data and state ---------- */
  function indexAll() {
    BYID = {};
    Object.keys(D.bank).forEach((sec) => D.bank[sec].forEach((q) => { q.sec = sec; q.id = h(sec + "|" + q.q + "|" + q.o.join("/")); BYID[q.id] = q; }));
    D.passages.forEach((p) => p.qs.forEach((q) => { q.sec = "passage"; q.pid = p.id; q.id = h(p.id + "|" + q.q + "|" + q.o.join("/")); q.p = p; BYID[q.id] = q; }));
    Object.keys(ST.custom).forEach((sec) => ST.custom[sec].forEach((q) => { q.sec = sec; q.id = h("ai|" + sec + "|" + q.q + "|" + q.o.join("/")); BYID[q.id] = q; }));
    ST.rounds.forEach(adoptSnaps);
  }
  function adoptSnaps(r) {
    if (!r || !r.snap) return;
    Object.keys(r.snap).forEach((id) => {
      if (BYID[id]) return;
      const s = r.snap[id]; s.id = id;
      if (s.pid) { const p = D.passages.filter((x) => x.id === s.pid)[0]; if (p) s.p = p; }
      BYID[id] = s;
    });
  }
  function initState() {
    ST = lsGet("mis.state", null) || {};
    ST.rounds = ST.rounds || []; ST.doubt = ST.doubt || []; ST.log = ST.log || {}; ST.settings = ST.settings || {};
    ST.srs = ST.srs || {}; ST.custom = ST.custom || {}; ST.time = ST.time || {}; ST.saved = ST.saved || [];
    AI = lsGet("mis.ai", null) || { provider: "gemini", key: "", model: "" };
    indexAll();
    if (!ST.srsSeeded) { wrongIds().forEach((id) => { ST.srs[id] = { box: 0, due: today() }; }); ST.srsSeeded = 1; save(); }
    if (!ST.chatImported && !ST.rounds.length && window.MIS_CHAT_PROGRESS) { importChat(true); }
    applySettings();
  }
  function applySettings() {
    const r = document.documentElement, s = ST.settings;
    if (s.theme === "light" || s.theme === "dark") r.setAttribute("data-theme", s.theme); else r.removeAttribute("data-theme");
    if (s.fs) r.setAttribute("data-fs", s.fs); else r.removeAttribute("data-fs");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (s.theme === "dark" || (s.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) ? "#0b1318" : "#0a7a73");
  }
  const goal = () => +ST.settings.goal || 25;
  const usedIds = () => { const u = {}; ST.rounds.forEach((r) => r.items.forEach((id) => { u[id] = 1; })); return u; };
  const unfinished = (r) => r && r.idx < r.items.length;

  function newRound(kind) {
    const plan = kind === "quick" ? QUICK : FULL, used = usedIds(), items = [];
    plan.forEach(([sec, n]) => {
      if (sec === "passage") {
        const tens = D.passages.filter((p) => p.qs.length === 10);
        let ps = shuffle(tens.filter((p) => p.qs.some((q) => !used[q.id])));
        if (ps.length < n / 10) ps = shuffle(tens);
        ps.slice(0, n / 10).forEach((p) => p.qs.forEach((q) => items.push(q.id)));
      } else {
        let pool = D.bank[sec].filter((q) => !used[q.id]);
        if (pool.length < n) pool = pool.concat(shuffle(D.bank[sec].filter((q) => used[q.id])));
        shuffle(pool).slice(0, n).forEach((q) => items.push(q.id));
      }
    });
    const r = { n: ST.rounds.length + 1, kind: kind || "full", created: new Date().toLocaleString(), items, ans: items.map(() => null), idx: 0 };
    ST.rounds.push(r); save();
    return r;
  }
  const currentRound = () => { const r = ST.rounds[ST.rounds.length - 1]; return unfinished(r) ? r : null; };

  function tally(rounds) {
    const t = { c: 0, w: 0, s: 0, per: {} };
    rounds.forEach((r) => {
      if (r.mock && unfinished(r)) return;
      r.items.forEach((id, i) => {
        const a = r.ans[i]; if (a === null || a === undefined) return;
        const q = BYID[id]; if (!q) return;
        const p = t.per[q.sec] || (t.per[q.sec] = { c: 0, w: 0, s: 0 });
        if (a === -1) { t.s++; p.s++; } else if (a === q.a) { t.c++; p.c++; } else { t.w++; p.w++; }
      });
    });
    t.n = t.c + t.w + t.s;
    return t;
  }
  function wrongIds() {
    const w = {};
    ST.rounds.forEach((r) => { if (r.mock && unfinished(r)) return; r.items.forEach((id, i) => { const a = r.ans[i], q = BYID[id]; if (q && a !== null && a !== undefined) { if (a !== q.a) w[id] = 1; else delete w[id]; } }); });
    return Object.keys(w).filter((id) => BYID[id]);
  }
  function topicStats() {
    const m = {};
    ST.rounds.forEach((r) => { if (r.mock && unfinished(r)) return; r.items.forEach((id, i) => { const a = r.ans[i], q = BYID[id]; if (!q || a === null || a === undefined) return; const k = tipIdx(q); if (k < 0) return; const o = m[k] || (m[k] = { k, n: 0, c: 0 }); o.n++; if (a === q.a) o.c++; }); });
    return Object.keys(m).map((k) => m[k]).filter((o) => o.n >= 3).map((o) => ({ k: o.k, name: TIPS[o.k][0], n: o.n, pct: Math.round(o.c / o.n * 100) })).sort((a, b) => a.pct - b.pct);
  }
  function mastery() { const t = tally(ST.rounds); return FULL.map(([k]) => { const p = t.per[k] || { c: 0, w: 0, s: 0 }, n = p.c + p.w + p.s; return { k, n, p, pct: n ? Math.round(p.c / n * 100) : null }; }); }
  function streak() { let n = 0; const d = new Date(); if (!ST.log[dkey(d)]) d.setDate(d.getDate() - 1); while (ST.log[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  const daysLeft = () => { const n = new Date(); n.setHours(0, 0, 0, 0); return Math.max(0, Math.round((TEST_DATE - n) / 86400000)); };
  const dueIds = () => Object.keys(ST.srs).filter((id) => BYID[id] && ST.srs[id].due <= today());
  function srsUpdate(q, ok) {
    const k = q.id;
    if (!ok) ST.srs[k] = { box: 0, due: addDays(1) };
    else if (ST.srs[k]) { const b = ST.srs[k].box + 1; if (b >= 4) delete ST.srs[k]; else ST.srs[k] = { box: b, due: addDays([1, 3, 7, 14][b]) }; }
  }
  function recordTime(q, ms) { const o = ST.time[q.sec] || (ST.time[q.sec] = { n: 0, ms: 0 }); o.n++; o.ms += Math.min(ms, 300000); }
  const allQs = () => { let a = []; Object.keys(D.bank).forEach((k) => { a = a.concat(D.bank[k]); }); D.passages.forEach((p) => { a = a.concat(p.qs); }); Object.keys(ST.custom).forEach((k) => { a = a.concat(ST.custom[k]); }); return a; };

  /* ---------- view parts ---------- */
  function ring(pct, label) {
    const C = 2 * Math.PI * 60, off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<div class="ring" role="img" aria-label="' + pct + ' percent"><svg viewBox="0 0 150 150"><circle class="bg" cx="75" cy="75" r="60"/><circle class="fg" cx="75" cy="75" r="60" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><div class="c"><div><b>' + pct + "%</b><span>" + esc(label) + "</span></div></div></div>";
  }
  function barOf(p) { const n = p.c + p.w + p.s || 1; return '<div class="bar"><i class="g" style="width:' + p.c / n * 100 + '%"></i><i class="b" style="width:' + p.w / n * 100 + '%"></i><i class="s" style="width:' + p.s / n * 100 + '%"></i></div>'; }
  function secRows(t) {
    return FULL.map(([k]) => {
      const p = t.per[k]; if (!p) return "";
      const n = p.c + p.w + p.s, pct = Math.round(p.c / n * 100), tm = ST.time[k] && ST.time[k].n ? Math.round(ST.time[k].ms / ST.time[k].n / 1000) + "s" : "";
      return '<button class="mrow" data-a="prac" data-sec="' + k + '"><b>' + SEC[k] + '</b><span class="pct">' + pct + '% <span class="muted small">(' + p.c + "/" + n + (tm ? ", avg " + tm : "") + ")</span></span>" + barOf(p) + "</button>";
    }).join("");
  }
  function weakText(t) {
    const rows = FULL.map(([k]) => { const p = t.per[k]; return p ? { k, n: p.c + p.w + p.s, pct: p.c / (p.c + p.w + p.s) } : null; }).filter((r) => r && r.n >= 5).sort((a, b) => a.pct - b.pct);
    if (!rows.length) return "";
    const w = rows[0], b = rows[rows.length - 1];
    return w.pct < 0.7 ? "Weakest: <b>" + SEC[w.k] + "</b> (" + Math.round(w.pct * 100) + "%). Practise it more." + (b.k !== w.k ? " Strongest: " + SEC_SHORT[b.k] + " (" + Math.round(b.pct * 100) + "%)." : "") : "All sections look good. Strongest: <b>" + SEC[b.k] + "</b>.";
  }
  const tabs = [["home", "Home", ICON.home], ["practice", "Practice", ICON.practice], ["stats", "Result", ICON.stats], ["more", "More", ICON.more]];
  const renderTabs = (active) => { tabbar.innerHTML = tabs.map((t) => '<button class="tab" data-go="' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : "") + ">" + t[2] + "<span>" + t[1] + "</span></button>").join(""); };
  const appbar = (title, sub) => '<div class="appbar"><button class="logo" data-go="home" aria-label="Go to Home"><i>MIS</i><span class="lt">' + esc(title) + (sub ? "<small>" + esc(sub) + "</small>" : "") + '</span></button><button class="iconbtn" data-a="theme" aria-label="Change theme"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button></div>';
  const aiReady = () => !!(AI && AI.key);
  const noKey = () => '<div class="tip"><h4>AI is off</h4><p>To use AI, first add your free key. <button class="linkbtn" data-go="more" style="display:inline">Go to the More tab</button></p></div>';
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*] /gm, "• ").replace(/\n/g, "<br>");
  const FOOT = '<p class="foot">This is not an official NTS paper. Questions come from free websites and Model Paper 2. Answers can be wrong, so double-check.</p>';
  const sparkIc = ICON.spark.replace("<svg", '<svg class="ic"');

  /* ---------- AI ---------- */
  const AI_DEFAULT = { gemini: "gemini-2.5-flash", groq: "llama-3.3-70b-versatile", openrouter: "meta-llama/llama-3.3-70b-instruct:free" };
  const SYS_TUTOR = "You are a kind teacher for the NTS MIS Officer test in Pakistan. The student is a beginner. Reply in very simple English: short sentences and easy words. There is no calculator in the test, so give the easiest pen-and-paper method in short numbered steps: first why the correct answer is right, then a shortcut trick, then one short thing to remember. Use fewer than 120 words. If the given correct answer looks wrong to you, say so clearly and show your working.";
  async function getJSON(url, headers) {
    let res; try { res = await fetch(url, { headers: headers || {} }); } catch (e) { throw new Error("net"); }
    if (!res.ok) { const e = new Error("http"); e.status = res.status; throw e; }
    return res.json();
  }
  /* Ask the service which models this key can use, then pick a good one. Used when a model name gives error 404. */
  async function detectModel() {
    try {
      if (AI.provider === "gemini") {
        const j = await getJSON("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=" + encodeURIComponent(AI.key));
        const names = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0).map((m) => m.name.replace(/^models\//, ""));
        const ok = names.filter((n) => /^gemini-/.test(n) && !/(image|tts|live|embedding|audio|robotics|computer|vision|learnlm|thinking-exp)/i.test(n));
        const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
        ok.sort((x, y) => (ver(y) - ver(x)) || ((/flash/.test(y) && !/lite/.test(y)) - (/flash/.test(x) && !/lite/.test(x))) || ((/lite/.test(x)) - (/lite/.test(y))) || ((/preview|exp/.test(x)) - (/preview|exp/.test(y))));
        const flash = ok.filter((n) => /flash/.test(n) && !/lite/.test(n) && !/preview|exp/.test(n));
        return flash.concat(ok.filter((n) => flash.indexOf(n) < 0), names.filter((n) => ok.indexOf(n) < 0));
      }
      if (AI.provider === "groq") {
        const j = await getJSON("https://api.groq.com/openai/v1/models", { Authorization: "Bearer " + AI.key });
        const ids = (j.data || []).map((m) => m.id).filter((n) => !/whisper|tts|guard|prompt|embed/i.test(n));
        const good = ids.filter((n) => /llama.*70b.*versatile/i.test(n)).concat(ids.filter((n) => /llama|gpt-oss|qwen/i.test(n)));
        return good.concat(ids).filter((n, i, a) => a.indexOf(n) === i);
      }
      const j = await getJSON("https://openrouter.ai/api/v1/models");
      const free = (j.data || []).map((m) => m.id).filter((n) => /:free$/.test(n));
      const best = free.filter((n) => /llama.*70b|gemma.*27b|qwen.*(72b|32b)/i.test(n)).concat(free.filter((n) => /llama|gemma|qwen|mistral/i.test(n)));
      return best.concat(free).filter((n, i, a) => a.indexOf(n) === i);
    } catch (e) { return []; }
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function callAI(system, messages, maxTokens, o) {
    o = o || {};
    if (!AI || !AI.key) throw new Error("nokey");
    const model = o.model || AI.model || AI_DEFAULT[AI.provider], mt = maxTokens || 1100;
    let url, opt, pick;
    if (AI.provider === "gemini") {
      url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(AI.key);
      opt = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })), generationConfig: { temperature: 0.4, maxOutputTokens: mt } }) };
      pick = (j) => ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => p.text || "").join("");
    } else {
      url = AI.provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
      opt = { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + AI.key }, body: JSON.stringify({ model, messages: [{ role: "system", content: system }].concat(messages), temperature: 0.4, max_tokens: mt }) };
      pick = (j) => (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
    }
    let res;
    try { res = await fetch(url, opt); } catch (e) { throw new Error("net"); }
    if (res.status === 404 && !o.retried) {
      const m = (await detectModel())[0];
      if (m && m !== model) { AI.model = m; saveAI(); return callAI(system, messages, maxTokens, { retried: true }); }
    }
    if ([429, 500, 502, 503, 504].indexOf(res.status) >= 0) {
      const at = o.attempt || 0;
      if (at < 2) { await sleep(1500 * (at + 1)); return callAI(system, messages, maxTokens, { attempt: at + 1, retried: o.retried, model: o.model, fallback: o.fallback }); }
      if (!o.fallback) {
        const alt = (await detectModel()).filter((n) => n !== model && n !== AI.model)[0] || (AI.provider === "gemini" ? ["gemini-2.5-flash-lite", "gemini-2.0-flash"].filter((n) => n !== model)[0] : "");
        if (alt) { try { return await callAI(system, messages, maxTokens, { model: alt, fallback: true, retried: true, attempt: 1 }); } catch (e2) { /* report the first error below */ } }
      }
    }
    if (!res.ok) { const e = new Error("http"); e.status = res.status; throw e; }
    const out = pick(await res.json());
    if (!out.trim()) throw new Error("empty");
    return out.trim();
  }
  function aiError(e) {
    if (e.message === "nokey") return "First add your AI key in the More tab.";
    if (e.message === "net") return "Could not reach the AI service. Check your internet and try again.";
    if (e.message === "empty") return "The AI sent an empty answer. Please try again.";
    if (e.status === 401 || e.status === 403 || e.status === 400) return "The key or model does not look right (code " + e.status + "). Check the More tab.";
    if (e.status === 404) return "The AI model was not found (code 404). In the More tab, clear the Model box and tap Test. If it still fails, try another service.";
    if (e.status === 429) return "The free AI limit is used up for now. Try again later.";
    if (e.status === 500 || e.status === 502 || e.status === 503 || e.status === 504) return "The AI service is busy right now (code " + e.status + "). The app already tried again and tried another model. Wait a minute and tap again, or change the Service in the More tab.";
    return "The AI did not answer (code " + (e.status || "?") + ").";
  }
  function qText(q, a) {
    return "Question: " + q.q + "\n" + q.o.map((o, i) => L[i] + ") " + o).join("\n") + "\nCorrect answer (from the website): " + L[q.a] + ") " + q.o[q.a] + (a === undefined || a === null ? "" : a === -1 ? "\nI skipped this question." : a === q.a ? "\nMy answer was correct." : "\nMy answer: " + L[a] + ") " + q.o[a] + " (wrong).") + (q.p ? "\nPassage: " + q.p.text : "");
  }
  function aiBoxHtml(id) {
    const hist = (CUR.aiHist && CUR.aiHist[id]) || [];
    let x = hist.map((m, i) => (i === 0 ? "" : '<div class="bubble ' + (m.role === "user" ? "me" : "ai") + '">' + md(m.content) + "</div>")).join("");
    if (CUR.aiBusy === id) x += '<div class="bubble ai">AI is thinking...</div>';
    if (CUR.aiErr && CUR.aiErr.id === id) x += '<div class="bubble err">' + esc(CUR.aiErr.msg) + "</div>";
    if (hist.length && CUR.aiBusy !== id) x += '<div class="askrow"><input id="aiq" type="text" placeholder="Ask more (for example: make it easier)" aria-label="Ask the AI"><button class="btn" data-a="aiask">Ask</button></div>';
    return x;
  }
  function paintAI() { const id = CUR && CUR.items[CUR.i], b = document.getElementById("aibox"); if (b && id) b.innerHTML = aiBoxHtml(id); }
  async function aiTurn(userMsg) {
    const id = CUR.items[CUR.i];
    CUR.aiHist = CUR.aiHist || {}; const hist = CUR.aiHist[id] = CUR.aiHist[id] || [];
    hist.push({ role: "user", content: userMsg }); CUR.aiBusy = id; CUR.aiErr = null; paintAI();
    try { hist.push({ role: "assistant", content: await callAI(SYS_TUTOR, hist.map((m) => ({ role: m.role, content: m.content }))) }); }
    catch (e) { CUR.aiErr = { id, msg: aiError(e) }; if (hist.length === 1) hist.pop(); }
    CUR.aiBusy = null; paintAI();
  }
  const aiExplain = () => { const id = CUR.items[CUR.i], q = BYID[id]; if (!aiReady()) { document.getElementById("aibox").innerHTML = noKey(); return; } aiTurn(qText(q, ansOf(CUR.i)) + "\nPlease explain this question in the easiest way."); };
  function aiAsk() { const el = document.getElementById("aiq"); const v = el && el.value.trim(); if (v) aiTurn(v); }

  async function aiGenerate(sec, n, topic) {
    if (busy) return; if (!aiReady()) { toast("First add your AI key in the More tab."); return; }
    busy = true; draw();
    const sys = "You write practice questions for the NTS MIS Officer test in Pakistan. Reply with a valid JSON array only, with no other words.";
    const msg = "Write " + n + " new multiple-choice questions. Section: " + SEC[sec] + (topic ? ", topic: " + topic : "") + ". Use simple English, easy to medium level. Each question has 4 options and only one correct option. It must be solvable with pen and paper, no calculator. Solve each question yourself first to confirm the answer. Format: [{\"q\":\"...\",\"o\":[\"..\",\"..\",\"..\",\"..\"],\"a\":0,\"x\":\"short solution in simple English\"}]. 'a' is the index (0 to 3) of the correct option.";
    try {
      const txt = await callAI(sys, [{ role: "user", content: msg }], 2500);
      const m = txt.match(/\[[\s\S]*\]/); if (!m) throw new Error("empty");
      const arr = JSON.parse(m[0]).filter((q) => q && typeof q.q === "string" && Array.isArray(q.o) && q.o.length >= 3 && Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length && new Set(q.o).size === q.o.length);
      if (!arr.length) throw new Error("empty");
      ST.custom[sec] = ST.custom[sec] || [];
      const ids = [];
      arr.forEach((q) => { const o = { q: q.q.trim(), o: q.o.map(String), a: q.a, x: String(q.x || ""), s: "AI made this (please check the answer)" }; ST.custom[sec].push(o); o.sec = sec; o.id = h("ai|" + sec + "|" + o.q + "|" + o.o.join("/")); BYID[o.id] = o; ids.push(o.id); });
      save(); busy = false; startQuiz(ids, { title: "AI questions: " + SEC_SHORT[sec] });
    } catch (e) { busy = false; draw(); toast(e instanceof SyntaxError ? "Could not read the AI answer. Please try again." : aiError(e)); }
  }
  async function aiCoach() {
    if (busy) return; if (!aiReady()) { toast("First add your AI key in the More tab."); return; }
    busy = true; draw();
    const t = tally(ST.rounds), ts = topicStats().slice(0, 5);
    const stat = { daysLeft: daysLeft(), dailyGoal: goal(), totalQuestions: t.n, correctPercent: t.n ? Math.round(t.c / t.n * 100) : 0, sections: mastery().filter((m) => m.n).map((m) => SEC_SHORT[m.k] + " " + m.pct + "% (" + m.n + " questions)"), weakTopics: ts.map((o) => o.name + " " + o.pct + "%"), revisionDue: dueIds().length, avgSeconds: Object.keys(ST.time).map((k) => SEC_SHORT[k] + " " + Math.round(ST.time[k].ms / ST.time[k].n / 1000) + "s") };
    const sys = "You are a kind coach for the NTS MIS Officer test. Use very simple English and short bullet points. The test is on 5 December 2026 (pen and paper, no calculator). Trust only the numbers given.";
    try { ST.coach = { date: today(), text: await callAI(sys, [{ role: "user", content: "My numbers: " + JSON.stringify(stat) + "\nGive a 5-step plan for today, then a short plan for the remaining days, and one encouraging line. Use fewer than 200 words." }], 900) }; save(); }
    catch (e) { toast(aiError(e)); }
    busy = false; draw();
  }

  /* ---------- views ---------- */
  function viewHome() {
    const cr = currentRound(), t = tally(ST.rounds), dl = daysLeft(), due = dueIds().length, todayN = ST.log[today()] || 0, g = goal();
    const pct = cr ? Math.round((cr.mock ? cr.ans.filter((a) => a !== null).length : cr.idx) / cr.items.length * 100) : 0;
    let x = appbar("MIS Officer Test", "NTS practice, test on 5 December 2026") + '<div class="stack">';
    x += '<section class="hero"><div class="days"><b>' + dl + "</b><span>" + (dl === 1 ? "day left" : "days left") + "</span></div>";
    x += cr ? "<p>" + (cr.mock ? "Mock test in progress: " + cr.ans.filter((a) => a !== null).length + " / " + cr.items.length + " answered" : "Round " + cr.n + (cr.kind === "quick" ? " (quick)" : "") + ": " + cr.idx + " / " + cr.items.length + " questions done") + "</p>" : "<p>Start today's round. After each question you see the answer and an easy way to solve it.</p>";
    x += '<div class="meter"><span style="width:' + pct + '%"></span></div><div class="row">';
    if (cr) x += '<button class="btn" data-a="resume">' + ICON.play + (cr.mock ? "Continue mock test" : "Continue (Q" + (cr.idx + 1) + ")") + "</button>";
    else x += '<button class="btn" data-a="newround" data-kind="full">' + ICON.play + 'New round (100)</button><button class="btn alt" data-a="newround" data-kind="quick">Quick (30)</button>';
    x += "</div></section>";
    if (!ST.rounds.length) x += '<section class="card welcome"><h3>First time here? 3 steps</h3><ol class="steps" style="margin-top:8px"><li>Tap <b>New round</b> above.</li><li>Tap <b>A, B, C or D</b>. You see ✅ or ❌ at once.</li><li>Tap <b>Next question</b>. You get your result when the round ends.</li></ol></section>';
    x += '<section class="card"><div class="row" style="justify-content:space-between"><b>Today\'s goal</b><span class="muted small">' + Math.min(todayN, 999) + " / " + g + " questions</span></div><div class=\"goalbar\"><i style=\"width:" + Math.min(100, todayN / g * 100) + '%"></i></div><p class="small muted" style="margin-top:6px">' + (todayN >= g ? "Goal done! Well done." : "Do " + plural(g - todayN, "more question") + " to reach your goal.") + "</p></section>";
    x += '<div class="stats3"><div class="card stat"><b>' + (t.n ? Math.round(t.c / t.n * 100) : 0) + '%</b><span>correct</span></div><div class="card stat"><b>' + t.n + '</b><span>questions done</span></div><div class="card stat"><b>' + streak() + '</b><span>day streak</span></div></div>';
    x += '<div class="grid2"><section class="card"><h3 style="font-size:1.02rem">Mock test (90 minutes)</h3><p class="small muted" style="margin:4px 0 12px">Like the real test: 100 questions, a timer, and answers at the end.</p><button class="btn soft block" data-a="mock"' + (cr ? " disabled" : "") + ">Start mock test</button></section>";
    x += '<section class="card"><h3 style="font-size:1.02rem">Today\'s revision</h3><p class="small muted" style="margin:4px 0 12px">Wrong questions come back at the right time (after 1, 3, 7 and 14 days).</p><button class="btn soft block" data-a="revise"' + (due ? "" : " disabled") + ">" + (due ? "Revise " + plural(Math.min(due, 15), "question") : "Nothing due today") + "</button></section></div>";
    const m = mastery().slice().sort((a, b) => (a.pct === null) - (b.pct === null) || a.pct - b.pct);
    x += '<section class="card"><h3 style="font-size:1.05rem">Section scores</h3><p class="small muted" style="margin:2px 0 4px">Tap one to practise it.</p>';
    x += t.n ? m.map((r) => '<button class="mrow" data-a="prac" data-sec="' + r.k + '"><b>' + SEC[r.k] + (r.pct !== null && r.pct < 60 && r.n >= 5 ? ' <span class="pill bad">Weak</span>' : "") + '</b><span class="pct">' + (r.pct === null ? "-" : r.pct + "%") + "</span>" + (r.n ? barOf(r.p) : '<div class="bar"></div>') + "</button>").join("") : '<div class="empty"><b>No scores yet</b>Do your first round and each section score will show here.</div>';
    x += "</section>";
    const ts = topicStats().filter((o) => o.pct < 65).slice(0, 4);
    if (ts.length) x += '<section class="card"><h3 style="font-size:1.05rem">Weak topics</h3><p class="small muted" style="margin:2px 0 10px">Tap one to get only questions on that topic.</p><div class="row">' + ts.map((o) => '<button class="chip" data-a="topic" data-t="' + o.k + '">' + esc(o.name) + ' <span class="pill bad">' + o.pct + "%</span></button>").join("") + "</div></section>";
    x += '<section class="card aicard"><div class="row" style="justify-content:space-between"><h3 style="font-size:1.05rem">' + sparkIc + " AI Coach</h3>" + (ST.coach ? '<span class="small muted">' + esc(ST.coach.date) + "</span>" : "") + "</div>";
    x += ST.coach ? '<div class="coach">' + md(ST.coach.text) + "</div>" : '<p class="small muted" style="margin-top:6px">The AI reads your scores and makes a plan for today. Only numbers are sent, never your name or personal details.</p>';
    x += '<button class="btn soft block" style="margin-top:12px" data-a="coach"' + (busy ? " disabled" : "") + ">" + (busy ? "AI is thinking..." : ST.coach ? "Get a new plan" : "Get my AI plan") + "</button>" + (aiReady() ? "" : '<p class="small muted" style="margin-top:8px">First add a free key in the <button class="linkbtn" data-go="more" style="display:inline">More tab</button>.</p>') + "</section>";
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">Rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Answered</th><th>Correct</th></tr></thead><tbody>';
      ST.rounds.slice().reverse().slice(0, 6).forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.mock ? " (mock)" : r.kind === "quick" ? " (quick)" : "") + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    return x + FOOT + "</div>";
  }

  function viewPractice() {
    const s = ST.settings.psec || "ana", wn = wrongIds().length, dn = ST.doubt.filter((id) => BYID[id]).length, cn = (ST.custom[s] || []).length, ai = aiReady();
    let x = appbar("Practice", "Not counted in rounds, just for learning") + '<div class="stack">';
    x += '<section class="card"><h3 style="font-size:1.05rem">Choose a section</h3><div class="row" style="margin-top:12px">' + FULL.map(([k]) => '<button class="chip' + (k === s ? " on" : "") + '" data-a="psec" data-sec="' + k + '">' + SEC[k] + "</button>").join("") + '</div><p class="small muted" style="margin:12px 0">' + (s === "passage" ? "You get one full passage (9 or 10 questions)." : "This section has " + (D.bank[s].length + cn) + " questions. You get 20 at a time.") + '</p><button class="btn block" data-a="prac" data-sec="' + s + '">' + ICON.play + "Start " + SEC[s] + " practice</button></section>";
    x += '<div class="grid2"><section class="card"><h3 style="font-size:1.02rem">Wrong questions</h3><p class="small muted" style="margin:4px 0 12px">Questions you got wrong before.</p><button class="btn soft block" data-a="mist"' + (wn ? "" : " disabled") + ">Practise " + wn + "</button></section>";
    x += '<section class="card"><h3 style="font-size:1.02rem">Doubt questions</h3><p class="small muted" style="margin:4px 0 12px">Questions you marked as having a wrong answer.</p><button class="btn soft block" data-a="doubts"' + (dn ? "" : " disabled") + ">View " + dn + "</button></section></div>";
    const sv = ST.saved.filter((id) => BYID[id]).length;
    x += '<section class="card"><div class="row" style="justify-content:space-between"><div><h3 style="font-size:1.02rem">★ Saved questions</h3><p class="small muted">Questions you starred to look at again.</p></div><button class="btn soft" data-a="saved"' + (sv ? "" : " disabled") + ">View " + sv + "</button></div></section>";
    x += '<section class="card aicard"><h3 style="font-size:1.05rem">' + sparkIc + ' AI: new questions</h3><p class="small muted" style="margin:4px 0 12px">The AI makes new questions for the section chosen above. AI questions and answers can be wrong. If you doubt one, tap "I think the answer is wrong".</p>';
    x += s === "passage" ? '<p class="small muted">AI questions are not available for passages. Choose another section.</p>' : '<div class="row"><input id="aitopic" type="text" placeholder="Topic (optional), for example percentage" aria-label="Topic" style="flex:1;min-width:160px"><div class="seg" role="group"><button data-a="aicount" data-n="5" aria-pressed="' + ((ST.settings.aicount || 5) == 5) + '">5</button><button data-a="aicount" data-n="10" aria-pressed="' + ((ST.settings.aicount || 5) == 10) + '">10</button></div></div><button class="btn block" style="margin-top:12px" data-a="aigen"' + (busy ? " disabled" : "") + ">" + (busy ? "AI is making questions..." : "Make questions") + "</button>" + (ai ? "" : '<p class="small muted" style="margin-top:8px">First add a free key in the <button class="linkbtn" data-go="more" style="display:inline">More tab</button>.</p>');
    x += "</section>";
    x += '<section class="card"><div class="row" style="justify-content:space-between"><div><h3 style="font-size:1.02rem">Quick notes</h3><p class="small muted">Squares, cubes, formulas, Excel and grammar.</p></div><button class="btn soft" data-go="notes">Open</button></div></section></div>';
    return x;
  }

  function resultBlock(t) {
    const pct = t.n ? Math.round(t.c / t.n * 100) : 0;
    let x = '<section class="card"><div class="resulthead">' + ring(pct, t.c + " / " + t.n) + '<div class="counts"><div class="g"><span>✅ Correct</span><b>' + t.c + '</b></div><div class="b"><span>❌ Wrong</span><b>' + t.w + '</b></div><div class="s"><span>⏭️ Skipped</span><b>' + t.s + "</b></div></div></div>";
    const w = weakText(t); if (w) x += '<p style="margin-top:14px">' + w + "</p>";
    x += "</section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">By section</h3>' + (t.n ? secRows(t) : '<div class="empty"><b>No answers yet</b>Start a round.</div>') + "</section>";
    return x;
  }
  function viewStats() {
    const t = tally(ST.rounds), ts = topicStats();
    let x = appbar("Total result", "From the first question until now, all rounds") + '<div class="stack">' + resultBlock(t);
    if (ts.length) x += '<section class="card"><h3 style="font-size:1.05rem">By topic</h3><p class="small muted" style="margin:2px 0 4px">Weakest to strongest. Tap one to practise it.</p>' + ts.map((o) => '<button class="mrow" data-a="topic" data-t="' + o.k + '"><b>' + esc(o.name) + '</b><span class="pct">' + o.pct + '% <span class="muted small">(' + o.n + ' questions)</span></span><div class="bar"><i class="g" style="width:' + o.pct + '%"></i><i class="b" style="width:' + (100 - o.pct) + '%"></i></div></button>').join("") + "</section>";
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">All rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Started</th><th>Answered</th><th>Correct</th></tr></thead><tbody>';
      ST.rounds.forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.mock ? " (mock)" : r.kind === "quick" ? " (quick)" : "") + "</td><td>" + esc(r.created) + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    return x + "</div>";
  }

  const NOTES = [
    ["Squares, cubes and primes", "<p><b>Squares:</b> 11²=121, 12²=144, 13²=169, 14²=196, 15²=225, 16²=256, 17²=289, 18²=324, 19²=361, 20²=400. A square never ends in 2, 3, 7 or 8.</p><p><b>Cubes:</b> 1, 8, 27, 64, 125, 216, 343, 512, 729, 1000.</p><p><b>Primes:</b> 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47.</p>"],
    ["Percent and fractions", "<p>1/2 = 50%, 1/3 = 33.3%, 2/3 = 66.7%, 1/4 = 25%, 3/4 = 75%, 1/5 = 20%, 1/8 = 12.5%, 1/10 = 10%.</p><p>10% = remove one zero. 5% = half of 10%. Increase or decrease % = change / OLD number x 100.</p>"],
    ["Maths formulas", "<p><b>Speed</b> = distance / time. km/h to m/s: x 5/18. <b>Average</b> = total / count. <b>Simple interest</b> = P x R x T / 100. <b>Profit %</b> = profit / cost x 100. <b>Work:</b> workers x days = total work. <b>Rectangle:</b> area = l x w, perimeter = 2(l + w). <b>Circle:</b> area = (22/7) r², circumference = 2(22/7) r. <b>Triangle:</b> half x base x height.</p>"],
    ["Series and coding", "<p>Series: difference, difference of differences, x2, /2, squares, cubes, primes. Letters: A=1 ... Z=26. Coding: how many steps each letter moved.</p><p>Rank from the other side = total + 1 - position. Days: remove multiples of 7. Clock: difference in hours x 30.</p>"],
    ["Syllogism and relations", "<p>'All A are B' = circle A inside circle B. 'Some' = partly overlapping. Never reverse 'All'. Pick only the conclusion that is SURE.</p><p>Mother's brother = maternal uncle, mother's sister = maternal aunt, father's brother = paternal uncle, father's sister = paternal aunt. Brother's child = nephew or niece, sister's child = nephew or niece.</p>"],
    ["English grammar", "<p>since = a point in time (since Monday), for = a period (for 3 hours). After Neither / Each / Every / One of use a singular verb. After 'did not' use the first form (did not go). police, people and cattle are always plural.</p><p><b>Prepositions:</b> good at, weak in, interested in, afraid of, proud of, married to, relevant to, angry with (a person). <b>Plurals:</b> analysis > analyses, knife > knives, family > families. <b>Passive:</b> was/were + V3 + by.</p>"],
    ["Vocabulary tricks", "<p>Look at the feeling of the word (good, bad, strong). Put each option in the sentence in place of the word. Do not be fooled by words that look alike (delirious and delight are different). In an opposite-meaning question, if three options mean the same thing, the fourth is the opposite.</p>"],
    ["MS Excel formulas", "<p>A formula starts with =. <b>=SUM(A1:A5)</b> adds, <b>=AVERAGE()</b>, <b>=MAX()</b>, <b>=MIN()</b>, <b>=COUNT()</b> counts numbers only, <b>=COUNTA()</b> counts all non-empty cells, <b>=IF(A1>=50,\"Pass\",\"Fail\")</b>, <b>=SUMIF(range,\"&gt;50\")</b>, <b>=ROUND(x,2)</b>, <b>=UPPER()</b>, <b>=TODAY()</b>, <b>=VLOOKUP(value,table,col,FALSE)</b>. $A$1 is absolute (locked). Errors: ###### column too narrow, #DIV/0! divided by zero, #NAME? wrong name.</p>"],
    ["Excel, Word and PowerPoint shortcuts", "<p><b>All programs:</b> Ctrl+C copy, V paste, X cut, Z undo, Y redo, A select all, S save, P print, F find, H replace, B bold, I italic, U underline. <b>Excel:</b> F2 edit, Ctrl+; today's date, Ctrl+Shift+L filter, Ctrl+Home go to A1, Alt+Enter new line in a cell, Ctrl+Space select column, Shift+Space select row. <b>Word:</b> Ctrl+Enter page break, Ctrl+E center, Ctrl+J justify, F7 spelling. <b>PowerPoint:</b> F5 slide show, Shift+F5 from this slide, Ctrl+M new slide, Esc to stop.</p>"]
  ];
  function viewNotes() {
    return appbar("Quick notes", "A quick look before the test") + '<div class="stack"><button class="btn ghost" data-go="practice" style="justify-self:start">' + ICON.back + 'Back</button><section>' + NOTES.map((n, i) => '<details class="acc"' + (i === 0 ? " open" : "") + "><summary>" + n[0] + '</summary><div class="b">' + n[1] + "</div></details>").join("") + "</section></div>";
  }

  function viewMore() {
    const s = ST.settings, n = Object.keys(D.bank).reduce((a, k) => a + D.bank[k].length, 0) + D.passages.reduce((a, p) => a + p.qs.length, 0);
    const seg = (key, opts) => '<div class="seg" role="group">' + opts.map((o) => '<button data-a="set" data-key="' + key + '" data-val="' + o[0] + '" aria-pressed="' + (String(s[key] || "") === String(o[0])) + '">' + o[1] + "</button>").join("") + "</div>";
    let x = appbar("More", "AI, settings, backup and help") + '<div class="stack">';
    x += '<section class="card aicard"><h3 style="font-size:1.05rem">' + sparkIc + ' AI (your own free key)</h3><p class="small muted" style="margin:4px 0 12px">AI gives easy explanations, answers your follow-up questions, makes new questions and plans your study. Your key stays only in this browser and is not saved in backups. Only the question text is sent to the AI, never personal details. Do not enter your key on a public computer.</p>';
    x += '<div class="stack"><div><label class="small muted" for="aiprov">Service</label><select id="aiprov"><option value="gemini"' + (AI.provider === "gemini" ? " selected" : "") + '>Google Gemini (aistudio.google.com/apikey)</option><option value="groq"' + (AI.provider === "groq" ? " selected" : "") + '>Groq (console.groq.com/keys)</option><option value="openrouter"' + (AI.provider === "openrouter" ? " selected" : "") + '>OpenRouter (openrouter.ai/keys)</option></select></div>';
    x += '<div><label class="small muted" for="aikey">API key</label><input id="aikey" type="password" autocomplete="off" placeholder="' + (AI.key ? "Key is saved (type a new one to replace it)" : "Paste your key here") + '"></div><div><label class="small muted" for="aimodel">Model (leave empty for the default)</label><input id="aimodel" type="text" placeholder="' + esc(AI_DEFAULT[AI.provider]) + '" value="' + esc(AI.model || "") + '"></div></div>';
    x += '<div class="row" style="margin-top:12px"><button class="btn" data-a="aisave">Save</button><button class="btn alt" data-a="aitest">Test</button>' + (AI.key ? '<button class="btn ghost" data-a="aiclear">Remove key</button>' : "") + '</div><p class="small muted" id="aistatus" style="margin-top:8px">' + (AI.key ? "Key is saved. Service: " + esc(AI.provider) + "." : "No key yet.") + "</p></section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Look and goal</h3><div class="stack" style="margin-top:12px"><div><div class="small muted" style="margin-bottom:6px">Theme</div>' + seg("theme", [["", "Auto"], ["light", "Light"], ["dark", "Dark"]]) + '</div><div><div class="small muted" style="margin-bottom:6px">Text size</div>' + seg("fs", [["s", "Small"], ["", "Normal"], ["l", "Large"], ["xl", "Extra large"]]) + '</div><div><div class="small muted" style="margin-bottom:6px">Daily goal (questions)</div>' + seg("goal", [["15", "15"], ["", "25"], ["40", "40"], ["60", "60"]]) + "</div></div></section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Backup your progress</h3><p class="small muted" style="margin:4px 0 12px">Your progress is saved only in this phone or browser. Make a backup before you move to another device.</p><div class="row"><button class="btn alt" data-a="bkcopy">Copy text</button><button class="btn alt" data-a="bkfile">Download file</button><button class="btn alt" data-a="bkshow">Paste text</button><label class="btn alt" style="cursor:pointer">Open file<input type="file" accept="application/json,.json" id="bkfile" class="sr"></label></div><div id="bk" style="margin-top:12px"></div><hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><button class="btn soft" data-a="chat">Load my earlier chat progress (81 questions)</button></section>';
    x += '<section class="card"><h3 style="font-size:1.05rem">Use it like an app on your phone</h3><p class="small muted" style="margin:4px 0 12px">Android Chrome: tap the button below, or use the menu and choose "Install app". iPhone Safari: tap Share, then "Add to Home Screen".</p><button class="btn soft" data-a="install"' + (installEvt ? "" : " disabled") + ">Install app</button></section>";
    x += '<section><details class="acc"><summary>How do I use this?</summary><div class="b"><ol class="steps"><li>On Home, tap <b>New round</b>.</li><li>Pick an answer. You see ✅ or ❌ and an easy way to solve it.</li><li>Tap <b>Explain with AI</b> for an even easier explanation (needs a key).</li><li>For real test practice, choose <b>Mock test</b>.</li></ol></div></details>';
    x += '<details class="acc"><summary>How do I get a free AI key?</summary><div class="b"><ol class="steps"><li>Open <b>aistudio.google.com/apikey</b> with your Google account and tap "Create API key" (it is free).</li><li>Copy the key, paste it above, keep the service on "Google Gemini", then tap Save and Test.</li><li>If Gemini does not work, you can also get a free key from <b>console.groq.com/keys</b> or <b>openrouter.ai/keys</b>.</li></ol></div></details>';
    x += '<details class="acc"><summary>How do I keep my progress safe?</summary><div class="b"><p>Your progress saves after every answer. Before you clear browser data or change phones, use <b>Copy text</b> or <b>Download file</b>. On the new device, use <b>Paste text</b> or <b>Open file</b>.</p></div></details>';
    x += '<details class="acc"><summary>Where do the questions come from?</summary><div class="b"><p>These are not official NTS papers. ' + n + ' questions come from free websites (TestPointPK, studyandexam.com) and the Model Paper 2 questions were written by me. AI questions are marked separately. Answers can be wrong, so tap "I think the answer is wrong" if you doubt one. New questions are added every 6 hours. Last update: ' + esc(D.updated || "-") + ".</p></div></details></section>" + FOOT + "</div>";
    return x;
  }

  /* ----- learn-mode quiz ----- */
  const ansOf = (i) => (CUR.round ? CUR.round.ans[i] : (CUR.answers[i] === undefined ? null : CUR.answers[i]));
  function viewQuiz() {
    const id = CUR.items[CUR.i], q = BYID[id];
    if (!q) { if (CUR.i < CUR.items.length - 1) { CUR.i++; return viewQuiz(); } return viewDone(); }
    const a = ansOf(CUR.i), n = CUR.items.length, locked = a !== null && a !== undefined;
    const answered = CUR.items.filter((z, i) => { const v = ansOf(i); return v !== null && v !== undefined; }).length;
    let x = '<div class="qbar"><div class="r"><button class="iconbtn" data-go="home" aria-label="Back to Home">' + ICON.x + '</button><div class="t"><b>Question ' + (CUR.i + 1) + " / " + n + '</b><span class="pill">' + SEC[q.sec] + '</span></div></div><div class="progress"><i style="width:' + answered / n * 100 + '%"></i></div></div>';
    x += qBody(q, a, locked);
    if (locked) {
      const right = a === q.a, skip = a === -1, dq = ST.doubt.indexOf(q.id) >= 0;
      x += '<div class="verdict ' + (skip ? "skip" : right ? "right" : "wrong") + '" id="verdict" role="status"><span class="em">' + (skip ? "⏭️" : right ? "✅" : "❌") + "</span><div>" + (skip ? "Skipped" : right ? "Correct!" : "Wrong") + "<small>" + (right ? "Answer" : "Correct answer") + ": (" + L[q.a] + ") " + esc(q.o[q.a]) + "</small></div></div>";
      x += '<div class="explain"><div class="tip"><h4>' + (right ? "Easy way" : "Easy way with pen and paper (no calculator)") + "</h4><p>" + esc(tipFor(q)) + "</p></div>";
      if (q.x) x += '<details class="note-d"><summary>' + noteLabel(q) + "</summary><div>" + esc(q.x) + "</div></details>";
      x += '<div class="row"><button class="btn soft" data-a="aiexplain">' + ICON.spark + "Explain with AI</button><button class=\"linkbtn\" data-a=\"doubt\">" + (dq ? "Remove doubt mark" : "I think the answer is wrong") + '</button></div><div id="aibox" class="stack">' + aiBoxHtml(id) + "</div></div>";
    }
    x += '</div></div><p class="kbd">Keyboard: press A, B, C or D to answer, then Enter for the next question.</p>';
    const front = CUR.items.findIndex((z, i) => { const v = ansOf(i); return v === null || v === undefined; }), fr = front < 0 ? n - 1 : front;
    x += '<details class="jump"><summary>Question list (' + answered + " / " + n + " answered)</summary><div class=\"cells\">" + CUR.items.map((z, i) => { const v = ansOf(i), qq = BYID[z], st = v === null || v === undefined ? "" : v === -1 ? " sk" : qq && v === qq.a ? " ok" : " no"; return '<button class="cell' + st + (i === CUR.i ? " cur" : "") + '" data-a="qgo" data-i="' + i + '"' + (i > fr ? " disabled" : "") + ' aria-label="Question ' + (i + 1) + '">' + (i + 1) + "</button>"; }).join("") + "</div></details>";
    x += '<div class="actionbar"><div class="in"><button class="btn alt" data-a="qprev"' + (CUR.i === 0 ? " disabled" : "") + ' aria-label="Previous question">' + ICON.back + "</button>";
    x += locked ? '<button class="btn" data-a="next" id="nextbtn">' + (CUR.i === n - 1 ? "See result" : "Next question") + " " + ICON.arrow + "</button>" : '<button class="btn alt" data-a="skip">Skip</button><button class="btn" disabled>Choose an answer</button>';
    return x + "</div></div>";
  }
  function qBody(q, a, locked, mock) {
    const prev = CUR.i > 0 && BYID[CUR.items[CUR.i - 1]], first = q.p && !(prev && prev.pid === q.pid);
    let x = '<div class="qlayout' + (q.p ? " has-passage" : "") + '">';
    if (q.p) x += '<details class="passage"' + (first || innerWidth >= 900 ? " open" : "") + "><summary>" + esc(q.p.label) + '</summary><div class="txt">' + q.p.text.split(/\n+/).map((t) => "<p>" + esc(t) + "</p>").join("") + "</div></details>";
    x += '<div class="qcard"><div class="qmeta">' + (q.s ? '<span class="src">' + esc(q.s) + "</span>" : "") + (mock ? "" : '<button class="star" data-a="save" aria-pressed="' + (ST.saved.indexOf(q.id) >= 0) + '" aria-label="Save this question">' + (ST.saved.indexOf(q.id) >= 0 ? "★ Saved" : "☆ Save") + "</button>") + "</div>";
    if (q.g && HINTG[q.g]) x += '<div class="qhint">' + HINTG[q.g] + "</div>";
    x += '<div class="qtext">' + esc(q.q) + '</div><div class="opts" role="group" aria-label="Options">';
    q.o.forEach((t, k) => {
      let c = "opt", m = "";
      if (mock) { if (a === k) c += " sel"; }
      else if (locked) { if (k === q.a) { c += " good"; m = ICON.check; } else if (k === a) { c += " bad"; m = ICON.cross; } else c += " dim"; }
      x += '<button class="' + c + '" data-opt="' + k + '"' + (locked && !mock ? " disabled" : "") + '><span class="l">' + L[k] + '</span><span class="t">' + esc(t) + '</span><span class="m">' + m + "</span></button>";
    });
    return x + "</div>";
  }
  function choose(k) {
    const q = BYID[CUR.items[CUR.i]]; if (!q) return;
    if (CUR.mode === "mock") return mockChoose(k);
    const cur = ansOf(CUR.i); if (cur !== null && cur !== undefined) return;
    if (k !== -1 && k >= q.o.length) return;
    if (CUR.round) { CUR.round.ans[CUR.i] = k; CUR.round.idx = Math.max(CUR.round.idx, CUR.i + 1); } else CUR.answers[CUR.i] = k;
    ST.log[today()] = (ST.log[today()] || 0) + 1;
    if (k !== -1) { srsUpdate(q, k === q.a); recordTime(q, Date.now() - (CUR.t0 || Date.now())); CUR.run = k === q.a ? (CUR.run || 0) + 1 : 0; }
    save();
    if (CUR.run === 5 || CUR.run === 10) toast(CUR.run + " correct in a row! 🔥");
    else if (ST.log[today()] === goal()) toast("Daily goal reached! 🎉");
    if (navigator.vibrate && k !== -1) try { navigator.vibrate(k === q.a ? 15 : [30, 40, 30]); } catch (e) {}
    draw();
    const v = document.getElementById("verdict"); if (v) v.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function next() { if (CUR.i >= CUR.items.length - 1) return finish(); CUR.i++; CUR.t0 = Date.now(); draw(); window.scrollTo(0, 0); }
  function finish() { if (CUR.round) { CUR.round.idx = CUR.items.length; save(); } CUR.done = true; location.hash = "#/done"; draw(); }

  /* ----- mock exam ----- */
  function startMock() { const r = newRound("full"); r.mock = { t0: Date.now(), limit: 90 * 60 }; r.cur = 0; r.flags = {}; save(); openMock(r); }
  function openMock(r) {
    CUR = { items: r.items, i: r.cur || 0, round: r, mode: "mock", done: false, title: "Mock test", confirm: false };
    if (location.hash !== "#/quiz") location.hash = "#/quiz"; else draw();
    startTimer();
  }
  const mockLeft = () => CUR.round.mock.limit - (Date.now() - CUR.round.mock.t0) / 1000;
  function startTimer() { clearInterval(timerId); timerId = setInterval(() => { if (!CUR || CUR.mode !== "mock" || CUR.done) return clearInterval(timerId); const l = mockLeft(), el = document.getElementById("mtimer"); if (el) { el.textContent = fmt(l); el.classList.toggle("low", l < 300); } if (l <= 0) mockSubmit(true); }, 1000); }
  function viewMock() {
    const r = CUR.round, id = CUR.items[CUR.i], q = BYID[id], n = CUR.items.length, a = r.ans[CUR.i], answered = r.ans.filter((v) => v !== null).length;
    if (!q) { if (CUR.i < n - 1) { CUR.i++; return viewMock(); } return '<p class="empty"><b>Question not found</b>Go Home and start again.</p>'; }
    let x = '<div class="qbar"><div class="r"><button class="iconbtn" data-go="home" aria-label="Back to Home (the test keeps running)">' + ICON.x + '</button><div class="t"><b>Question ' + (CUR.i + 1) + " / " + n + '</b><span class="pill">' + SEC_SHORT[q.sec] + '</span><span class="timer" id="mtimer">' + fmt(mockLeft()) + "</span></div></div><div class=\"progress\"><i style=\"width:" + answered / n * 100 + '%"></i></div></div>';
    x += qBody(q, a === null ? undefined : a, false, true) + "</div></div>";
    x += '<details class="jump"><summary>Question list (' + answered + " / " + n + " answered)</summary><div class=\"cells\">" + CUR.items.map((z, i) => '<button class="cell' + (r.ans[i] !== null ? " ans" : "") + (r.flags[i] ? " flag" : "") + (i === CUR.i ? " cur" : "") + '" data-a="mgo" data-i="' + i + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + "</button>").join("") + "</div></details>";
    x += '<div class="actionbar"><div class="in"><button class="btn alt" data-a="mnav" data-d="-1"' + (CUR.i === 0 ? " disabled" : "") + ' aria-label="Previous">' + ICON.back + '</button><button class="btn alt" data-a="mflag" aria-label="Mark for review">' + ICON.flag + (r.flags[CUR.i] ? " Unmark" : "") + "</button>";
    x += CUR.i === n - 1 ? '<button class="btn" data-a="msubmit">' + (CUR.confirm ? "Sure? Submit (" + (n - answered) + " left)" : "Submit") + "</button>" : '<button class="btn" data-a="mnav" data-d="1">Next ' + ICON.arrow + "</button>";
    return x + "</div></div>";
  }
  function mockChoose(k) { const r = CUR.round, q = BYID[CUR.items[CUR.i]]; if (k === -1 || k >= q.o.length) return; r.ans[CUR.i] = r.ans[CUR.i] === k ? null : k; r.cur = CUR.i; save(); draw(); }
  function mockSubmit(force) {
    const r = CUR.round, n = r.items.length;
    if (!force && !CUR.confirm) { CUR.confirm = true; draw(); return; }
    r.ans = r.ans.map((v) => (v === null ? -1 : v));
    r.idx = n; r.mock.used = Math.min(r.mock.limit, Math.round((Date.now() - r.mock.t0) / 1000));
    r.items.forEach((id, i) => { const q = BYID[id]; if (q && r.ans[i] !== -1) srsUpdate(q, r.ans[i] === q.a); });
    ST.log[today()] = (ST.log[today()] || 0) + r.ans.filter((v) => v !== -1).length;
    save(); clearInterval(timerId); CUR.done = true; location.hash = "#/done"; draw();
  }

  function viewDone() {
    const r = CUR.round ? [CUR.round] : [{ items: CUR.items, ans: CUR.items.map((z, i) => ansOf(i)) }];
    const t = tally(r);
    let x = appbar("Result", CUR.title) + '<div class="stack">' + resultBlock(t);
    if (CUR.round && CUR.round.mock && CUR.round.mock.used != null) x += '<section class="card"><b>Time:</b> ' + fmt(CUR.round.mock.used) + " of 90:00 used.</section>";
    if (CUR.round) { const o = tally(ST.rounds); x += '<section class="card"><h3 style="font-size:1.05rem">Overall (from the first question)</h3><div class="counts" style="margin-top:10px"><div class="g"><span>✅ Correct</span><b>' + o.c + '</b></div><div class="b"><span>❌ Wrong</span><b>' + o.w + '</b></div><div class="s"><span>⏭️ Skipped</span><b>' + o.s + "</b></div></div></section>"; }
    x += '<div class="grid2"><button class="btn block" data-a="newround" data-kind="full">New round (100)</button><button class="btn alt block" data-a="mist">Practise wrong questions</button></div><button class="btn ghost" data-a="share" style="justify-self:start">Share my result</button>';
    const f = CUR.rev || "wrong", all = r[0].items.map((id, i) => ({ q: BYID[id], a: r[0].ans[i], i })).filter((o) => o.q && o.a !== null && o.a !== undefined);
    const cnt = { all: all.length, wrong: all.filter((o) => o.a !== o.q.a).length, skipped: all.filter((o) => o.a === -1).length, saved: all.filter((o) => ST.saved.indexOf(o.q.id) >= 0).length };
    const keep = all.filter((o) => f === "all" || (f === "wrong" && o.a !== o.q.a) || (f === "skipped" && o.a === -1) || (f === "saved" && ST.saved.indexOf(o.q.id) >= 0));
    x += '<h2 class="h-sec">Review your answers</h2><div class="row" style="margin-bottom:10px">' + [["wrong", "Wrong"], ["skipped", "Skipped"], ["saved", "Saved"], ["all", "All"]].map((c) => '<button class="chip' + (f === c[0] ? " on" : "") + '" data-a="rev" data-f="' + c[0] + '">' + c[1] + " (" + cnt[c[0]] + ")</button>").join("") + "</div>";
    const rev = keep.map((o) => { const q = o.q, a = o.a; return '<details class="rev"><summary><span class="small muted">Question ' + (o.i + 1) + " &middot; " + SEC_SHORT[q.sec] + (ST.saved.indexOf(q.id) >= 0 ? " &middot; ★" : "") + '</span><span class="q">' + esc(q.q) + '</span></summary><div class="body"><div>' + (a === -1 ? "⏭️ Skipped" : a === q.a ? "✅ Your answer: (" + L[a] + ") " + esc(q.o[a]) : "❌ Your answer: (" + L[a] + ") " + esc(q.o[a])) + "</div>" + (a === q.a ? "" : "<div>✅ Correct: <b>(" + L[q.a] + ") " + esc(q.o[q.a]) + "</b></div>") + '<div class="tip"><p>' + esc(tipFor(q)) + "</p></div></div></details>"; }).join("");
    return x + (rev || '<div class="card empty"><b>' + (f === "wrong" ? "No mistakes!" : "Nothing here") + "</b>" + (f === "wrong" ? "You got every question right." : "No questions match this filter.") + "</div>") + "</div>";
  }

  /* ---------- routing and drawing ---------- */
  const route = () => { const m = (location.hash || "").match(/^#\/(\w+)/); return m ? m[1] : "home"; };
  function draw() {
    let r = route();
    if ((r === "quiz" || r === "done") && !CUR) r = "home";
    if (r === "quiz" && CUR && CUR.done) r = "done";
    if (r === "done" && CUR && !CUR.done) r = "quiz";
    document.body.classList.toggle("in-quiz", r === "quiz");
    let html;
    if (r === "quiz") html = CUR.mode === "mock" ? viewMock() : viewQuiz();
    else if (r === "done") html = viewDone();
    else if (r === "practice") html = viewPractice();
    else if (r === "stats") html = viewStats();
    else if (r === "more") html = viewMore();
    else if (r === "notes") html = viewNotes();
    else { r = "home"; html = viewHome(); }
    const TITLES = { home: "Home", practice: "Practice", stats: "Total result", more: "More", notes: "Quick notes", done: "Result", quiz: CUR ? "Question " + (CUR.i + 1) + " of " + CUR.items.length : "Quiz" };
    document.title = (TITLES[r] || "Home") + " | MIS Officer Practice Test";
    root.innerHTML = '<div class="view' + (r !== lastRoute ? " anim" : "") + '">' + html + "</div>";
    lastRoute = r;
    renderTabs(r === "done" ? "stats" : r === "notes" ? "practice" : r);
  }
  const go = (name) => { if (route() === name) draw(); else location.hash = "#/" + name; };
  window.addEventListener("hashchange", () => { window.scrollTo(0, 0); draw(); });
  function startQuiz(items, opt) {
    clearInterval(timerId);
    CUR = { items, i: opt.round ? Math.min(opt.round.idx, items.length - 1) : 0, round: opt.round || null, mode: "learn", answers: {}, done: false, title: opt.title, t0: Date.now() };
    if (location.hash !== "#/quiz") location.hash = "#/quiz"; else draw();
  }
  function practiceItems(sec) {
    if (sec === "passage") { const p = D.passages[Math.floor(Math.random() * D.passages.length)]; return p.qs.map((q) => q.id); }
    return shuffle(D.bank[sec].concat(ST.custom[sec] || [])).slice(0, 20).map((q) => q.id);
  }

  function shareResult() {
    const t = tally(CUR && CUR.round ? [CUR.round] : [{ items: CUR.items, ans: CUR.items.map((z, i) => ansOf(i)) }]);
    const text = "I scored " + t.c + " / " + t.n + " (" + (t.n ? Math.round(t.c / t.n * 100) : 0) + "%) on the MIS Officer practice test. Correct " + t.c + ", wrong " + t.w + ", skipped " + t.s + ".";
    const url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: "MIS Officer Practice Test", text, url }).catch(() => {});
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text + " " + url).then(() => toast("Result copied. Paste it anywhere to share."), () => toast(text));
    else toast(text);
  }

  /* ---------- backup ---------- */
  const exportText = () => JSON.stringify({ rounds: ST.rounds, doubt: ST.doubt, saved: ST.saved, log: ST.log, settings: ST.settings, srs: ST.srs, custom: ST.custom, time: ST.time, coach: ST.coach, chatImported: ST.chatImported });
  function importText(txt) {
    const o = JSON.parse(txt); if (!o || !Array.isArray(o.rounds)) throw new Error("bad");
    ST.rounds = o.rounds; ST.doubt = o.doubt || []; ST.saved = o.saved || []; ST.log = o.log || {}; ST.settings = o.settings || ST.settings; ST.srs = o.srs || {}; ST.custom = o.custom || {}; ST.time = o.time || {}; ST.coach = o.coach; ST.srsSeeded = 1; ST.chatImported = 1;
    indexAll(); save(); applySettings();
  }
  function importChat(silent) {
    const o = window.MIS_CHAT_PROGRESS; if (!o) { if (!silent) toast("The chat progress file was not found."); return; }
    const r0 = o.rounds[0], sig = r0.created + "|" + r0.items.length;
    if (ST.rounds.some((r) => r.created + "|" + r.items.length === sig)) { if (!silent) toast("Your chat progress is already loaded."); return; }
    const r = JSON.parse(JSON.stringify(r0)); r.n = ST.rounds.length + 1; adoptSnaps(r); ST.rounds.push(r); ST.chatImported = 1;
    r.items.forEach((id, i) => { const q = BYID[id]; if (q && r.ans[i] !== null && r.ans[i] !== undefined && r.ans[i] !== -1 && r.ans[i] !== q.a) ST.srs[id] = { box: 0, due: today() }; });
    save();
    if (!silent) { toast("Chat progress loaded as Round " + r.n); go("home"); } else setTimeout(() => toast("Your earlier progress is loaded. Continue from Question " + (r.idx + 1) + "."), 600);
  }
  function copyText(txt) {
    const fb = () => { document.getElementById("bk").innerHTML = '<textarea id="bkt" readonly></textarea>'; const ta = document.getElementById("bkt"); ta.value = txt; ta.select(); toast("The text is selected. Copy it now."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast("Backup copied. Save it somewhere safe."), fb); else fb();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button, label"); if (!b) return;
    if (b.hasAttribute("data-go")) return go(b.getAttribute("data-go"));
    if (b.hasAttribute("data-opt")) return choose(+b.getAttribute("data-opt"));
    const a = b.getAttribute("data-a"); if (!a) return;
    switch (a) {
      case "theme": { const dark = ST.settings.theme === "dark" || (!ST.settings.theme && matchMedia("(prefers-color-scheme: dark)").matches); ST.settings.theme = dark ? "light" : "dark"; save(); applySettings(); break; }
      case "set": { const k = b.getAttribute("data-key"), v = b.getAttribute("data-val"); if (v) ST.settings[k] = v; else delete ST.settings[k]; save(); applySettings(); draw(); break; }
      case "newround": { const cr = currentRound(); if (cr && b.getAttribute("data-confirm") !== "1") { b.setAttribute("data-confirm", "1"); b.textContent = "Round " + cr.n + " is not finished. Tap again to start a new one"; return; } const r = newRound(b.getAttribute("data-kind") || "full"); startQuiz(r.items, { round: r, title: "Round " + r.n }); break; }
      case "resume": { const r = currentRound(); if (!r) break; if (r.mock) openMock(r); else startQuiz(r.items, { round: r, title: "Round " + r.n }); break; }
      case "mock": if (!currentRound()) startMock(); break;
      case "mnav": { CUR.i = Math.max(0, Math.min(CUR.items.length - 1, CUR.i + +b.getAttribute("data-d"))); CUR.round.cur = CUR.i; CUR.confirm = false; save(); draw(); window.scrollTo(0, 0); break; }
      case "mgo": CUR.i = +b.getAttribute("data-i"); CUR.round.cur = CUR.i; CUR.confirm = false; draw(); window.scrollTo(0, 0); break;
      case "mflag": CUR.round.flags[CUR.i] = !CUR.round.flags[CUR.i]; save(); draw(); break;
      case "msubmit": mockSubmit(false); break;
      case "revise": { const d = dueIds(); if (d.length) startQuiz(shuffle(d).slice(0, 15), { title: "Revision" }); break; }
      case "psec": ST.settings.psec = b.getAttribute("data-sec"); save(); draw(); break;
      case "prac": { const s = b.getAttribute("data-sec"); startQuiz(practiceItems(s), { title: SEC[s] + " practice" }); break; }
      case "topic": { const k = +b.getAttribute("data-t"), pool = shuffle(allQs().filter((q) => tipIdx(q) === k)).slice(0, 15); if (pool.length) startQuiz(pool.map((q) => q.id), { title: TIPS[k][0] + " practice" }); break; }
      case "mist": { const w = wrongIds(); if (w.length) startQuiz(shuffle(w), { title: "Wrong questions" }); break; }
      case "doubts": { const d = ST.doubt.filter((id) => BYID[id]); if (d.length) startQuiz(shuffle(d), { title: "Doubt questions" }); break; }
      case "skip": choose(-1); break;
      case "qprev": if (CUR && CUR.i > 0) { CUR.i--; draw(); window.scrollTo(0, 0); } break;
      case "qgo": CUR.i = +b.getAttribute("data-i"); draw(); window.scrollTo(0, 0); break;
      case "save": { const id = CUR.items[CUR.i], k = ST.saved.indexOf(id); if (k >= 0) ST.saved.splice(k, 1); else { ST.saved.push(id); toast("Saved. Find it in Practice > Saved questions."); } save(); draw(); break; }
      case "saved": { const d = ST.saved.filter((id) => BYID[id]); if (d.length) startQuiz(shuffle(d), { title: "Saved questions" }); break; }
      case "rev": CUR.rev = b.getAttribute("data-f"); draw(); break;
      case "share": shareResult(); break;
      case "next": next(); break;
      case "doubt": { const id = CUR.items[CUR.i], k = ST.doubt.indexOf(id); if (k >= 0) ST.doubt.splice(k, 1); else ST.doubt.push(id); save(); draw(); break; }
      case "aiexplain": aiExplain(); break;
      case "aiask": aiAsk(); break;
      case "aicount": ST.settings.aicount = +b.getAttribute("data-n"); save(); draw(); break;
      case "aigen": { const t = (document.getElementById("aitopic") || {}).value || ""; aiGenerate(ST.settings.psec || "ana", ST.settings.aicount || 5, t.trim()); break; }
      case "coach": aiCoach(); break;
      case "aisave": { const k = document.getElementById("aikey").value.trim(); AI.provider = document.getElementById("aiprov").value; AI.model = document.getElementById("aimodel").value.trim(); if (k) AI.key = k; saveAI(); toast("AI settings saved"); draw(); break; }
      case "aiclear": AI.key = ""; saveAI(); toast("Key removed"); draw(); break;
      case "aitest": {
        const k = document.getElementById("aikey").value.trim(), st = document.getElementById("aistatus");
        AI.provider = document.getElementById("aiprov").value; AI.model = document.getElementById("aimodel").value.trim(); if (k) AI.key = k; saveAI();
        st.textContent = "Testing..."; try { const r = await callAI("Reply with one short sentence in simple English.", [{ role: "user", content: "Say hello." }], 60); st.textContent = "It works. Model: " + (AI.model || AI_DEFAULT[AI.provider]) + ". The AI said: " + r.replace(/\*\*/g, "").slice(0, 80); } catch (er) { st.textContent = aiError(er); } break;
      }
      case "bkcopy": copyText(exportText()); break;
      case "bkfile": { const blob = new Blob([exportText()], { type: "application/json" }), u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = "mis-quiz-backup-" + today() + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast("Your backup file is downloading"); break; }
      case "bkshow": document.getElementById("bk").innerHTML = '<p class="small muted">Paste your backup text here, then tap Restore.</p><textarea id="bkt"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-a="bkgo">Restore</button></div>'; break;
      case "bkgo": try { importText(document.getElementById("bkt").value); toast("Backup restored"); go("home"); } catch (er) { toast("That backup does not look right"); } break;
      case "chat": importChat(false); break;
      case "install": if (installEvt) { installEvt.prompt(); installEvt = null; } break;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "aiprov") { const m = document.getElementById("aimodel"); if (m) m.placeholder = AI_DEFAULT[e.target.value]; return; }
    if (e.target.id !== "bkfile" || !e.target.files[0]) return;
    const fr = new FileReader(); fr.onload = () => { try { importText(fr.result); toast("Backup restored"); go("home"); } catch (er) { toast("That file does not look right"); } }; fr.readAsText(e.target.files[0]);
  });
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement || {}).tagName;
    if (e.key === "Enter" && document.activeElement && document.activeElement.id === "aiq") { e.preventDefault(); return aiAsk(); }
    if (!CUR || CUR.done || route() !== "quiz" || e.ctrlKey || e.metaKey || e.altKey || tag === "TEXTAREA" || tag === "INPUT") return;
    const k = e.key.toLowerCase();
    if (CUR.mode === "mock") { if (k.length === 1 && "abcd".indexOf(k) >= 0) choose(k.charCodeAt(0) - 97); else if (k === "arrowright" && CUR.i < CUR.items.length - 1) { CUR.i++; CUR.round.cur = CUR.i; draw(); } else if (k === "arrowleft" && CUR.i > 0) { CUR.i--; CUR.round.cur = CUR.i; draw(); } return; }
    const a = ansOf(CUR.i), locked = a !== null && a !== undefined;
    if (k === "arrowleft" && CUR.i > 0) { CUR.i--; draw(); return; }
    if (!locked && k.length === 1 && "abcd".indexOf(k) >= 0) choose(k.charCodeAt(0) - 97);
    else if (!locked && k === "s") choose(-1);
    else if (locked && (k === "enter" || k === "n" || k === "arrowright")) next();
  });
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (route() === "more") draw(); });
  const mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", () => applySettings());

  /* ---------- boot ---------- */
  if (!D || !D.bank) { root.innerHTML = '<p class="empty"><b>The questions file was not found</b>Upload data/questions.js again.</p>'; return; }
  initState(); draw();
  const sk = document.getElementById("skiplink"); if (sk) sk.addEventListener("click", () => { root.setAttribute("tabindex", "-1"); root.focus(); });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
