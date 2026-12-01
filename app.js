/* MIS Officer Practice Test - app logic.
   Data comes from data/questions.js (window.MIS_QUESTIONS). Progress lives in localStorage ("mis.state"). */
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
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>'
  };
  const D = window.MIS_QUESTIONS;
  const root = document.getElementById("app");
  const tabbar = document.getElementById("tabbar");
  let BYID = {}, ST = null, CUR = null, installEvt = null, toastT = null, lastRoute = null;

  /* ---------- tiny helpers ---------- */
  const h = (s) => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0; return x.toString(16); };
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = () => { try { localStorage.setItem("mis.state", JSON.stringify(ST)); } catch (e) {} };
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* ---------- easy methods (pen and paper, no calculator) ---------- */
  const TIPS = [
    [/next number|series|sequence|wrong term/i, /\d\s*,\s*\d/, "Series: pehle numbers ke beech ka FARQ likho (+ ya -). Barabar na ho to farq ka farq dekho, ya guna/bhag (x2, /2), squares (4, 9, 16, 25), cubes (8, 27, 64, 125), prime numbers (2, 3, 5, 7, 11, 13)."],
    [/%|percent/i, null, "Percent: 10% = ek zero hata do. 5% = 10% ka adha. 20% = 10% ka double. 25% = chauthai. Barhat ya kami % = (farq / PURANA number) x 100."],
    [/average|mean/i, null, "Average: total = average x tadaad. Barabar gap wale numbers ka average beech mein hota hai. Ek number badle to total ka farq dekho, phir naye total ko divide karo."],
    [/ratio|proportion|:\s*\d+\s*::/i, null, "Ratio: hisse jama karo, kul ko us se divide karo, phir chahiye hissa se multiply. Proportion mein cross-multiply (a:b = c:d to a x d = b x c)."],
    [/profit|loss|cost price|selling price|discount|marked/i, null, "Profit ya loss %: (profit ya loss / KHARID ki qeemat) x 100. Discount % marked price par lagta hai."],
    [/km\/h|speed|train|distance/i, null, "Speed: distance = speed x time. km/h se m/s: x 5/18. Do cheezein ulti taraf = speeds jama, ek hi taraf = farq."],
    [/workers|days to|complete a job|can finish|can do a/i, null, "Kaam: poora kaam = workers x days. Naye workers se divide karo. Alag alag din hon to dino ka LCM lo, har banda roz kitna karta hai, jama karo."],
    [/simple interest|interest/i, null, "Simple interest: 1% nikalo, phir rate aur saal se multiply. SI = P x R x T / 100."],
    [/years old|\bage\b|ages/i, null, "Umar ke sawal: ek insaan ki umar x maano, doosre ki x ke zariye likho, phir equation hal karo. Options daal kar bhi check kar sakte ho."],
    [/code|coded|written as/i, null, "Coding: lafz aur code ke har letter ka muqabla karo (kitne aage ya peeche gaye). Wahi qaida naye lafz par lagao. A=1, B=2 ... Z=26 likh lo."],
    [/brother|sister|mother|father|uncle|aunt|nephew|niece|cousin|\bson\b|daughter|grand/i, null, "Rishte: jumla chhota karo ('meri ammi = aap ki behn'). Phir poochho: mere maa ya baap ka bhai ya behn kaun? Maa ka bhai = mamun, maa ki behn = khala, baap ka bhai = chacha, baap ki behn = phuppo."],
    [/north|south|east|west|turns|walks|direction/i, null, "Direction: kagaz par plus (+) banao: upar North, neeche South, daayen East, baayen West. Har chaal ko tir se likho. Left turn = ulti ghadi ki taraf 90 degrees."],
    [/all .* are|some .* are|no .* is|no .* are|conclusion|statements?:/i, null, "Syllogism: dabbe (circles) banao. 'All A are B' = A ka dabba B ke andar. 'Some' = kuch hissa mila hua. 'All' ko ulta mat karo. Wohi conclusion lo jo statements se PAKKA nikle."],
    [/from the (top|bottom|left|right)|rank|position|row of|stand in a line/i, null, "Position: doosri taraf se position = kul + 1 - position. Do taraf se position di ho to kul = upar wali + neeche wali - 1."],
    [/what day|day of the week|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i, null, "Din: 7 ke multiple hata do (7 din = ek hafta). Jo bachay wo din aage barho."],
    [/clock|hands of|o'clock/i, null, "Clock: ghante ka farq x 30 degrees. 3:00 = 90, 6:00 = 180. Minute wale waqt mein har minute ke 6 degrees, aur ghante ki sui 0.5 degree chalti hai."],
    [/odd one|different from|does not belong|odd man/i, null, "Odd one out: numbers mein even/odd, prime, square, cube, multiple check karo. Lafzon mein category dekho (fruit, parinda, device). Jo 3 par lage aur 1 par na lage wohi jawab."],
    [/analogy|::/i, null, "Analogy: pehli jodi ka rishta ek jumle mein likho ('X se Y kiya jata hai'), phir wahi jumla har option mein lagao."],
    [/synonym|closest in meaning|antonym|opposite in meaning|opposite/i, null, "Lafz ka matlab: lafz ko jumle mein option se badal kar dekho. Mizaaj (achha, bura, shiddat) milao. Shakal ke dhoke se bacho."],
    [/excel|formula|worksheet|vlookup|pivot|sum\(|=\s*[a-z]+\(/i, null, "Excel: formula = se shuru. A1:A5 = A1 se A5 tak. SUM jama, AVERAGE average, MAX/MIN bada/chhota, COUNT sirf numbers, COUNTA khali ke ilawa sab, IF(shart, sahi, ghalat). $ taala hai (absolute)."],
    [/since|preposition|_{2,}|blank/i, null, "Grammar: blank ke aas paas dekho. since = waqt ka nuqta, for = muddat. Neither/Each/Every ke baad singular verb. did not ke baad pehla form. Option ko jumle mein daal kar parho."],
    [/passage|according to|author|writer/i, null, "Passage: pehle sawal parho, phir passage mein keyword dhoondo aur usi jumle ko dobara parho. 'NOT' wale sawal mein har option ko passage se milao."]
  ];
  function tipFor(q) {
    const txt = q.q + " " + q.o.join(" ");
    for (const t of TIPS) if (t[0].test(txt) && (!t[1] || t[1].test(txt))) return t[2];
    return "Hisaab ho to chhote numbers pen se likho. Ya 4 options mein se darmiyane wale ko daal kar check karo. Jawab pakka na ho to jo options pakke ghalat hain unhein pehle kaat do.";
  }

  /* ---------- data and state ---------- */
  function buildIndex() {
    BYID = {};
    Object.keys(D.bank).forEach((sec) => D.bank[sec].forEach((q) => { q.sec = sec; q.id = h(sec + "|" + q.q + "|" + q.o.join("/")); BYID[q.id] = q; }));
    D.passages.forEach((p) => p.qs.forEach((q) => { q.sec = "passage"; q.pid = p.id; q.id = h(p.id + "|" + q.q + "|" + q.o.join("/")); q.p = p; BYID[q.id] = q; }));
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
    ST.rounds.forEach(adoptSnaps);
    applySettings();
  }
  function applySettings() {
    const r = document.documentElement, s = ST.settings;
    if (s.theme === "light" || s.theme === "dark") r.setAttribute("data-theme", s.theme); else r.removeAttribute("data-theme");
    if (s.fs) r.setAttribute("data-fs", s.fs); else r.removeAttribute("data-fs");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", (s.theme === "dark" || (s.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) ? "#0b1318" : "#0a7a73");
  }
  const usedIds = () => { const u = {}; ST.rounds.forEach((r) => r.items.forEach((id) => { u[id] = 1; })); return u; };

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
  const currentRound = () => { const r = ST.rounds[ST.rounds.length - 1]; return r && r.idx < r.items.length ? r : null; };

  function tally(rounds) {
    const t = { c: 0, w: 0, s: 0, per: {} };
    rounds.forEach((r) => r.items.forEach((id, i) => {
      const a = r.ans[i]; if (a === null || a === undefined) return;
      const q = BYID[id]; if (!q) return;
      const p = t.per[q.sec] || (t.per[q.sec] = { c: 0, w: 0, s: 0 });
      if (a === -1) { t.s++; p.s++; } else if (a === q.a) { t.c++; p.c++; } else { t.w++; p.w++; }
    }));
    t.n = t.c + t.w + t.s;
    return t;
  }
  function mastery() {
    const t = tally(ST.rounds);
    return FULL.map(([k]) => { const p = t.per[k] || { c: 0, w: 0, s: 0 }, n = p.c + p.w + p.s; return { k, n, p, pct: n ? Math.round(p.c / n * 100) : null }; });
  }
  function wrongIds() {
    const w = {};
    ST.rounds.forEach((r) => r.items.forEach((id, i) => { const a = r.ans[i], q = BYID[id]; if (q && a !== null && a !== undefined) { if (a !== q.a) w[id] = 1; else delete w[id]; } }));
    return Object.keys(w).filter((id) => BYID[id]);
  }
  function streak() {
    let n = 0; const d = new Date();
    const key = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
    if (!ST.log[key(d)]) d.setDate(d.getDate() - 1);
    while (ST.log[key(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const daysLeft = () => { const n = new Date(); n.setHours(0, 0, 0, 0); return Math.max(0, Math.round((TEST_DATE - n) / 86400000)); };

  /* ---------- small view parts ---------- */
  function ring(pct, label) {
    const C = 2 * Math.PI * 60, off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<div class="ring" role="img" aria-label="' + pct + ' percent"><svg viewBox="0 0 150 150"><circle class="bg" cx="75" cy="75" r="60"/><circle class="fg" cx="75" cy="75" r="60" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><div class="c"><div><b>' + pct + '%</b><span>' + esc(label) + "</span></div></div></div>";
  }
  function barOf(p) {
    const n = p.c + p.w + p.s || 1;
    return '<div class="bar"><i class="g" style="width:' + p.c / n * 100 + '%"></i><i class="b" style="width:' + p.w / n * 100 + '%"></i><i class="s" style="width:' + p.s / n * 100 + '%"></i></div>';
  }
  function secRows(t, clickable) {
    return FULL.map(([k]) => {
      const p = t.per[k]; if (!p) return "";
      const n = p.c + p.w + p.s, pct = Math.round(p.c / n * 100);
      const tag = clickable ? "button" : "div";
      return "<" + tag + ' class="mrow"' + (clickable ? ' data-a="prac" data-sec="' + k + '"' : "") + "><b>" + SEC[k] + '</b><span class="pct">' + pct + '% <span class="muted small">(' + p.c + "/" + n + ")</span></span>" + barOf(p) + "</" + tag + ">";
    }).join("");
  }
  function weakText(t) {
    const rows = FULL.map(([k]) => { const p = t.per[k]; return p ? { k, n: p.c + p.w + p.s, pct: p.c / (p.c + p.w + p.s) } : null; }).filter((r) => r && r.n >= 5).sort((a, b) => a.pct - b.pct);
    if (!rows.length) return "";
    const w = rows[0], b = rows[rows.length - 1];
    return w.pct < 0.7 ? "Sab se kamzor: <b>" + SEC[w.k] + "</b> (" + Math.round(w.pct * 100) + "%). Is ki practice karein." + (b.k !== w.k ? " Sab se mazboot: " + SEC_SHORT[b.k] + " (" + Math.round(b.pct * 100) + "%)." : "") : "Sab sections achhe hain. Sab se mazboot: <b>" + SEC[b.k] + "</b>.";
  }
  const tabs = [["home", "Home", ICON.home], ["practice", "Practice", ICON.practice], ["stats", "Result", ICON.stats], ["more", "Aur", ICON.more]];
  function renderTabs(active) {
    tabbar.innerHTML = tabs.map((t) => '<button class="tab" data-go="' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : "") + ">" + t[2] + "<span>" + t[1] + "</span></button>").join("");
  }
  function appbar(title, sub) {
    return '<div class="appbar"><div class="logo"><i>MIS</i><div>' + esc(title) + (sub ? "<small>" + esc(sub) + "</small>" : "") + '</div></div><button class="iconbtn" data-a="theme" aria-label="Theme badlo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button></div>';
  }

  /* ---------- views ---------- */
  function viewHome() {
    const cr = currentRound(), t = tally(ST.rounds), dl = daysLeft();
    const pct = cr ? Math.round(cr.idx / cr.items.length * 100) : 0;
    let x = appbar("MIS Officer Test", "NTS tayyari, 5 December 2026") + '<div class="stack">';
    x += '<section class="hero"><div class="days"><b>' + dl + '</b><span>din baaqi</span></div>';
    x += cr ? "<p>Round " + cr.n + (cr.kind === "quick" ? " (chhota)" : "") + ": " + cr.idx + " / " + cr.items.length + " sawal ho chuke</p>" : "<p>Aaj ka round shuru karein. Har sawal ke baad foran jawab aur aasan tareeka milta hai.</p>";
    x += '<div class="meter"><span style="width:' + pct + '%"></span></div>';
    x += '<div class="row">';
    x += cr ? '<button class="btn" data-a="resume">' + ICON.play + "Jaari rakho (Q" + (cr.idx + 1) + ")</button>" : '<button class="btn" data-a="newround" data-kind="full">' + ICON.play + "Naya round (100 sawal)</button>";
    x += cr ? "" : '<button class="btn alt" data-a="newround" data-kind="quick">Chhota round (30)</button>';
    x += "</div></section>";
    if (!ST.rounds.length) {
      x += '<section class="card welcome"><h3>Pehli baar? 3 qadam</h3><ol class="steps" style="margin-top:8px"><li>Upar <b>Naya round</b> dabayein.</li><li>Jawab <b>A, B, C ya D</b> dabayein. Foran ✅ ya ❌ dikhega.</li><li>Neeche <b>Agla sawal</b> dabayein. Sab sawal poore hone par result milega.</li></ol><p class="small muted" style="margin-top:8px">Chat ka purana hisaab chahiye to <b>Aur</b> tab mein "Chat wala progress daalo" dabayein.</p></section>';
    }
    x += '<div class="stats3"><div class="card stat"><b>' + (t.n ? Math.round(t.c / t.n * 100) : 0) + '%</b><span>sahi jawab</span></div><div class="card stat"><b>' + t.n + '</b><span>sawal kiye</span></div><div class="card stat"><b>' + streak() + '</b><span>din ka silsila</span></div></div>';
    const m = mastery().slice().sort((a, b) => (a.pct === null) - (b.pct === null) || a.pct - b.pct);
    x += '<section class="card"><h3 style="font-size:1.05rem">Sections ka haal</h3><p class="small muted" style="margin:2px 0 4px">Kisi par dabayein, us ki practice shuru ho jayegi.</p>';
    x += t.n ? m.map((r) => { const p = r.p, n = r.n; return '<button class="mrow" data-a="prac" data-sec="' + r.k + '"><b>' + SEC[r.k] + (r.pct !== null && r.pct < 60 && n >= 5 ? ' <span class="pill bad">Kamzor</span>' : "") + '</b><span class="pct">' + (r.pct === null ? "-" : r.pct + "%") + "</span>" + (n ? barOf(p) : '<div class="bar"></div>') + "</button>"; }).join("") : '<div class="empty"><b>Abhi koi hisaab nahi</b>Pehla round karein, phir yahan har section ka score aayega.</div>';
    x += "</section>";
    const wn = wrongIds().length;
    x += '<div class="grid2"><button class="btn alt block" data-a="mist"' + (wn ? "" : " disabled") + ">Ghalat sawal dobara (" + wn + ")</button><button class=\"btn alt block\" data-go=\"stats\">Total result dekho</button></div>";
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">Rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Jawab</th><th>Sahi</th></tr></thead><tbody>';
      ST.rounds.slice().reverse().slice(0, 6).forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.kind === "quick" ? " (chhota)" : "") + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    x += "</div>";
    return x;
  }

  function viewPractice() {
    const s = ST.settings.psec || "ana", wn = wrongIds().length, dn = ST.doubt.filter((id) => BYID[id]).length;
    let x = appbar("Practice", "Round mein nahi ginti, bas seekhne ke liye") + '<div class="stack">';
    x += '<section class="card"><h3 style="font-size:1.05rem">Section chunein</h3><div class="row" style="margin-top:12px" id="pchips">';
    FULL.forEach(([k]) => { x += '<button class="chip' + (k === s ? " on" : "") + '" data-a="psec" data-sec="' + k + '">' + SEC[k] + "</button>"; });
    x += '</div><p class="small muted" style="margin:12px 0">' + (s === "passage" ? "Ek poora passage (9 ya 10 sawal) aayega." : "Is section ke " + D.bank[s].length + " sawal bank mein hain. 20 sawal ek baar mein aayenge.") + '</p><button class="btn block" data-a="prac" data-sec="' + s + '">' + ICON.play + SEC[s] + " practice shuru karo</button></section>";
    x += '<div class="grid2"><section class="card"><h3 style="font-size:1.02rem">Ghalat sawal</h3><p class="small muted" style="margin:4px 0 12px">Jo pehle ghalat hue, unhein dobara karein.</p><button class="btn soft block" data-a="mist"' + (wn ? "" : " disabled") + ">" + wn + " sawal karo</button></section>";
    x += '<section class="card"><h3 style="font-size:1.02rem">Shak wale sawal</h3><p class="small muted" style="margin:4px 0 12px">Jin ka jawab aap ko ghalat laga.</p><button class="btn soft block" data-a="doubts"' + (dn ? "" : " disabled") + ">" + dn + " sawal dekho</button></section></div></div>";
    return x;
  }

  function resultBlock(t, title, sub, rounds) {
    const pct = t.n ? Math.round(t.c / t.n * 100) : 0;
    let x = '<section class="card"><div class="resulthead">' + ring(pct, t.c + " / " + t.n) + '<div class="counts"><div class="g"><span>✅ Sahi</span><b>' + t.c + '</b></div><div class="b"><span>❌ Ghalat</span><b>' + t.w + '</b></div><div class="s"><span>⏭️ Skip</span><b>' + t.s + "</b></div></div></div>";
    const w = weakText(t); if (w) x += '<p style="margin-top:14px">' + w + "</p>";
    x += "</section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Section ke hisaab se</h3>' + (t.n ? secRows(t, true) : '<div class="empty"><b>Abhi koi jawab nahi</b>Round shuru karein.</div>') + "</section>";
    return x;
  }
  function viewStats() {
    const t = tally(ST.rounds);
    let x = appbar("Total result", "Pehle sawal se ab tak, sab rounds") + '<div class="stack">' + resultBlock(t) ;
    if (ST.rounds.length) {
      x += '<h2 class="h-sec">Sab rounds</h2><section class="card tablewrap"><table><thead><tr><th>Round</th><th>Shuru</th><th>Jawab</th><th>Sahi</th></tr></thead><tbody>';
      ST.rounds.forEach((r) => { const tt = tally([r]); x += "<tr><td>" + r.n + (r.kind === "quick" ? " (chhota)" : "") + "</td><td>" + esc(r.created) + "</td><td>" + tt.n + "/" + r.items.length + "</td><td>" + tt.c + "</td></tr>"; });
      x += "</tbody></table></section>";
    }
    return x + "</div>";
  }

  function viewMore() {
    const s = ST.settings, n = Object.keys(D.bank).reduce((a, k) => a + D.bank[k].length, 0) + D.passages.reduce((a, p) => a + p.qs.length, 0);
    const seg = (key, opts) => '<div class="seg" role="group">' + opts.map((o) => '<button data-a="set" data-key="' + key + '" data-val="' + o[0] + '" aria-pressed="' + ((s[key] || "") === o[0]) + '">' + o[1] + "</button>").join("") + "</div>";
    let x = appbar("Aur", "Settings, backup aur madad") + '<div class="stack">';
    x += '<section class="card"><h3 style="font-size:1.05rem">Dikhawa</h3><div class="stack" style="margin-top:12px"><div><div class="small muted" style="margin-bottom:6px">Theme</div>' + seg("theme", [["", "Auto"], ["light", "Roshan"], ["dark", "Andhera"]]) + '</div><div><div class="small muted" style="margin-bottom:6px">Likhai ka size</div>' + seg("fs", [["s", "Chhota"], ["", "Normal"], ["l", "Bada"], ["xl", "Bohat bada"]]) + "</div></div></section>";
    x += '<section class="card"><h3 style="font-size:1.05rem">Progress ka backup</h3><p class="small muted" style="margin:4px 0 12px">Aap ka hisaab sirf is phone ya browser mein save hai. Doosre device par jane se pehle backup lein.</p><div class="row"><button class="btn alt" data-a="bkcopy">Text copy karo</button><button class="btn alt" data-a="bkfile">File download</button><button class="btn alt" data-a="bkshow">Text daalo</button><label class="btn alt" style="cursor:pointer">File daalo<input type="file" accept="application/json,.json" id="bkfile" class="sr"></label></div><div id="bk" style="margin-top:12px"></div><hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><button class="btn soft" data-a="chat">Chat wala progress daalo (81 sawal)</button></section>';
    x += '<section class="card"><h3 style="font-size:1.05rem">Phone par app ki tarah</h3><p class="small muted" style="margin:4px 0 12px">Android Chrome: neeche wala button dabayein ya menu mein "Install app" / "Add to Home screen". iPhone Safari: Share dabayein, phir "Add to Home Screen".</p><button class="btn soft" data-a="install"' + (installEvt ? "" : " disabled") + ">App install karo</button></section>";
    x += '<section><details class="acc"><summary>Kaise chalayein?</summary><div class="b"><ol class="steps"><li>Home par <b>Naya round</b> dabayein.</li><li>Jawab chunein, foran ✅ ya ❌ aur aasan tareeka dikhega.</li><li><b>Agla sawal</b> dabayein.</li><li>100 sawal ke baad poora result milta hai. Kabhi bhi <b>Result</b> tab dabayein to ab tak ka total dikhega.</li></ol></div></details>';
    x += '<details class="acc"><summary>Mera progress kaise bachay?</summary><div class="b"><p>Har jawab ke baad apne aap save hota hai. Browser ka data saaf karne ya naya phone lene se pehle <b>Text copy</b> ya <b>File download</b> se backup le lein. Naye device par <b>Text daalo</b> ya <b>File daalo</b> se wapas aa jayega.</p></div></details>';
    x += '<details class="acc"><summary>Sawal kahan se aate hain?</summary><div class="b"><p>Ye official NTS paper nahi hain. ' + n + ' sawal free websites (TestPointPK, studyandexam.com) se hain, aur Model Paper 2 ke sawal maine khud likhe hain. Website ke jawab ghalat ho sakte hain. Shak ho to <b>Shak hai</b> dabayein aur apna hisaab bhi karein. Naye sawal har 6 ghante baad khud aa jate hain. Aakhri update: ' + esc(D.updated || "-") + ".</p></div></details></section></div>";
    return x;
  }

  /* quiz */
  function ansOf(i) { return CUR.round ? CUR.round.ans[i] : (CUR.answers[i] === undefined ? null : CUR.answers[i]); }
  function viewQuiz() {
    const id = CUR.items[CUR.i], q = BYID[id];
    if (!q) { if (CUR.i < CUR.items.length - 1) { CUR.i++; return viewQuiz(); } return viewDone(); }
    const a = ansOf(CUR.i), n = CUR.items.length, locked = a !== null && a !== undefined;
    const answered = CUR.items.filter((z, i) => { const v = ansOf(i); return v !== null && v !== undefined; }).length;
    let x = '<div class="qbar"><div class="r"><button class="iconbtn" data-go="home" aria-label="Home par jao">' + ICON.x + '</button><div class="t"><b>Sawal ' + (CUR.i + 1) + " / " + n + '</b><span class="pill">' + SEC[q.sec] + '</span></div></div><div class="progress"><i style="width:' + answered / n * 100 + '%"></i></div></div>';
    const prev = CUR.i > 0 && BYID[CUR.items[CUR.i - 1]], firstOfPassage = q.p && !(prev && prev.pid === q.pid);
    x += '<div class="qlayout' + (q.p ? " has-passage" : "") + '">';
    if (q.p) x += '<details class="passage"' + (firstOfPassage || innerWidth >= 900 || !locked && !prev ? " open" : "") + "><summary>" + esc(q.p.label) + '</summary><div class="txt">' + q.p.text.split(/\n+/).map((t) => "<p>" + esc(t) + "</p>").join("") + "</div></details>";
    x += '<div class="qcard"><div class="qmeta">' + (q.s ? '<span class="src">' + esc(q.s) + "</span>" : "") + "</div>";
    if (q.g && HINTG[q.g]) x += '<div class="qhint">' + HINTG[q.g] + "</div>";
    x += '<div class="qtext">' + esc(q.q) + '</div><div class="opts" role="group" aria-label="Options">';
    q.o.forEach((t, k) => {
      let c = "opt", m = "";
      if (locked) { if (k === q.a) { c += " good"; m = ICON.check; } else if (k === a) { c += " bad"; m = ICON.cross; } else c += " dim"; }
      x += '<button class="' + c + '" data-opt="' + k + '"' + (locked ? " disabled" : "") + '><span class="l">' + L[k] + '</span><span class="t">' + esc(t) + '</span><span class="m">' + m + "</span></button>";
    });
    x += "</div>";
    if (locked) {
      const right = a === q.a, skip = a === -1, dq = ST.doubt.indexOf(q.id) >= 0;
      x += '<div class="verdict ' + (skip ? "skip" : right ? "right" : "wrong") + '" id="verdict" role="status"><span class="em">' + (skip ? "⏭️" : right ? "✅" : "❌") + "</span><div>" + (skip ? "Skip kiya" : right ? "Sahi!" : "Ghalat") + "<small>" + (right ? "Jawab" : "Sahi jawab") + ": (" + L[q.a] + ") " + esc(q.o[q.a]) + "</small></div></div>";
      x += '<div class="explain">';
      if (q.e) x += '<div class="tip"><h4>Aasan tareeka (pen aur page)</h4><p>' + esc(q.e) + "</p></div>";
      if (!right || !q.e) x += '<div class="tip"><h4>' + (right ? "Tareeka" : "Pen aur page se tareeka, calculator nahi") + "</h4><p>" + esc(tipFor(q)) + "</p></div>";
      if (q.x) x += '<details class="note-d"><summary>Website ka note</summary><div>' + esc(q.x) + "</div></details>";
      x += '<button class="linkbtn" data-a="doubt">' + (dq ? "Shak ka nishan hatao" : "Shak hai, jawab ghalat lagta hai") + "</button></div>";
    }
    x += "</div></div>";
    x += '<div class="actionbar"><div class="in">';
    x += locked ? '<button class="btn" data-a="next" id="nextbtn">' + (CUR.i === n - 1 ? "Result dekho" : "Agla sawal") + " " + ICON.arrow + "</button>" : '<button class="btn alt" data-a="skip">Skip</button><button class="btn" disabled>Jawab chunein</button>';
    x += "</div></div>";
    return x;
  }
  function choose(k) {
    const q = BYID[CUR.items[CUR.i]]; if (!q) return;
    const cur = ansOf(CUR.i); if (cur !== null && cur !== undefined) return;
    if (k !== -1 && k >= q.o.length) return;
    if (CUR.round) { CUR.round.ans[CUR.i] = k; CUR.round.idx = Math.max(CUR.round.idx, CUR.i + 1); } else CUR.answers[CUR.i] = k;
    ST.log[today()] = (ST.log[today()] || 0) + 1; save();
    if (navigator.vibrate && k !== -1) try { navigator.vibrate(k === q.a ? 15 : [30, 40, 30]); } catch (e) {}
    draw();
    const v = document.getElementById("verdict"); if (v) v.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function next() {
    if (CUR.i >= CUR.items.length - 1) return finish();
    CUR.i++; draw(); window.scrollTo(0, 0);
  }
  function finish() {
    if (CUR.round) { CUR.round.idx = CUR.items.length; save(); }
    CUR.done = true; location.hash = "#/done"; draw();
  }
  function viewDone() {
    const r = CUR.round ? [CUR.round] : [{ items: CUR.items, ans: CUR.items.map((z, i) => ansOf(i)) }];
    const t = tally(r);
    let x = appbar("Natija", CUR.title) + '<div class="stack">' + resultBlock(t);
    if (CUR.round) x += '<section class="card"><h3 style="font-size:1.05rem">Overall (pehle sawal se ab tak)</h3><div class="resulthead" style="margin-top:10px">' + (function () { const o = tally(ST.rounds); return '<div class="counts"><div class="g"><span>✅ Sahi</span><b>' + o.c + '</b></div><div class="b"><span>❌ Ghalat</span><b>' + o.w + '</b></div><div class="s"><span>⏭️ Skip</span><b>' + o.s + "</b></div></div>"; })() + "</div></section>";
    x += '<div class="grid2"><button class="btn block" data-a="newround" data-kind="full">Naya round (100)</button><button class="btn alt block" data-a="mist">Ghalat sawal dobara</button></div>';
    let rev = "";
    r[0].items.forEach((id, i) => {
      const q = BYID[id], a = r[0].ans[i]; if (!q || a === null || a === undefined || a === q.a) return;
      rev += '<details class="rev"><summary><span class="small muted">Sawal ' + (i + 1) + " &middot; " + SEC_SHORT[q.sec] + '</span><span class="q">' + esc(q.q) + '</span></summary><div class="body"><div>' + (a === -1 ? "⏭️ Chhoda" : "❌ Aap ne: (" + L[a] + ") " + esc(q.o[a])) + "</div><div>✅ Sahi: <b>(" + L[q.a] + ") " + esc(q.o[q.a]) + '</b></div><div class="tip"><p>' + esc(q.e || tipFor(q)) + "</p></div></div></details>";
    });
    x += '<h2 class="h-sec">Ghalat aur chhute hue sawal</h2>' + (rev || '<div class="card empty"><b>Koi ghalti nahi!</b>Sab sawal sahi hue.</div>');
    return x + "</div>";
  }

  /* ---------- routing and drawing ---------- */
  function route() { const m = (location.hash || "").match(/^#\/(\w+)/); return m ? m[1] : "home"; }
  function draw() {
    let r = route();
    if ((r === "quiz" || r === "done") && !CUR) r = "home";
    if (r === "quiz" && CUR && CUR.done) r = "done";
    if (r === "done" && CUR && !CUR.done) r = "quiz";
    document.body.classList.toggle("in-quiz", r === "quiz");
    let html;
    if (r === "quiz") html = viewQuiz();
    else if (r === "done") html = viewDone();
    else if (r === "practice") html = viewPractice();
    else if (r === "stats") html = viewStats();
    else if (r === "more") html = viewMore();
    else { r = "home"; html = viewHome(); }
    if (r === "quiz" && !CUR) return;
    root.innerHTML = '<div class="view' + (r !== lastRoute ? " anim" : "") + '">' + html + "</div>";
    lastRoute = r;
    renderTabs(r === "done" ? "stats" : r);
  }
  function go(name) { if (route() === name) draw(); else location.hash = "#/" + name; }
  window.addEventListener("hashchange", () => { window.scrollTo(0, 0); draw(); });

  function startQuiz(items, opt) {
    CUR = { items, i: opt.round ? Math.min(opt.round.idx, items.length - 1) : 0, round: opt.round || null, answers: {}, done: false, title: opt.title };
    if (location.hash !== "#/quiz") location.hash = "#/quiz"; else draw();
  }
  function practiceItems(sec) {
    if (sec === "passage") { const p = D.passages[Math.floor(Math.random() * D.passages.length)]; return p.qs.map((q) => q.id); }
    return shuffle(D.bank[sec]).slice(0, 20).map((q) => q.id);
  }

  /* ---------- backup ---------- */
  function exportText() { return JSON.stringify({ rounds: ST.rounds, doubt: ST.doubt, log: ST.log, settings: ST.settings }); }
  function importText(txt, merge) {
    const o = JSON.parse(txt); if (!o || !Array.isArray(o.rounds)) throw new Error("bad");
    o.rounds.forEach(adoptSnaps);
    if (merge) { ST.rounds = ST.rounds.concat(o.rounds.map((r, i) => Object.assign({}, r, { n: ST.rounds.length + i + 1 }))); }
    else { ST.rounds = o.rounds; ST.doubt = o.doubt || []; ST.log = o.log || {}; ST.settings = o.settings || ST.settings; }
    save(); applySettings();
  }
  function importChat() {
    const o = window.MIS_CHAT_PROGRESS; if (!o) return toast("Chat progress ki file nahi mili");
    const r0 = o.rounds[0], sig = r0.created + "|" + r0.items.length;
    if (ST.rounds.some((r) => r.created + "|" + r.items.length === sig)) return toast("Ye chat progress pehle se daala hua hai");
    const r = JSON.parse(JSON.stringify(r0)); r.n = ST.rounds.length + 1; adoptSnaps(r); ST.rounds.push(r); save();
    toast("Chat ka progress aa gaya: Round " + r.n); go("home");
  }
  function copyText(txt) {
    const fallback = () => { const box = document.getElementById("bk"); box.innerHTML = '<textarea id="bkt" readonly></textarea>'; const ta = document.getElementById("bkt"); ta.value = txt; ta.select(); toast("Text chuna hua hai, copy kar lein"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast("Backup copy ho gaya. Kahin save kar lein."), fallback); else fallback();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button, label"); if (!b) return;
    if (b.hasAttribute("data-go")) return go(b.getAttribute("data-go"));
    if (b.hasAttribute("data-opt")) return choose(+b.getAttribute("data-opt"));
    const a = b.getAttribute("data-a"); if (!a) return;
    if (a === "theme") { const dark = ST.settings.theme === "dark" || (!ST.settings.theme && matchMedia("(prefers-color-scheme: dark)").matches); ST.settings.theme = dark ? "light" : "dark"; save(); applySettings(); }
    else if (a === "set") { const k = b.getAttribute("data-key"), v = b.getAttribute("data-val"); if (v) ST.settings[k] = v; else delete ST.settings[k]; save(); applySettings(); draw(); }
    else if (a === "newround") { const cr = currentRound(); if (cr && b.getAttribute("data-confirm") !== "1") { b.setAttribute("data-confirm", "1"); b.textContent = "Round " + cr.n + " adhoora hai. Phir dabao to naya shuru"; return; } const r = newRound(b.getAttribute("data-kind") || "full"); startQuiz(r.items, { round: r, title: "Round " + r.n }); }
    else if (a === "resume") { const r = currentRound(); if (r) startQuiz(r.items, { round: r, title: "Round " + r.n }); }
    else if (a === "psec") { ST.settings.psec = b.getAttribute("data-sec"); save(); draw(); }
    else if (a === "prac") { const s = b.getAttribute("data-sec"); startQuiz(practiceItems(s), { title: SEC[s] + " practice" }); }
    else if (a === "mist") { const w = wrongIds(); if (w.length) startQuiz(shuffle(w), { title: "Ghalat sawal" }); }
    else if (a === "doubts") { const d = ST.doubt.filter((id) => BYID[id]); if (d.length) startQuiz(shuffle(d), { title: "Shak wale sawal" }); }
    else if (a === "skip") choose(-1);
    else if (a === "next") next();
    else if (a === "doubt") { const id = CUR.items[CUR.i], k = ST.doubt.indexOf(id); if (k >= 0) ST.doubt.splice(k, 1); else ST.doubt.push(id); save(); draw(); }
    else if (a === "bkcopy") copyText(exportText());
    else if (a === "bkfile") { const blob = new Blob([exportText()], { type: "application/json" }), u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = "mis-quiz-backup-" + today() + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast("Backup file download ho rahi hai"); }
    else if (a === "bkshow") { document.getElementById("bk").innerHTML = '<p class="small muted">Backup ka text yahan paste karein, phir Daalo dabayein.</p><textarea id="bkt"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-a="bkgo">Daalo</button></div>'; }
    else if (a === "bkgo") { try { importText(document.getElementById("bkt").value, false); toast("Backup wapas aa gaya"); go("home"); } catch (er) { toast("Ye backup sahi nahi laga"); } }
    else if (a === "chat") importChat();
    else if (a === "install" && installEvt) { installEvt.prompt(); installEvt = null; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "bkfile" || !e.target.files[0]) return;
    const fr = new FileReader(); fr.onload = () => { try { importText(fr.result, false); toast("Backup wapas aa gaya"); go("home"); } catch (er) { toast("Ye file sahi nahi lagi"); } }; fr.readAsText(e.target.files[0]);
  });
  document.addEventListener("keydown", (e) => {
    if (!CUR || CUR.done || route() !== "quiz" || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement || {}).tagName; if (tag === "TEXTAREA" || tag === "INPUT") return;
    const k = e.key.toLowerCase(), a = ansOf(CUR.i), locked = a !== null && a !== undefined;
    if (!locked && k.length === 1 && "abcd".indexOf(k) >= 0) choose(k.charCodeAt(0) - 97);
    else if (!locked && k === "s") choose(-1);
    else if (locked && (k === "enter" || k === "n" || k === "arrowright")) next();
  });
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (route() === "more") draw(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener && matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => applySettings());

  /* ---------- boot ---------- */
  if (!D || !D.bank) { root.innerHTML = '<div class="shell"><p class="empty"><b>Sawalon ki file nahi mili</b>data/questions.js dobara upload karein.</p></div>'; return; }
  buildIndex(); initState(); draw();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
