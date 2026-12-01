/* MIS Officer Practice Test - app logic (v3).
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
  const HINTG = { Synonyms: "Aisa lafz chuno jo matlab mein sab se qareeb ho.", Antonyms: "Aisa lafz chuno jo ulta matlab rakhta ho.", Analogies: "Aisa option chuno jis mein wahi rishta ho." };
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
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2800);
  }

  /* ---------- topics and easy methods (pen and paper, no calculator) ---------- */
  const TIPS = [
    ["Series", /next number|series|sequence|wrong term/i, /\d\s*,\s*\d/, "Series: pehle numbers ke beech ka FARQ likho (+ ya -). Barabar na ho to farq ka farq dekho, ya guna/bhag (x2, /2), squares (4, 9, 16, 25), cubes (8, 27, 64, 125), prime numbers (2, 3, 5, 7, 11, 13)."],
    ["Percentage", /%|percent/i, null, "Percent: 10% = ek zero hata do. 5% = 10% ka adha. 20% = 10% ka double. 25% = chauthai. Barhat ya kami % = (farq / PURANA number) x 100."],
    ["Average", /average|mean/i, null, "Average: total = average x tadaad. Barabar gap wale numbers ka average beech mein hota hai. Ek number badle to total ka farq dekho, phir naye total ko divide karo."],
    ["Ratio", /ratio|proportion|:\s*\d+\s*::/i, null, "Ratio: hisse jama karo, kul ko us se divide karo, phir chahiye hissa se multiply. Proportion mein cross-multiply (a:b = c:d to a x d = b x c)."],
    ["Profit/Loss", /profit|loss|cost price|selling price|discount|marked/i, null, "Profit ya loss %: (profit ya loss / KHARID ki qeemat) x 100. Discount % marked price par lagta hai."],
    ["Speed", /km\/h|speed|train|distance/i, null, "Speed: distance = speed x time. km/h se m/s: x 5/18. Do cheezein ulti taraf = speeds jama, ek hi taraf = farq."],
    ["Kaam (Work)", /workers|days to|complete a job|can finish|can do a/i, null, "Kaam: poora kaam = workers x days. Naye workers se divide karo. Alag alag din hon to dino ka LCM lo, har banda roz kitna karta hai, jama karo."],
    ["Interest", /simple interest|interest/i, null, "Simple interest: 1% nikalo, phir rate aur saal se multiply. SI = P x R x T / 100."],
    ["Umar (Age)", /years old|\bage\b|ages/i, null, "Umar ke sawal: ek insaan ki umar x maano, doosre ki x ke zariye likho, phir equation hal karo. Options daal kar bhi check kar sakte ho."],
    ["Coding", /code|coded|written as/i, null, "Coding: lafz aur code ke har letter ka muqabla karo (kitne aage ya peeche gaye). Wahi qaida naye lafz par lagao. A=1, B=2 ... Z=26 likh lo."],
    ["Rishte", /brother|sister|mother|father|uncle|aunt|nephew|niece|cousin|\bson\b|daughter|grand/i, null, "Rishte: jumla chhota karo ('meri ammi = aap ki behn'). Phir poochho: mere maa ya baap ka bhai ya behn kaun? Maa ka bhai = mamun, maa ki behn = khala, baap ka bhai = chacha, baap ki behn = phuppo."],
    ["Direction", /north|south|east|west|turns|walks|direction/i, null, "Direction: kagaz par plus (+) banao: upar North, neeche South, daayen East, baayen West. Har chaal ko tir se likho. Left turn = ulti ghadi ki taraf 90 degrees."],
    ["Syllogism", /all .* are|some .* are|no .* is|no .* are|conclusion|statements?:/i, null, "Syllogism: dabbe (circles) banao. 'All A are B' = A ka dabba B ke andar. 'Some' = kuch hissa mila hua. 'All' ko ulta mat karo. Wohi conclusion lo jo statements se PAKKA nikle."],
    ["Position", /from the (top|bottom|left|right)|rank|position|row of|stand in a line/i, null, "Position: doosri taraf se position = kul + 1 - position. Do taraf se position di ho to kul = upar wali + neeche wali - 1."],
    ["Din/Calendar", /what day|day of the week|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i, null, "Din: 7 ke multiple hata do (7 din = ek hafta). Jo bachay wo din aage barho."],
    ["Clock", /clock|hands of|o'clock/i, null, "Clock: ghante ka farq x 30 degrees. 3:00 = 90, 6:00 = 180. Minute wale waqt mein har minute ke 6 degrees, aur ghante ki sui 0.5 degree chalti hai."],
    ["Odd one out", /odd one|different from|does not belong|odd man/i, null, "Odd one out: numbers mein even/odd, prime, square, cube, multiple check karo. Lafzon mein category dekho (fruit, parinda, device). Jo 3 par lage aur 1 par na lage wohi jawab."],
    ["Analogy", /analogy|::/i, null, "Analogy: pehli jodi ka rishta ek jumle mein likho ('X se Y kiya jata hai'), phir wahi jumla har option mein lagao."],
    ["Vocabulary", /synonym|closest in meaning|antonym|opposite in meaning|opposite/i, null, "Lafz ka matlab: lafz ko jumle mein option se badal kar dekho. Mizaaj (achha, bura, shiddat) milao. Shakal ke dhoke se bacho."],
    ["Excel", /excel|formula|worksheet|vlookup|pivot|sum\(|=\s*[a-z]+\(/i, null, "Excel: formula = se shuru. A1:A5 = A1 se A5 tak. SUM jama, AVERAGE average, MAX/MIN bada/chhota, COUNT sirf numbers, COUNTA khali ke ilawa sab, IF(shart, sahi, ghalat). $ taala hai (absolute)."],
    ["Grammar", /since|preposition|_{2,}|blank/i, null, "Grammar: blank ke aas paas dekho. since = waqt ka nuqta, for = muddat. Neither/Each/Every ke baad singular verb. did not ke baad pehla form. Option ko jumle mein daal kar parho."],
    ["Passage", /passage|according to|author|writer/i, null, "Passage: pehle sawal parho, phir passage mein keyword dhoondo aur usi jumle ko dobara parho. 'NOT' wale sawal mein har option ko passage se milao."]
  ];
  const DEFAULT_TIP = "Hisaab ho to chhote numbers pen se likho. Ya 4 options mein se darmiyane wale ko daal kar check karo. Jawab pakka na ho to jo options pakke ghalat hain unhein pehle kaat do.";
  function tipIdx(q) {
    if (q._ti !== undefined) return q._ti;
    const txt = q.q + " " + q.o.join(" ");
    q._ti = -1;
    for (let i = 0; i < TIPS.length; i++) { const t = TIPS[i]; if (t[1].test(txt) && (!t[2] || t[2].test(txt))) { q._ti = i; break; } }
    return q._ti;
  }
  const tipFor = (q) => { const i = tipIdx(q); return i >= 0 ? TIPS[i][3] : DEFAULT_TIP; };
  const topicOf = (q) => { const i = tipIdx(q); return i >= 0 ? TIPS[i][0] : "Aam sawal"; };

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
    ST.srs = ST.srs || {}; ST.custom = ST.custom || {}; ST.time = ST.time || {};
    AI = lsGet("mis.ai", null) || { provider: "gemini", key: "", model: "" };
    indexAll();
    if (!ST.srsSeeded) { wrongIds().forEach((id) => { ST.srs[id] = { box: 0, due: today() }; }); ST.srsSeeded = 1; save(); }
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
      return '<button class="mrow" data-a="prac" data-sec="' + k + '"><b>' + SEC[k] + '</b><span class="pct">' + pct + '% <span class="muted small">(' + p.c + "/" + n + (tm ? ", " + tm + " ausat" : "") + ")</span></span>" + barOf(p) + "</button>";
    }).join("");
  }
  function weakText(t) {
    const rows = FULL.map(([k]) => { const p = t.per[k]; return p ? { k, n: p.c + p.w + p.s, pct: p.c / (p.c + p.w + p.s) } : null; }).filter((r) => r && r.n >= 5).sort((a, b) => a.pct - b.pct);
    if (!rows.length) return "";
    const w = rows[0], b = rows[rows.length - 1];
    return w.pct < 0.7 ? "Sab se kamzor: <b>" + SEC[w.k] + "</b> (" + Math.round(w.pct * 100) + "%). Is ki practice karein." + (b.k !== w.k ? " Sab se mazboot: " + SEC_SHORT[b.k] + " (" + Math.round(b.pct * 100) + "%)." : "") : "Sab sections achhe hain. Sab se mazboot: <b>" + SEC[b.k] + "</b>.";
  }
  const tabs = [["home", "Home", ICON.home], ["practice", "Practice", ICON.practice], ["stats", "Result", ICON.stats], ["more", "Aur", ICON.more]];
  const renderTabs = (active) => { tabbar.innerHTML = tabs.map((t) => '<button class="tab" data-go="' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : "") + ">" + t[2] + "<span>" + t[1] + "</span></button>").join(""); };
  const appbar = (title, sub) => '<div class="appbar"><div class="logo"><i>MIS</i><div>' + esc(title) + (sub ? "<small>" + esc(sub) + "</small>" : "") + '</div></div><button class="iconbtn" data-a="theme" aria-label="Theme badlo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button></div>';
  const aiReady = () => !!(AI && AI.key);
  const noKey = () => '<div class="tip"><h4>AI chalu nahi</h4><p>AI se samjhne ke liye pehle apni free key daalni hai. <button class="linkbtn" data-go="more" style="display:inline">Aur tab mein jao</button></p></div>';
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*] /gm, "• ").replace(/\n/g, "<br>");

  /* ---------- AI ---------- */
  const AI_DEFAULT = { gemini: "gemini-2.5-flash", groq: "llama-3.3-70b-versatile", openrouter: "meta-llama/llama-3.3-70b-instruct:free" };
  const SYS_TUTOR = "Tum NTS (Pakistan) ke MIS Officer test ke mehrbaan teacher ho. Student beginner hai. Jawab bohat aasan Roman Urdu mein do (zaroorat par English lafz). Test mein calculator nahi hota, is liye sirf pen aur page ka sab se aasan tareeka do, chhote numbered qadamon mein: pehle sahi jawab ki wajah, phir shortcut trick, phir ek chhoti yaad rakhne wali baat. 120 lafz se kam. Agar diya hua sahi jawab tumhe ghalat lagta hai to saaf likho aur apna hisaab dikhao.";
  async function callAI(system, messages, maxTokens) {
    if (!AI || !AI.key) throw new Error("nokey");
    const model = AI.model || AI_DEFAULT[AI.provider], mt = maxTokens || 1100;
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
    if (!res.ok) { const e = new Error("http"); e.status = res.status; throw e; }
    const out = pick(await res.json());
    if (!out.trim()) throw new Error("empty");
    return out.trim();
  }
  function aiError(e) {
    if (e.message === "nokey") return "Pehle Aur tab mein AI ki key daalein.";
    if (e.message === "net") return "Internet ya AI service tak nahi pahunch saka. Dobara koshish karein.";
    if (e.message === "empty") return "AI ne khali jawab diya. Dobara koshish karein.";
    if (e.status === 401 || e.status === 403 || e.status === 400) return "Key ya model sahi nahi lagta (code " + e.status + "). Aur tab mein check karein.";
    if (e.status === 429) return "AI ki muft limit abhi poori ho gayi. Thori der baad try karein.";
    return "AI se jawab nahi aaya (code " + (e.status || "?") + ").";
  }
  function qText(q, a) {
    return "Sawal: " + q.q + "\n" + q.o.map((o, i) => L[i] + ") " + o).join("\n") + "\nWebsite ke mutabiq sahi jawab: " + L[q.a] + ") " + q.o[q.a] + (a === undefined || a === null ? "" : a === -1 ? "\nMain ne skip kiya." : a === q.a ? "\nMera jawab sahi tha." : "\nMera jawab: " + L[a] + ") " + q.o[a] + " (ghalat).") + (q.p ? "\nPassage: " + q.p.text : "");
  }
  function aiBoxHtml(id) {
    const hist = (CUR.aiHist && CUR.aiHist[id]) || [];
    let x = hist.map((m, i) => (i === 0 ? "" : '<div class="bubble ' + (m.role === "user" ? "me" : "ai") + '">' + md(m.content) + "</div>")).join("");
    if (CUR.aiBusy === id) x += '<div class="bubble ai">AI soch raha hai...</div>';
    if (CUR.aiErr && CUR.aiErr.id === id) x += '<div class="bubble err">' + esc(CUR.aiErr.msg) + "</div>";
    if (hist.length && CUR.aiBusy !== id) x += '<div class="askrow"><input id="aiq" type="text" placeholder="Aur poochho (jaise: dobara aasan karo)" aria-label="AI se sawal"><button class="btn" data-a="aiask">Poochho</button></div>';
    return x;
  }
  function paintAI() { const id = CUR && CUR.items[CUR.i], b = document.getElementById("aibox"); if (b && id) b.innerHTML = aiBoxHtml(id); }
  async function aiTurn(userMsg) {
    const id = CUR.items[CUR.i], q = BYID[id];
    CUR.aiHist = CUR.aiHist || {}; const hist = CUR.aiHist[id] = CUR.aiHist[id] || [];
    hist.push({ role: "user", content: userMsg }); CUR.aiBusy = id; CUR.aiErr = null; paintAI();
    try { hist.push({ role: "assistant", content: await callAI(SYS_TUTOR, hist.map((m) => ({ role: m.role, content: m.content }))) }); }
    catch (e) { CUR.aiErr = { id, msg: aiError(e) }; if (hist.length === 1) hist.pop(); }
    CUR.aiBusy = null; paintAI();
  }
  const aiExplain = () => { const id = CUR.items[CUR.i], q = BYID[id]; if (!aiReady()) { document.getElementById("aibox").innerHTML = noKey(); return; } aiTurn(qText(q, CUR.round && CUR.mode !== "mock" ? CUR.round.ans[CUR.i] : ansOf(CUR.i)) + "\nMujhe is sawal ko aasan tareeke se samjhao."); };
  function aiAsk() { const el = document.getElementById("aiq"); const v = el && el.value.trim(); if (v) aiTurn(v); }

  async function aiGenerate(sec, n, topic) {
    if (busy) return; busy = true; draw();
    const sys = "Tum NTS Pakistan ke MIS Officer test ke sawal banane wale expert ho. Sirf valid JSON array do, koi aur lafz nahi.";
    const msg = n + " naye MCQ banao. Section: " + SEC[sec] + (topic ? ", topic: " + topic : "") + ". English mein, asaan se darmiyane mushkil, har ek ke 4 options aur sirf ek sahi. Calculator ke bina pen se hal hone chahiye. Pehle har sawal khud hal karke jawab confirm karo. Format: [{\"q\":\"...\",\"o\":[\"..\",\"..\",\"..\",\"..\"],\"a\":0,\"x\":\"chhota hal Roman Urdu mein\"}]. 'a' sahi option ka index (0 se 3) hai.";
    try {
      const txt = await callAI(sys, [{ role: "user", content: msg }], 2500);
      const m = txt.match(/\[[\s\S]*\]/); if (!m) throw new Error("empty");
      const arr = JSON.parse(m[0]).filter((q) => q && typeof q.q === "string" && Array.isArray(q.o) && q.o.length >= 3 && Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length && new Set(q.o).size === q.o.length);
      if (!arr.length) throw new Error("empty");
      ST.custom[sec] = ST.custom[sec] || [];
      const ids = [];
      arr.forEach((q) => { const o = { q: q.q.trim(), o: q.o.map(String), a: q.a, x: String(q.x || ""), s: "AI ne banaya (jawab check kar lein)" }; ST.custom[sec].push(o); o.sec = sec; o.id = h("ai|" + sec + "|" + o.q + "|" + o.o.join("/")); BYID[o.id] = o; ids.push(o.id); });
      save(); busy = false; startQuiz(ids, { title: "AI ke sawal: " + SEC_SHORT[sec] });
    } catch (e) { busy = false; draw(); toast(e instanceof SyntaxError ? "AI ka jawab samajh nahi aaya. Dobara try karein." : aiError(e)); }
  }
  async function aiCoach() {
    if (busy) return; if (!aiReady()) { toast("Pehle Aur tab mein AI ki key daalein"); return; }
    busy = true; draw();
    const t = tally(ST.rounds), ts = topicStats().slice(0, 5);
    const stat = { dinBaaqi: daysLeft(), rozanaGoal: goal(), kulSawal: t.n, sahiPercent: t.n ? Math.round(t.c / t.n * 100) : 0, sections: mastery().filter((m) => m.n).map((m) => SEC_SHORT[m.k] + " " + m.pct + "% (" + m.n + " sawal)"), kamzorTopics: ts.map((o) => o.name + " " + o.pct + "%"), revisionBaaqi: dueIds().length, ausatSecond: Object.keys(ST.time).map((k) => SEC_SHORT[k] + " " + Math.round(ST.time[k].ms / ST.time[k].n / 1000) + "s") };
    const sys = "Tum NTS MIS Officer test ke mehrbaan coach ho. Bohat aasan Roman Urdu mein, chhote bullet points. Test 5 December 2026 ko hai (pen aur page, calculator nahi). Sirf diye hue numbers par bharosa karo.";
    try { ST.coach = { date: today(), text: await callAI(sys, [{ role: "user", content: "Mere numbers: " + JSON.stringify(stat) + "\nAaj ka 5 qadam ka plan do, phir baaqi dino ka chhota plan, aur ek hauslay ki baat. 200 lafz se kam." }], 900) }; save(); }
    catch (e) { toast(aiError(e)); }
    busy = false; draw();
  }

  /* ---------- views ---------- */
  function viewHome() {
    const cr = currentRound(), t = tally(ST.rounds), dl = daysLeft(), due = dueIds().length, today_n = ST.log[today()] || 0, g = goal();
    const pct = cr ? Math.round((cr.mock ? cr.ans.filter((a) => a !== null).length : cr.idx) / cr.items.length * 100) : 0;
    let x = appbar("MIS Officer Test", "NTS tayyari, 5 December 2026") + '<div class="stack">';
    x += '<section class="hero"><div class="days"><b>' + dl + "</b><span>din baaqi</span></div>";
    x += cr ? "<p>" + (cr.mock ? "Mock test jaari: " + cr.ans.filter((a) => a !== null).length + " / " + cr.items.length + " jawab" : "Round " + cr.n + (cr.kind === "quick" ? " (chhota)" : "") + ": " + cr.idx + " / " + cr.items.length + " sawal ho chuke") + "</p>" : "<p>Aaj ka round shuru karein. Har sawal ke baad foran jawab aur aasan tareeka milta hai.</p>";
    x += '<div class="meter"><span style="width:' + pct + '%"></span></div><div class="row">';
    if (cr) x += '<button class="btn" data-a="resume">' + ICON.play + (cr.mock ? "Mock jaari rakho" : "Jaari rakho (Q" + (cr.idx + 1) + ")") + "</button>";
    else x += '<button class="btn" data-a="newround" data-kind="full">' + ICON.play + 'Naya round (100)</button><button class="btn alt" data-a="newround" data-kind="quick">Chhota (30)</button>';
    x += "</div></section>";
    if (!ST.rounds.length) x += '<section class="card welcome"><h3>Pehli baar? 3 qadam</h3><ol class="steps" style="margin-top:8px"><li>Upar <b>Naya round</b> dabayein.</li><li>Jawab <b>A, B, C ya D</b> dabayein. Foran ✅ ya ❌ dikhega.</li><li>Neeche <b>Agla sawal</b> dabayein. Poore hone par result milega.</li></ol><p class="small muted" style="margin-top:8px">Chat ka purana hisaab chahiye to <b>Aur</b> tab mein "Chat wala progress daalo" dabayein.</p></section>';
    x += '<section class="card"><div class="row" style="justify-content:space-between"><b>Aaj ka goal</b><span class="muted small">' + Math.min(today_n, 999) + " / " + g + " sawal</span></div><div class=\"goalbar\"><i style=\"width:" + Math.min(100, today_n / g * 100) + '%"></i></div><p class="small muted" style="margin-top:6px">' + (today_n >= g ? "Goal poora! Shabash." : "Aur " + (g - today_n) + " sawal karein, goal poora ho jayega.") + "</p></section>";
    x += '<div class="stats3"><div class="card stat"><b>' + (t.n ? Math.round(t.c / t.n * 100) : 0) + '%</b><span>sahi jawab</span></div><div class="card stat"><b>' + t.n + '</b><span>sawal kiye</span></div><div class="card stat"><b>' + streak() + '</b><span>din ka silsila</span></div></div>';
    x += '<div class="grid2"><section class="card"><h3 style="font-size:1.02rem">Mock test (90 minute)</h3><p class="small muted" style="margin:4px 0 12px">Asal test jaisa: 100 sawal, timer, jawab aakhir mein.</p><button class="btn soft block" data-a="mock"' + (cr ? " disabled" : "") + ">Mock shuru karo</button></section>";
    x += '<section class="card"><h3 style="font-size:1.02rem">Aaj ka revision</h3><p class="small muted" style="margin:4px 0 12px">Ghalat sawal sahi waqt par dobara (1, 3, 7, 14 din baad).</p><button class="btn soft block" data-a="revise"' + (due ? "" : " disabled") + ">" + (due ? due + " sawal karo" : "Aaj kuch baaqi nahi") + "</button></section></div>";
    const m = mastery().slice().sort((a, b) => (a.pct === null) - (b.pct === null) || a.pct - b.pct);
    x += '<section class="card"><h3 style="font-size:1.05rem">Sections ka haal</h3><p class="small muted" style="margin:2px 0 4px">Kisi par dabayein, us ki practice shuru ho jayegi.</p>';
    x += t.n ? m.map((r) => '<button class="mrow" data-a="prac" data-sec="' + r.k + '"><b>' + SEC[r.k] + (r.pct !== null && r.pct < 60 && r.n >= 5 ? ' <span class="pill bad">Kamzor</span>' : "") + '</b><span class="pct">' + (r.pct === null ? "-" : r.pct + "%") + "</span>" + (r.n ? barOf(r.p) : '<div class="bar"></div>') + "</button>").join("") : '<div class="empty"><b>Abhi koi hisaab nahi</b>Pehla round karein, phir yahan har section ka score aayega.</div>';
    x += "</section>";
    const ts = topicStats().filter((o) => o.pct < 65).slice(0, 4);
    if (ts.length) x += '<section class="card"><h3 style="font-size:1.05rem">Kamzor topics</h3><p class="small muted" style="margin:2px 0 10px">In par dabayein, sirf isi topic ke sawal aayenge.</p><div class="row">' + ts.map((o) => '<button class="chip" data-a="topic" data-t="' + o.k + '">' + esc(o.name) + ' <span class="pill bad">' + o.pct + "%</span></button>").join("") + "</div></section>";
    x += '<section class="card aicard"><div class="row" style="justify-content:space-between"><h3 style="font-size:1.05rem">' + ICON.spark.replace("<svg", '<svg class="ic"') + " AI Coach</h3>" + (ST.coach ? '<span class="small muted">' + esc(ST.coach.date) + "</span>" : "") + "</div>";
    x += ST.coach ? '<div class="coach">' + md(ST.coach.text) + "</div>" : '<p class="small muted" style="margin-top:6px">Aap ke score dekh kar AI aaj ka plan banayega. Sirf numbers jate hain, naam ya zaati maloomat nahi.</p>';
    x += '<button class="btn soft block" style="margin-top:12px" data-a="coach"' + (busy ? " disabled" : "") + ">" + (busy ? "AI soch raha hai..." : ST.coach ? "Naya plan lo" : "AI se plan lo") + "</button>" + (aiReady() ? "" : '<p class="small muted" style="margin-top:8px">Pehle <button class="linkbtn" data-go="more" style="display:inline">Aur tab</button> mein free key daalein.</p>') + "</section>";
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">Rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Jawab</th><th>Sahi</th></tr></thead><tbody>';
      ST.rounds.slice().reverse().slice(0, 6).forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.mock ? " (mock)" : r.kind === "quick" ? " (chhota)" : "") + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    return x + "</div>";
  }

  function viewPractice() {
    const s = ST.settings.psec || "ana", wn = wrongIds().length, dn = ST.doubt.filter((id) => BYID[id]).length, cn = (ST.custom[s] || []).length, ai = aiReady();
    let x = appbar("Practice", "Round mein nahi ginti, bas seekhne ke liye") + '<div class="stack">';
    x += '<section class="card"><h3 style="font-size:1.05rem">Section chunein</h3><div class="row" style="margin-top:12px">' + FULL.map(([k]) => '<button class="chip' + (k === s ? " on" : "") + '" data-a="psec" data-sec="' + k + '">' + SEC[k] + "</button>").join("") + '</div><p class="small muted" style="margin:12px 0">' + (s === "passage" ? "Ek poora passage (9 ya 10 sawal) aayega." : "Is section ke " + (D.bank[s].length + cn) + " sawal hain. 20 ek baar mein aayenge.") + '</p><button class="btn block" data-a="prac" data-sec="' + s + '">' + ICON.play + SEC[s] + " practice shuru karo</button></section>";
    x += '<div class="grid2"><section class="card"><h3 style="font-size:1.02rem">Ghalat sawal</h3><p class="small muted" style="margin:4px 0 12px">Jo pehle ghalat hue.</p><button class="btn soft block" data-a="mist"' + (wn ? "" : " disabled") + ">" + wn + " sawal karo</button></section>";
    x += '<section class="card"><h3 style="font-size:1.02rem">Shak wale sawal</h3><p class="small muted" style="margin:4px 0 12px">Jin ka jawab ghalat laga.</p><button class="btn soft block" data-a="doubts"' + (dn ? "" : " disabled") + ">" + dn + " sawal dekho</button></section></div>";
    x += '<section class="card aicard"><h3 style="font-size:1.05rem">' + ICON.spark.replace("<svg", '<svg class="ic"') + " AI se naye sawal</h3><p class=\"small muted\" style=\"margin:4px 0 12px\">Upar chune hue section ke naye sawal AI banayega. AI ke sawal aur jawab ghalat ho sakte hain, shak par \"Shak hai\" dabayein.</p>";
    x += s === "passage" ? '<p class="small muted">Passage ke liye AI sawal abhi nahi. Doosra section chunein.</p>' : '<div class="row"><input id="aitopic" type="text" placeholder="Topic (zaroori nahi), jaise percentage" aria-label="Topic" style="flex:1;min-width:160px"><div class="seg" role="group"><button data-a="aicount" data-n="5" aria-pressed="' + ((ST.settings.aicount || 5) == 5) + '">5</button><button data-a="aicount" data-n="10" aria-pressed="' + ((ST.settings.aicount || 5) == 10) + '">10</button></div></div><button class="btn block" style="margin-top:12px" data-a="aigen"' + (busy ? " disabled" : "") + ">" + (busy ? "AI sawal bana raha hai..." : "Sawal banao") + "</button>" + (ai ? "" : '<p class="small muted" style="margin-top:8px">Pehle <button class="linkbtn" data-go="more" style="display:inline">Aur tab</button> mein free key daalein.</p>');
    x += "</section>";
    x += '<section class="card"><div class="row" style="justify-content:space-between"><div><h3 style="font-size:1.02rem">Yaad rakhne wali cheezein</h3><p class="small muted">Squares, cubes, formulas, Excel, grammar.</p></div><button class="btn soft" data-go="notes">Kholo</button></div></section></div>';
    return x;
  }

  function resultBlock(t) {
    const pct = t.n ? Math.round(t.c / t.n * 100) : 0;
    let x = '<section class="card"><div class="resulthead">' + ring(pct, t.c + " / " + t.n) + '<div class="counts"><div class="g"><span>✅ Sahi</span><b>' + t.c + '</b></div><div class="b"><span>❌ Ghalat</span><b>' + t.w + '</b></div><div class="s"><span>⏭️ Skip</span><b>' + t.s + "</b></div></div></div>";
    const w = weakText(t); if (w) x += '<p style="margin-top:14px">' + w + "</p>";
    x += "</section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Section ke hisaab se</h3>' + (t.n ? secRows(t) : '<div class="empty"><b>Abhi koi jawab nahi</b>Round shuru karein.</div>') + "</section>";
    return x;
  }
  function viewStats() {
    const t = tally(ST.rounds), ts = topicStats();
    let x = appbar("Total result", "Pehle sawal se ab tak, sab rounds") + '<div class="stack">' + resultBlock(t);
    if (ts.length) x += '<section class="card"><h3 style="font-size:1.05rem">Topic ke hisaab se</h3><p class="small muted" style="margin:2px 0 4px">Kamzor se mazboot, kisi par dabayein.</p>' + ts.map((o) => '<button class="mrow" data-a="topic" data-t="' + o.k + '"><b>' + esc(o.name) + '</b><span class="pct">' + o.pct + '% <span class="muted small">(' + o.n + ' sawal)</span></span><div class="bar"><i class="g" style="width:' + o.pct + '%"></i><i class="b" style="width:' + (100 - o.pct) + '%"></i></div></button>').join("") + "</section>";
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">Sab rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Shuru</th><th>Jawab</th><th>Sahi</th></tr></thead><tbody>';
      ST.rounds.forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.mock ? " (mock)" : r.kind === "quick" ? " (chhota)" : "") + "</td><td>" + esc(r.created) + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    return x + "</div>";
  }

  const NOTES = [
    ["Squares aur cubes", "<p><b>Squares:</b> 11²=121, 12²=144, 13²=169, 14²=196, 15²=225, 16²=256, 17²=289, 18²=324, 19²=361, 20²=400. Square kabhi 2, 3, 7, 8 par khatam nahi hota.</p><p><b>Cubes:</b> 1, 8, 27, 64, 125, 216, 343, 512, 729, 1000.</p><p><b>Prime:</b> 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47.</p>"],
    ["Percent aur fraction", "<p>1/2 = 50%, 1/3 = 33.3%, 2/3 = 66.7%, 1/4 = 25%, 3/4 = 75%, 1/5 = 20%, 1/8 = 12.5%, 1/10 = 10%.</p><p>10% = ek zero hata do. 5% = 10% ka adha. Barhat ya kami % = farq / PURANA number x 100.</p>"],
    ["Maths ke formula", "<p><b>Speed</b> = distance / time. km/h se m/s: x 5/18. <b>Average</b> = total / tadaad. <b>SI</b> = P x R x T / 100. <b>Profit %</b> = profit / kharid x 100. <b>Kaam:</b> workers x days = poora kaam. <b>Rectangle:</b> area = l x w, perimeter = 2(l + w). <b>Circle:</b> area = (22/7) r², gher = 2(22/7) r. <b>Triangle:</b> adha x base x height.</p>"],
    ["Series aur coding", "<p>Series: farq, farq ka farq, x2, /2, squares, cubes, prime. Letters: A=1 ... Z=26. Coding: har letter kitne aage ya peeche gaya.</p><p>Rank: doosri taraf se = kul + 1 - position. Din: 7 ke multiple hata do. Clock: ghante ka farq x 30.</p>"],
    ["Syllogism aur rishte", "<p>'All A are B' = A ka dabba B ke andar. 'Some' = kuch. 'All' ko ulta mat karo. Wohi conclusion lo jo PAKKA nikle.</p><p>Maa ka bhai = mamun, maa ki behn = khala, baap ka bhai = chacha, baap ki behn = phuppo. Bhai ka beta = bhatija, behn ka beta = bhanja.</p>"],
    ["English grammar", "<p>since = waqt ka nuqta (since Monday), for = muddat (for 3 hours). Neither / Each / Every / One of ke baad singular verb. did not ke baad pehla form (did not go). police, people, cattle hamesha plural.</p><p><b>Preposition:</b> good at, weak in, interested in, afraid of, proud of, married to, relevant to, angry with (banda). <b>Plural:</b> analysis > analyses, knife > knives, family > families. <b>Passive:</b> was/were + V3 + by.</p>"],
    ["Vocabulary ki trick", "<p>Lafz ka mizaaj dekho (achha, bura, shiddat). Lafz ko jumle mein option se badal kar parho. Shakal ke dhoke se bacho (delirious aur delight alag hain). Opposite wale sawal mein teen options ek jaise matlab ke hon to chautha ulta hota hai.</p>"],
    ["MS Excel formula", "<p>Formula = se shuru. <b>=SUM(A1:A5)</b> jama, <b>=AVERAGE()</b>, <b>=MAX()</b>, <b>=MIN()</b>, <b>=COUNT()</b> sirf numbers, <b>=COUNTA()</b> khali ke ilawa sab, <b>=IF(A1>=50,\"Pass\",\"Fail\")</b>, <b>=SUMIF(range,\"&gt;50\")</b>, <b>=ROUND(x,2)</b>, <b>=UPPER()</b>, <b>=TODAY()</b>, <b>=VLOOKUP(value,table,col,FALSE)</b>. $A$1 absolute (taala). Error: ###### column tang, #DIV/0! zero se bhag, #NAME? naam ghalat.</p>"],
    ["Excel, Word, PowerPoint shortcuts", "<p><b>Sab mein:</b> Ctrl+C copy, V paste, X cut, Z undo, Y redo, A sab chuno, S save, P print, F find, H replace, B bold, I italic, U underline. <b>Excel:</b> F2 edit, Ctrl+; date, Ctrl+Shift+L filter, Ctrl+Home A1 par, Alt+Enter cell mein nayi line, Ctrl+Space column chuno, Shift+Space row chuno. <b>Word:</b> Ctrl+Enter page break, Ctrl+E center, J justify, F7 spelling. <b>PowerPoint:</b> F5 slideshow, Shift+F5 current slide se, Ctrl+M nayi slide, Esc band.</p>"]
  ];
  function viewNotes() {
    return appbar("Yaad rakhne wali cheezein", "Test se pehle ek nazar") + '<div class="stack"><button class="btn ghost" data-go="practice" style="justify-self:start">' + ICON.back + 'Wapas</button><section>' + NOTES.map((n, i) => '<details class="acc"' + (i === 0 ? " open" : "") + "><summary>" + n[0] + '</summary><div class="b">' + n[1] + "</div></details>").join("") + "</section></div>";
  }

  function viewMore() {
    const s = ST.settings, n = Object.keys(D.bank).reduce((a, k) => a + D.bank[k].length, 0) + D.passages.reduce((a, p) => a + p.qs.length, 0);
    const seg = (key, opts) => '<div class="seg" role="group">' + opts.map((o) => '<button data-a="set" data-key="' + key + '" data-val="' + o[0] + '" aria-pressed="' + (String(s[key] || "") === String(o[0])) + '">' + o[1] + "</button>").join("") + "</div>";
    let x = appbar("Aur", "AI, settings, backup aur madad") + '<div class="stack">';
    x += '<section class="card aicard"><h3 style="font-size:1.05rem">' + ICON.spark.replace("<svg", '<svg class="ic"') + " AI (apni free key)</h3><p class=\"small muted\" style=\"margin:4px 0 12px\">AI se aasan tareeka, follow-up sawal, naye sawal aur coach milte hain. Key sirf is browser mein rehti hai, backup mein nahi jati. Sirf sawal ka text AI ko jata hai, zaati maloomat nahi. Public computer par key na daalein.</p>";
    x += '<div class="stack"><div><label class="small muted" for="aiprov">Service</label><select id="aiprov"><option value="gemini"' + (AI.provider === "gemini" ? " selected" : "") + '>Google Gemini (aistudio.google.com/apikey)</option><option value="groq"' + (AI.provider === "groq" ? " selected" : "") + '>Groq (console.groq.com/keys)</option><option value="openrouter"' + (AI.provider === "openrouter" ? " selected" : "") + '>OpenRouter (openrouter.ai/keys)</option></select></div>';
    x += '<div><label class="small muted" for="aikey">API key</label><input id="aikey" type="password" autocomplete="off" placeholder="' + (AI.key ? "Key save hai (naya daalne ke liye likhein)" : "Yahan paste karein") + '"></div><div><label class="small muted" for="aimodel">Model (khali chhodein to default)</label><input id="aimodel" type="text" placeholder="' + esc(AI_DEFAULT[AI.provider]) + '" value="' + esc(AI.model || "") + '"></div></div>';
    x += '<div class="row" style="margin-top:12px"><button class="btn" data-a="aisave">Save</button><button class="btn alt" data-a="aitest">Test karo</button>' + (AI.key ? '<button class="btn ghost" data-a="aiclear">Key hatao</button>' : "") + '</div><p class="small muted" id="aistatus" style="margin-top:8px">' + (AI.key ? "Key save hai. Service: " + esc(AI.provider) + "." : "Abhi key nahi hai.") + "</p></section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Dikhawa aur goal</h3><div class="stack" style="margin-top:12px"><div><div class="small muted" style="margin-bottom:6px">Theme</div>' + seg("theme", [["", "Auto"], ["light", "Roshan"], ["dark", "Andhera"]]) + '</div><div><div class="small muted" style="margin-bottom:6px">Likhai ka size</div>' + seg("fs", [["s", "Chhota"], ["", "Normal"], ["l", "Bada"], ["xl", "Bohat bada"]]) + '</div><div><div class="small muted" style="margin-bottom:6px">Rozana goal (sawal)</div>' + seg("goal", [["15", "15"], ["", "25"], ["40", "40"], ["60", "60"]]) + "</div></div></section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Progress ka backup</h3><p class="small muted" style="margin:4px 0 12px">Aap ka hisaab sirf is phone ya browser mein save hai. Doosre device par jane se pehle backup lein.</p><div class="row"><button class="btn alt" data-a="bkcopy">Text copy karo</button><button class="btn alt" data-a="bkfile">File download</button><button class="btn alt" data-a="bkshow">Text daalo</button><label class="btn alt" style="cursor:pointer">File daalo<input type="file" accept="application/json,.json" id="bkfile" class="sr"></label></div><div id="bk" style="margin-top:12px"></div><hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><button class="btn soft" data-a="chat">Chat wala progress daalo (81 sawal)</button></section>';
    x += '<section class="card"><h3 style="font-size:1.05rem">Phone par app ki tarah</h3><p class="small muted" style="margin:4px 0 12px">Android Chrome: neeche wala button ya menu mein "Install app". iPhone Safari: Share, phir "Add to Home Screen".</p><button class="btn soft" data-a="install"' + (installEvt ? "" : " disabled") + ">App install karo</button></section>";
    x += '<section><details class="acc"><summary>Kaise chalayein?</summary><div class="b"><ol class="steps"><li>Home par <b>Naya round</b> dabayein.</li><li>Jawab chunein, foran ✅ ya ❌ aur aasan tareeka dikhega.</li><li><b>AI se samjho</b> dabayein, to AI aur aasan karke samjhayega (key chahiye).</li><li>Asal test ki tarah practice ke liye <b>Mock test</b> chunein.</li></ol></div></details>';
    x += '<details class="acc"><summary>AI ki free key kaise banayein?</summary><div class="b"><ol class="steps"><li>Google account se <b>aistudio.google.com/apikey</b> kholein aur "Create API key" dabayein (muft).</li><li>Key copy karke yahan paste karein, Service "Google Gemini" rakhein, Save aur Test dabayein.</li><li>Gemini na chale to <b>console.groq.com/keys</b> ya <b>openrouter.ai/keys</b> se bhi muft key mil jati hai.</li></ol></div></details>';
    x += '<details class="acc"><summary>Mera progress kaise bachay?</summary><div class="b"><p>Har jawab ke baad apne aap save hota hai. Browser data saaf karne ya naya phone lene se pehle <b>Text copy</b> ya <b>File download</b> se backup le lein. Naye device par <b>Text daalo</b> ya <b>File daalo</b> se wapas aa jayega.</p></div></details>';
    x += '<details class="acc"><summary>Sawal kahan se aate hain?</summary><div class="b"><p>Ye official NTS paper nahi hain. ' + n + ' sawal free websites (TestPointPK, studyandexam.com) se hain, aur Model Paper 2 ke sawal maine khud likhe hain. AI ke banaye sawal alag se nishan wale hain. Jawab ghalat ho sakte hain, shak ho to <b>Shak hai</b> dabayein. Naye sawal har 6 ghante baad khud aate hain. Aakhri update: ' + esc(D.updated || "-") + ".</p></div></details></section></div>";
    return x;
  }

  /* ----- learn-mode quiz ----- */
  const ansOf = (i) => (CUR.round ? CUR.round.ans[i] : (CUR.answers[i] === undefined ? null : CUR.answers[i]));
  function viewQuiz() {
    const id = CUR.items[CUR.i], q = BYID[id];
    if (!q) { if (CUR.i < CUR.items.length - 1) { CUR.i++; return viewQuiz(); } return viewDone(); }
    const a = ansOf(CUR.i), n = CUR.items.length, locked = a !== null && a !== undefined;
    const answered = CUR.items.filter((z, i) => { const v = ansOf(i); return v !== null && v !== undefined; }).length;
    let x = '<div class="qbar"><div class="r"><button class="iconbtn" data-go="home" aria-label="Home par jao">' + ICON.x + '</button><div class="t"><b>Sawal ' + (CUR.i + 1) + " / " + n + '</b><span class="pill">' + SEC[q.sec] + '</span></div></div><div class="progress"><i style="width:' + answered / n * 100 + '%"></i></div></div>';
    x += qBody(q, a, locked);
    if (locked) {
      const right = a === q.a, skip = a === -1, dq = ST.doubt.indexOf(q.id) >= 0;
      x += '<div class="verdict ' + (skip ? "skip" : right ? "right" : "wrong") + '" id="verdict" role="status"><span class="em">' + (skip ? "⏭️" : right ? "✅" : "❌") + "</span><div>" + (skip ? "Skip kiya" : right ? "Sahi!" : "Ghalat") + "<small>" + (right ? "Jawab" : "Sahi jawab") + ": (" + L[q.a] + ") " + esc(q.o[q.a]) + "</small></div></div>";
      x += '<div class="explain">';
      if (q.e) x += '<div class="tip"><h4>Aasan tareeka (pen aur page)</h4><p>' + esc(q.e) + "</p></div>";
      if (!right || !q.e) x += '<div class="tip"><h4>' + (right ? "Tareeka" : "Pen aur page se tareeka, calculator nahi") + "</h4><p>" + esc(tipFor(q)) + "</p></div>";
      if (q.x) x += '<details class="note-d"><summary>' + (q.s && /^AI/.test(q.s) ? "AI ka hal" : "Website ka note") + "</summary><div>" + esc(q.x) + "</div></details>";
      x += '<div class="row"><button class="btn soft" data-a="aiexplain">' + ICON.spark + "AI se samjho</button><button class=\"linkbtn\" data-a=\"doubt\">" + (dq ? "Shak ka nishan hatao" : "Shak hai, jawab ghalat lagta hai") + '</button></div><div id="aibox" class="stack">' + aiBoxHtml(id) + "</div></div>";
    }
    x += '</div></div><div class="actionbar"><div class="in">';
    x += locked ? '<button class="btn" data-a="next" id="nextbtn">' + (CUR.i === n - 1 ? "Result dekho" : "Agla sawal") + " " + ICON.arrow + "</button>" : '<button class="btn alt" data-a="skip">Skip</button><button class="btn" disabled>Jawab chunein</button>';
    return x + "</div></div>";
  }
  function qBody(q, a, locked, mock) {
    const prev = CUR.i > 0 && BYID[CUR.items[CUR.i - 1]], first = q.p && !(prev && prev.pid === q.pid);
    let x = '<div class="qlayout' + (q.p ? " has-passage" : "") + '">';
    if (q.p) x += '<details class="passage"' + (first || innerWidth >= 900 ? " open" : "") + "><summary>" + esc(q.p.label) + '</summary><div class="txt">' + q.p.text.split(/\n+/).map((t) => "<p>" + esc(t) + "</p>").join("") + "</div></details>";
    x += '<div class="qcard"><div class="qmeta">' + (q.s ? '<span class="src">' + esc(q.s) + "</span>" : "") + "</div>";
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
    if (k !== -1) { srsUpdate(q, k === q.a); recordTime(q, Date.now() - (CUR.t0 || Date.now())); }
    save();
    if (navigator.vibrate && k !== -1) try { navigator.vibrate(k === q.a ? 15 : [30, 40, 30]); } catch (e) {}
    draw();
    const v = document.getElementById("verdict"); if (v) v.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function next() { if (CUR.i >= CUR.items.length - 1) return finish(); CUR.i++; CUR.t0 = Date.now(); draw(); window.scrollTo(0, 0); }
  function finish() { if (CUR.round) { CUR.round.idx = CUR.items.length; save(); } CUR.done = true; location.hash = "#/done"; draw(); }

  /* ----- mock exam ----- */
  function startMock() {
    const r = newRound("full"); r.mock = { t0: Date.now(), limit: 90 * 60 }; r.cur = 0; r.flags = {}; save();
    openMock(r);
  }
  function openMock(r) {
    CUR = { items: r.items, i: r.cur || 0, round: r, mode: "mock", done: false, title: "Mock test", confirm: false };
    location.hash !== "#/quiz" ? (location.hash = "#/quiz") : draw(); startTimer();
  }
  const mockLeft = () => CUR.round.mock.limit - (Date.now() - CUR.round.mock.t0) / 1000;
  function startTimer() { clearInterval(timerId); timerId = setInterval(() => { if (!CUR || CUR.mode !== "mock" || CUR.done) return clearInterval(timerId); const l = mockLeft(), el = document.getElementById("mtimer"); if (el) { el.textContent = fmt(l); el.classList.toggle("low", l < 300); } if (l <= 0) mockSubmit(true); }, 1000); }
  function viewMock() {
    const r = CUR.round, id = CUR.items[CUR.i], q = BYID[id], n = CUR.items.length, a = r.ans[CUR.i], answered = r.ans.filter((v) => v !== null).length;
    if (!q) { if (CUR.i < n - 1) { CUR.i++; return viewMock(); } return '<p class="empty"><b>Sawal nahi mila</b>Home par jakar dobara shuru karein.</p>'; }
    let x = '<div class="qbar"><div class="r"><button class="iconbtn" data-go="home" aria-label="Home par jao (test jaari rahega)">' + ICON.x + '</button><div class="t"><b>Sawal ' + (CUR.i + 1) + " / " + n + '</b><span class="pill">' + SEC_SHORT[q.sec] + '</span><span class="timer" id="mtimer">' + fmt(mockLeft()) + "</span></div></div><div class=\"progress\"><i style=\"width:" + answered / n * 100 + '%"></i></div></div>';
    x += qBody(q, a === null ? undefined : a, false, true) + "</div></div>";
    x += '<details class="jump"><summary>Sawalon ki list (' + answered + " / " + n + " jawab diye)</summary><div class=\"cells\">" + CUR.items.map((z, i) => '<button class="cell' + (r.ans[i] !== null ? " ans" : "") + (r.flags[i] ? " flag" : "") + (i === CUR.i ? " cur" : "") + '" data-a="mgo" data-i="' + i + '" aria-label="Sawal ' + (i + 1) + '">' + (i + 1) + "</button>").join("") + "</div></details>";
    x += '<div class="actionbar"><div class="in"><button class="btn alt" data-a="mnav" data-d="-1"' + (CUR.i === 0 ? " disabled" : "") + ' aria-label="Pichla">' + ICON.back + '</button><button class="btn alt" data-a="mflag" aria-label="Nishan">' + ICON.flag + (r.flags[CUR.i] ? " Hatao" : "") + "</button>";
    x += CUR.i === n - 1 ? '<button class="btn" data-a="msubmit">' + (CUR.confirm ? "Pakka? Submit karo (" + (n - answered) + " baaqi)" : "Submit") + "</button>" : '<button class="btn" data-a="mnav" data-d="1">Agla ' + ICON.arrow + "</button>";
    return x + "</div></div>";
  }
  function mockChoose(k) { const r = CUR.round, q = BYID[CUR.items[CUR.i]]; if (k === -1 || k >= q.o.length) return; r.ans[CUR.i] = r.ans[CUR.i] === k ? null : k; r.cur = CUR.i; save(); draw(); }
  function mockSubmit(force) {
    const r = CUR.round, n = r.items.length;
    if (!force && !CUR.confirm) { CUR.confirm = true; draw(); return; }
    r.ans = r.ans.map((v, i) => (v === null ? -1 : v));
    r.idx = n; r.mock.used = Math.min(r.mock.limit, Math.round((Date.now() - r.mock.t0) / 1000));
    r.items.forEach((id, i) => { const q = BYID[id]; if (q && r.ans[i] !== -1) srsUpdate(q, r.ans[i] === q.a); });
    ST.log[today()] = (ST.log[today()] || 0) + r.ans.filter((v) => v !== -1).length;
    save(); clearInterval(timerId); CUR.done = true; location.hash = "#/done"; draw();
  }

  function viewDone() {
    const r = CUR.round ? [CUR.round] : [{ items: CUR.items, ans: CUR.items.map((z, i) => ansOf(i)) }];
    const t = tally(r);
    let x = appbar("Natija", CUR.title) + '<div class="stack">' + resultBlock(t);
    if (CUR.round && CUR.round.mock && CUR.round.mock.used != null) x += '<section class="card"><b>Waqt:</b> ' + fmt(CUR.round.mock.used) + " / 90:00 istemal hua.</section>";
    if (CUR.round) { const o = tally(ST.rounds); x += '<section class="card"><h3 style="font-size:1.05rem">Overall (pehle sawal se ab tak)</h3><div class="counts" style="margin-top:10px"><div class="g"><span>✅ Sahi</span><b>' + o.c + '</b></div><div class="b"><span>❌ Ghalat</span><b>' + o.w + '</b></div><div class="s"><span>⏭️ Skip</span><b>' + o.s + "</b></div></div></section>"; }
    x += '<div class="grid2"><button class="btn block" data-a="newround" data-kind="full">Naya round (100)</button><button class="btn alt block" data-a="mist">Ghalat sawal dobara</button></div>';
    let rev = "";
    r[0].items.forEach((id, i) => {
      const q = BYID[id], a = r[0].ans[i]; if (!q || a === null || a === undefined || a === q.a) return;
      rev += '<details class="rev"><summary><span class="small muted">Sawal ' + (i + 1) + " &middot; " + SEC_SHORT[q.sec] + '</span><span class="q">' + esc(q.q) + '</span></summary><div class="body"><div>' + (a === -1 ? "⏭️ Chhoda" : "❌ Aap ne: (" + L[a] + ") " + esc(q.o[a])) + "</div><div>✅ Sahi: <b>(" + L[q.a] + ") " + esc(q.o[q.a]) + '</b></div><div class="tip"><p>' + esc(q.e || tipFor(q)) + "</p></div></div></details>";
    });
    return x + '<h2 class="h-sec">Ghalat aur chhute hue sawal</h2>' + (rev || '<div class="card empty"><b>Koi ghalti nahi!</b>Sab sawal sahi hue.</div>') + "</div>";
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

  /* ---------- backup ---------- */
  const exportText = () => JSON.stringify({ rounds: ST.rounds, doubt: ST.doubt, log: ST.log, settings: ST.settings, srs: ST.srs, custom: ST.custom, time: ST.time, coach: ST.coach });
  function importText(txt) {
    const o = JSON.parse(txt); if (!o || !Array.isArray(o.rounds)) throw new Error("bad");
    ST.rounds = o.rounds; ST.doubt = o.doubt || []; ST.log = o.log || {}; ST.settings = o.settings || ST.settings; ST.srs = o.srs || {}; ST.custom = o.custom || {}; ST.time = o.time || {}; ST.coach = o.coach; ST.srsSeeded = 1;
    indexAll(); save(); applySettings();
  }
  function importChat() {
    const o = window.MIS_CHAT_PROGRESS; if (!o) return toast("Chat progress ki file nahi mili");
    const r0 = o.rounds[0], sig = r0.created + "|" + r0.items.length;
    if (ST.rounds.some((r) => r.created + "|" + r.items.length === sig)) return toast("Ye chat progress pehle se daala hua hai");
    const r = JSON.parse(JSON.stringify(r0)); r.n = ST.rounds.length + 1; adoptSnaps(r); ST.rounds.push(r);
    r.items.forEach((id, i) => { const q = BYID[id]; if (q && r.ans[i] !== null && r.ans[i] !== undefined && r.ans[i] !== -1 && r.ans[i] !== q.a) ST.srs[id] = { box: 0, due: today() }; });
    save(); toast("Chat ka progress aa gaya: Round " + r.n); go("home");
  }
  function copyText(txt) {
    const fb = () => { document.getElementById("bk").innerHTML = '<textarea id="bkt" readonly></textarea>'; const ta = document.getElementById("bkt"); ta.value = txt; ta.select(); toast("Text chuna hua hai, copy kar lein"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast("Backup copy ho gaya. Kahin save kar lein."), fb); else fb();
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
      case "newround": { const cr = currentRound(); if (cr && b.getAttribute("data-confirm") !== "1") { b.setAttribute("data-confirm", "1"); b.textContent = "Round " + cr.n + " adhoora hai. Phir dabao to naya shuru"; return; } const r = newRound(b.getAttribute("data-kind") || "full"); startQuiz(r.items, { round: r, title: "Round " + r.n }); break; }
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
      case "mist": { const w = wrongIds(); if (w.length) startQuiz(shuffle(w), { title: "Ghalat sawal" }); break; }
      case "doubts": { const d = ST.doubt.filter((id) => BYID[id]); if (d.length) startQuiz(shuffle(d), { title: "Shak wale sawal" }); break; }
      case "skip": choose(-1); break;
      case "next": next(); break;
      case "doubt": { const id = CUR.items[CUR.i], k = ST.doubt.indexOf(id); if (k >= 0) ST.doubt.splice(k, 1); else ST.doubt.push(id); save(); draw(); break; }
      case "aiexplain": aiExplain(); break;
      case "aiask": aiAsk(); break;
      case "aicount": ST.settings.aicount = +b.getAttribute("data-n"); save(); draw(); break;
      case "aigen": { const t = (document.getElementById("aitopic") || {}).value || ""; aiGenerate(ST.settings.psec || "ana", ST.settings.aicount || 5, t.trim()); break; }
      case "coach": aiCoach(); break;
      case "aisave": { const k = document.getElementById("aikey").value.trim(); AI.provider = document.getElementById("aiprov").value; AI.model = document.getElementById("aimodel").value.trim(); if (k) AI.key = k; saveAI(); toast("AI settings save ho gayi"); draw(); break; }
      case "aiclear": AI.key = ""; saveAI(); toast("Key hata di gayi"); draw(); break;
      case "aitest": {
        const k = document.getElementById("aikey").value.trim(), st = document.getElementById("aistatus");
        AI.provider = document.getElementById("aiprov").value; AI.model = document.getElementById("aimodel").value.trim(); if (k) AI.key = k; saveAI();
        st.textContent = "Test ho raha hai..."; try { const r = await callAI("Sirf ek chhota jumla Roman Urdu mein do.", [{ role: "user", content: "Salam kaho." }], 60); st.textContent = "Chal raha hai. AI ne kaha: " + r.replace(/\*\*/g, "").slice(0, 80); } catch (er) { st.textContent = aiError(er); } break;
      }
      case "bkcopy": copyText(exportText()); break;
      case "bkfile": { const blob = new Blob([exportText()], { type: "application/json" }), u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = "mis-quiz-backup-" + today() + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast("Backup file download ho rahi hai"); break; }
      case "bkshow": document.getElementById("bk").innerHTML = '<p class="small muted">Backup ka text yahan paste karein, phir Daalo dabayein.</p><textarea id="bkt"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-a="bkgo">Daalo</button></div>'; break;
      case "bkgo": try { importText(document.getElementById("bkt").value); toast("Backup wapas aa gaya"); go("home"); } catch (er) { toast("Ye backup sahi nahi laga"); } break;
      case "chat": importChat(); break;
      case "install": if (installEvt) { installEvt.prompt(); installEvt = null; } break;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "aiprov") { const m = document.getElementById("aimodel"); if (m) m.placeholder = AI_DEFAULT[e.target.value]; return; }
    if (e.target.id !== "bkfile" || !e.target.files[0]) return;
    const fr = new FileReader(); fr.onload = () => { try { importText(fr.result); toast("Backup wapas aa gaya"); go("home"); } catch (er) { toast("Ye file sahi nahi lagi"); } }; fr.readAsText(e.target.files[0]);
  });
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement || {}).tagName;
    if (e.key === "Enter" && document.activeElement && document.activeElement.id === "aiq") { e.preventDefault(); return aiAsk(); }
    if (!CUR || CUR.done || route() !== "quiz" || e.ctrlKey || e.metaKey || e.altKey || tag === "TEXTAREA" || tag === "INPUT") return;
    const k = e.key.toLowerCase();
    if (CUR.mode === "mock") { if (k.length === 1 && "abcd".indexOf(k) >= 0) choose(k.charCodeAt(0) - 97); else if (k === "arrowright" && CUR.i < CUR.items.length - 1) { CUR.i++; CUR.round.cur = CUR.i; draw(); } else if (k === "arrowleft" && CUR.i > 0) { CUR.i--; CUR.round.cur = CUR.i; draw(); } return; }
    const a = ansOf(CUR.i), locked = a !== null && a !== undefined;
    if (!locked && k.length === 1 && "abcd".indexOf(k) >= 0) choose(k.charCodeAt(0) - 97);
    else if (!locked && k === "s") choose(-1);
    else if (locked && (k === "enter" || k === "n" || k === "arrowright")) next();
  });
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (route() === "more") draw(); });
  const mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", () => applySettings());

  /* ---------- boot ---------- */
  if (!D || !D.bank) { root.innerHTML = '<p class="empty"><b>Sawalon ki file nahi mili</b>data/questions.js dobara upload karein.</p>'; return; }
  initState(); draw();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
