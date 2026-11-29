// כלים למחנך – the teachers' section (the user, 29.11.2026: "the section became a mess; make it like the Hanukkah page:
// one enters and sees 4 things only, all the articles in one place, all the tools in one place, a plain search and an AI search").
// The page has no data of its own. Every load reads the cards of the topic pages under "כלים למחנך" (t/mishmaat.html …,
// sections <h2 class="list-h" id=…> of kol/build.py) and the tools of teacher-tools/index.html (const TOOLS), and sorts
// them into four doors. So a card added to those pages (kol/manual_links.json) shows here by itself:
// its section id decides the door (COL); an unknown section goes by its page (PAGE_DEF).
(function () {
  "use strict";
  const SITE = "https://www.kol-toda.co.il/";
  const API = "https://kol-bot.kol-bot.workers.dev/api";   // the site bot's server (bot-worker/); the page runs its tools itself

  const DOORS = [
    {k: "tools", l: "כלים ותוכנות", e: "🛠️", c: "#0d9488", unit: "כלים", d: "כל מה שעובד בשבילכם: תוכנות לכיתה, הקלטה ותמלול, כלים אוטומטיים ובוטים"},
    {k: "articles", l: "מאמרים ומדריכים", e: "📚", c: "#4338ca", unit: "מאמרים ומדריכים", d: "לקרוא ולהתמקצע: משמעת וסמכות, הוראה והדרכה, קול המורה ובינה מלאכותית"},
    {k: "shiurim", l: "שיעורים ודרשות", e: "🎓", c: "#b45309", unit: "שיעורים", d: "סדרת שיעורי החינוך של הרב יחיאל יעקובזון, שיעורי משמעת ודרשות לסיומים"},
    {k: "kita", l: "חומרים לכיתה", e: "🏫", c: "#be123c", unit: "חומרים", d: "להיכנס איתם לשיעור: מערכים, דפי עבודה, מצגות, חידונים ותוכניות מוכנות"},
  ];
  const SUBS = {
    tools: [["cls", "בתוך הכיתה", "🖥️"], ["prep", "הכנת חומרים, הקלטה ותמלול", "🎙️"], ["auto", "כלים אוטומטיים ובוטים", "⚙️"], ["pc", "תוכנות למחשב של המורה", "💻"]],
    articles: [["mishmaat", "משמעת וסמכות בכיתה", "🧭"], ["moreh", "הוראה והדרכה למורה", "📖"], ["kol", "קול המורה", "🗣️"], ["ai", "בינה מלאכותית, פרומפטים ועיצוב", "🤖"]],
    shiurim: [["chinuch", "סדרת שיעורי חינוך – הרב יחיאל יעקובזון", "🎓"], ["dlessons", "שיעורי משמעת", "🧭"], ["drashot", "דרשות, תפילות וסיומים", "🎤"]],
    kita: [["plans", "מערכי שיעור, דפי עבודה ומצגות", "📝"], ["amar", "שיעורי ע.מ.ר ורעיונות לדיון", "💬"], ["nefesh", "תוכניות חינוך מהלב", "💗"], ["ready", "חידונים, משחקים וספרים מוכנים", "🎯"]],
  };
  // the topic pages, and where a section of theirs goes when it is not in COL
  const PAGE_DEF = {mishmaat: ["articles", "mishmaat"], chinuch: ["shiurim", "chinuch"], moreh: ["articles", "moreh"], kita: ["kita", "plans"],
    kolmoreh: ["articles", "kol"], kiosk: ["tools", "cls"], digital: ["tools", "prep"], auto: ["tools", "auto"]};
  // section id -> [door, sub, own heading (optional)]
  const COL = {
    d_lessons: ["shiurim", "dlessons"], t_chinuch: ["shiurim", "chinuch"], m_drashot: ["shiurim", "drashot"],
    k_amar: ["kita", "amar"], k_discuss: ["kita", "amar"], k_nefesh: ["kita", "nefesh"], t_class: ["kita", "plans"],
    t_voice: ["articles", "kol"], t_ai: ["articles", "ai"],
    t_kiosk: ["tools", "cls", "כלים לכיתה"], t_tools: ["tools", "prep", "אפליקציות וכלים"], t_auto: ["tools", "auto"],
  };
  // a card of the mixed section t_tools goes by its name
  const RULES = [
    [/מדריך עיצוב|מדריך חלק|קטלוג כתבים|סגנונות|ניהול זמן/, ["articles", "ai", "מדריכי עיצוב, כתבים וסגנונות"]],
    [/FastFind|חוסם פרסומות|ZoomIt|תרגום המסך/i, ["tools", "pc", "תוכנות להורדה"]],
    [/ילדים יוצרים|זוכר שמות/, ["tools", "cls", "כלים לכיתה"]],
  ];
  // the groups of teacher-tools/index.html
  const TT = {prep: ["tools", "prep", "אפליקציות וכלים"], class: ["tools", "cls", "כלים לכיתה"], kids: ["kita", "ready", "חידונים, משחקים וספרים מוכנים"],
    ready: ["kita", "ready", "חידונים, משחקים וספרים מוכנים"], pc: ["tools", "pc", "תוכנות להורדה"]};
  const SKIP = /kol-toda\.co\.il\/(teacher-tools|mechanech)\/?$/;   // the tool box itself: its tools are listed one by one

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const FIN = {"ם": "מ", "ן": "נ", "ץ": "צ", "ף": "פ", "ך": "כ"};
  const norm = s => String(s || "").toLowerCase().replace(/[֑-ׇ]/g, "").replace(/[״"'׳`´’‘“”„]/g, "")
    .replace(/[םןץףך]/g, c => FIN[c]).replace(/[^a-z0-9א-ת]+/g, " ").trim();
  const keyOf = u => String(u).toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/[#?].*$/, "").replace(/(index\.html)?$/, "").replace(/\/$/, "");
  const door = k => DOORS.find(d => d.k === k);
  const subOf = (d, s) => (SUBS[d] || []).find(x => x[0] === s) || [s, "", "📄"];

  let ITEMS = [], IDS = {}, state = {door: "", sub: ""}, COLWHERE = {};

  // ---------------------------------------------------------------- loading
  const getDoc = page => fetch("../t/" + page + ".html").then(r => r.ok ? r.text() : "").then(t => t ? new DOMParser().parseFromString(t, "text/html") : null).catch(() => null);

  function readPage(doc, page, out, seen) {
    if (!doc) return;
    const base = SITE + "t/" + page + ".html", abs = u => { try { return new URL(u, base).href; } catch (e) { return u; } };
    doc.querySelectorAll("h2.list-h").forEach(h => {
      const id = h.id, label = [...h.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
      let box = h.nextElementSibling;
      while (box && !box.classList.contains("cards")) { if (box.tagName === "H2") return; box = box.nextElementSibling; }
      if (!box) return;
      const def = COL[id] || PAGE_DEF[page] || ["articles", "moreh"];
      COLWHERE[id] = def;
      box.querySelectorAll("a.card").forEach(a => {
        const h3 = a.querySelector("h3"), t = h3 ? h3.textContent.trim() : "";
        const href = abs(a.getAttribute("href") || "");
        if (!t || SKIP.test(href)) return;
        const k = keyOf(href); if (seen.has(k)) return; seen.add(k);
        let w = def;
        if (id === "t_tools") for (const [re, to] of RULES) if (re.test(t)) { w = to; break; }
        const img = a.querySelector("img"), p = a.querySelector("p"), ph = a.querySelector(".ph");
        out.push({t, d: p ? p.textContent.trim() : "", href, img: img ? abs(img.getAttribute("src")) : "", ph: ph ? ph.textContent.trim() : "",
          door: w[0], sub: w[1], col: w[2] || label});
      });
    });
  }
  function readTools(text, out, seen) {
    const m = /const TOOLS\s*=\s*(\[[\s\S]*?\n\]);/.exec(text || ""); if (!m) return;
    let list = []; try { list = new Function("return " + m[1])(); } catch (e) { return; }
    list.forEach(x => {
      if (!x || !x.name || !x.url || x.st === "soon") return;
      const href = new URL(x.url, SITE + "teacher-tools/").href, k = keyOf(href);
      if (seen.has(k)) return; seen.add(k);
      const w = TT[x.g] || TT.prep;
      out.push({t: x.name, d: x.what || "", href, img: "", ph: "", door: w[0], sub: w[1], col: w[2]});
    });
  }
  async function load() {
    const first = Object.keys(PAGE_DEF);
    const [hub, tt, ...docs] = await Promise.all([getDoc("teachers"), fetch("../teacher-tools/index.html").then(r => r.ok ? r.text() : "").catch(() => ""),
      ...first.map(getDoc)]);
    const out = [], seen = new Set();
    first.forEach((p, i) => readPage(docs[i], p, out, seen));
    // a page added later to the key page (topics.HUBS) is read too
    const extra = hub ? [...hub.querySelectorAll("a.tcard")].map(a => (/^(?:\.\.\/t\/)?([\w-]+)\.html$/.exec(a.getAttribute("href") || "") || [])[1]).filter(p => p && !first.includes(p)) : [];
    if (extra.length) (await Promise.all(extra.map(getDoc))).forEach((d, i) => readPage(d, extra[i], out, seen));
    readTools(tt, out, seen);
    out.forEach((it, i) => { it.id = "r" + (i + 1); IDS[it.id] = it; it.nt = norm(it.t); it.nall = norm([it.t, it.d, it.col, subOf(it.door, it.sub)[1], door(it.door).l].join(" ")); });
    ITEMS = out;
  }

  // ---------------------------------------------------------------- search
  function search(q, max) {
    const toks = norm(q).split(" ").filter(Boolean); if (!toks.length) return [];
    const res = [];
    for (const it of ITEMS) {
      let s = 0, ok = true;
      for (const t of toks) {
        if (!it.nall.includes(t)) { ok = false; break; }
        s += it.nt.startsWith(t) ? 6 : (" " + it.nt).includes(" " + t) ? 4 : it.nt.includes(t) ? 3 : 1;
      }
      if (ok) res.push([s, it]);
    }
    res.sort((a, b) => b[0] - a[0]);
    return res.slice(0, max || 200).map(x => x[1]);
  }
  function mark(t, q) {
    let h = esc(t);
    q.split(/\s+/).filter(w => w.length > 1).forEach(w => { const i = h.indexOf(esc(w)); if (i >= 0 && !/[<>]/.test(w)) h = h.slice(0, i) + "<mark>" + esc(w) + "</mark>" + h.slice(i + esc(w).length); });
    return h;
  }

  // ---------------------------------------------------------------- drawing
  const where = it => door(it.door).e + " " + door(it.door).l + " › " + subOf(it.door, it.sub)[1];
  function card(it, q) {
    const D = door(it.door), e = it.ph || subOf(it.door, it.sub)[2];
    return `<a class="card" href="${esc(it.href)}" target="_blank" rel="noopener" style="--c:${D.c};--b:color-mix(in srgb,${D.c} 12%,#fff)">` +
      `<span class="th${it.img ? "" : " noimg"}">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('noimg')">` : ""}<span class="fb">${esc(e)}</span></span>` +
      `<div class="cb"><div class="name">${q ? mark(it.t, q) : esc(it.t)}</div>${it.d ? `<div class="desc">${esc(it.d)}</div>` : ""}` +
      (q != null ? `<div class="where">${esc(where(it))}</div>` : "") + `</div></a>`;
  }
  function groups(items) {   // by heading, in the order they come
    const g = new Map(); items.forEach(it => { if (!g.has(it.col)) g.set(it.col, []); g.get(it.col).push(it); });
    return [...g];
  }
  function home() {
    document.title = "כלים למחנך – כל הכלים, המאמרים, השיעורים והחומרים לכיתה – הקול החמישי";
    $("sub").textContent = `הכול למורה במקום אחד – ${ITEMS.length} כלים, מאמרים, שיעורים וחומרים לכיתה, מסודרים בארבע דלתות`;
    $("main").innerHTML = `<div class="doors">` + DOORS.map(D => {
      const n = ITEMS.filter(i => i.door === D.k).length;
      return `<a class="door" href="#${D.k}" style="--c:${D.c}"><span class="em">${D.e}</span><b>${D.l}</b><i>${D.d}</i>` +
        `<ul>${SUBS[D.k].filter(s => ITEMS.some(i => i.door === D.k && i.sub === s[0])).map(s => `<li>${esc(s[1])}</li>`).join("")}</ul>` +
        `<span class="n"><span>${n} ${D.unit} ←</span></span></a>`;
    }).join("") + `</div><p class="homehint">יודעים מה אתם מחפשים? הקלידו את השם למעלה בחיפוש הרגיל. לא בטוחים איך זה נקרא? שאלו את הבינה המלאכותית.</p>`;
  }
  function doorView(D, sub) {
    const all = ITEMS.filter(i => i.door === D.k), subs = SUBS[D.k].filter(s => all.some(i => i.sub === s[0]));
    if (sub && !subs.some(s => s[0] === sub)) sub = "";
    document.title = D.l + " – כלים למחנך – הקול החמישי";
    let h = `<div class="bar" style="--c:${D.c}"><div class="barhead"><a class="back" href="#">→ לכל המדור</a>` +
      `<h3>${D.e} ${D.l}<small>${esc(D.d)} · ${all.length} ${D.unit}</small></h3></div>` +
      `<div class="subs"><a class="subt${sub ? "" : " on"}" href="#${D.k}"><span class="em">🗂️</span><span>הכול<small>${all.length} ${D.unit}</small></span></a>` +
      subs.map(s => `<a class="subt${sub === s[0] ? " on" : ""}" href="#${D.k}/${s[0]}"><span class="em">${s[2]}</span><span>${esc(s[1])}<small>${all.filter(i => i.sub === s[0]).length}</small></span></a>`).join("") +
      `</div></div>`;
    (sub ? subs.filter(s => s[0] === sub) : subs).forEach(s => {
      const its = all.filter(i => i.sub === s[0]), gs = groups(its);
      h += `<section class="sec" style="--c:${D.c}"><h2>${s[2]} ${esc(s[1])} <small>${its.length}</small></h2>` +
        gs.map(([name, list]) => (gs.length > 1 ? `<h3 class="col">${esc(name)} <small>${list.length}</small></h3>` : `<div style="height:12px"></div>`) +
          `<div class="grid">${list.map(i => card(i)).join("")}</div>`).join("") + `</section>`;
    });
    $("main").innerHTML = h;
  }
  function searchView(q) {
    const res = search(q);
    const ask = `<div class="askai">לא מצאתם את מה שחיפשתם? <button type="button" data-ask="${esc(q)}">🤖 שאלו את הבינה המלאכותית: „${esc(q)}”</button></div>`;
    $("main").innerHTML = `<div class="bar"><div class="barhead"><button class="back" type="button" data-clear>→ חזרה</button>` +
      `<h3>🔍 ${res.length ? res.length + " תוצאות ל„" + esc(q) + "”" : "לא נמצא „" + esc(q) + "”"}<small>חיפוש בכל המדור – בשם, בתיאור ובנושא</small></h3></div></div>` +
      (res.length ? `<div class="grid">${res.map(i => card(i, q)).join("")}</div><div style="height:18px"></div>` + ask
        : `<div class="empty"><span class="em">🤔</span>לא מצאנו פריט עם המילים האלה.<br>נסו מילה אחת קצרה, או שאלו את הבינה המלאכותית.</div>` + ask);
  }
  function route() {
    const q = $("q").value.trim();
    $("search").classList.toggle("has", !!q);
    if (q) return searchView(q);
    let [d, s] = decodeURIComponent(location.hash.slice(1)).split("/");
    if (COLWHERE[d]) [d, s] = COLWHERE[d];   // an old address of a section (teachers.html#t_discipline)
    const D = door(d);
    state = {door: D ? d : "", sub: s || ""};
    if (D) doorView(D, s || ""); else home();
  }

  // ---------------------------------------------------------------- the AI search
  // One call: the page hands the model the whole list of the section as the result of a search it "already ran",
  // so it answers at once with links (r12) that the page turns back into addresses.
  async function call(messages, onText) {
    const r = await fetch(API, {method: "POST", body: JSON.stringify({messages})});
    if (!r.ok || !(r.headers.get("Content-Type") || "").includes("event-stream")) {
      let e = {}; try { e = await r.json(); } catch (x) {}
      throw new Error(e.error || "api");
    }
    const rd = r.body.getReader(), dec = new TextDecoder(), blocks = [], js = {};
    let buf = "", stop = null;
    for (;;) {
      const {done, value} = await rd.read(); if (done) break;
      buf += dec.decode(value, {stream: true});
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (!line.startsWith("data: ")) continue;
        let ev; try { ev = JSON.parse(line.slice(6)); } catch (e) { continue; }
        if (ev.type === "kt_error") throw new Error(ev.error || "api");
        if (ev.type === "content_block_start") { blocks[ev.index] = JSON.parse(JSON.stringify(ev.content_block)); if (blocks[ev.index].type === "tool_use") js[ev.index] = ""; }
        else if (ev.type === "content_block_delta") {
          const b = blocks[ev.index], d = ev.delta; if (!b || !d) continue;
          if (d.type === "text_delta") { b.text = (b.text || "") + d.text; onText(blocks.filter(x => x && x.type === "text").map(x => x.text).join("")); }
          else if (d.type === "input_json_delta") js[ev.index] += d.partial_json;
          else if (d.type === "thinking_delta") b.thinking = (b.thinking || "") + d.thinking;
          else if (d.type === "signature_delta") b.signature = d.signature;
        } else if (ev.type === "content_block_stop" && ev.index in js) { try { blocks[ev.index].input = JSON.parse(js[ev.index] || "{}"); } catch (e) { blocks[ev.index].input = {}; } }
        else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
      }
    }
    return {content: blocks.filter(Boolean), stop};
  }
  const brief = it => ({url: it.id, name: it.t, where: door(it.door).l + " › " + subOf(it.door, it.sub)[1], about: it.d.slice(0, 70)});
  function answerHtml(text) {
    const used = [];
    const inline = s => esc(s).replace(/\[([^\]]+)\]\((r\d+)\)/g, (m, name, id) => {
      const it = IDS[id]; if (!it) return name;
      if (!used.includes(it)) used.push(it);
      return `<a href="${esc(it.href)}" target="_blank" rel="noopener">${name}</a>`;
    }).replace(/\[([^\]]+)\]\((https:\/\/(?:www\.)?kol-toda\.co\.il\/[^)\s]*)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    let h = "", ul = false;
    text.split(/\n+/).forEach(l => {
      const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
      if (m) { if (!ul) { h += "<ul>"; ul = true; } h += "<li>" + inline(m[1]) + "</li>"; }
      else { if (ul) { h += "</ul>"; ul = false; } if (l.trim()) h += "<p>" + inline(l.replace(/^#+\s*/, "")) + "</p>"; }
    });
    return {html: h + (ul ? "</ul>" : ""), used};
  }
  const ERR = {daily_limit: "הבינה המלאכותית ענתה היום על הרבה שאלות והגיעה למכסה היומית. אפשר להשתמש בחיפוש הרגיל, ולנסות שוב מחר.",
    busy: "הבינה המלאכותית עמוסה כרגע. נסו שוב בעוד רגע, או השתמשו בחיפוש הרגיל."};
  let busy = false;
  async function ask(q) {
    q = q.trim().slice(0, 300); if (!q || busy || !ITEMS.length) return;
    busy = true; $("aiGo").disabled = true; $("aq").value = q;
    const box = $("aiOut"); box.hidden = false;
    box.innerHTML = `<div class="ah"><b>🤖 הבינה המלאכותית</b><button type="button" data-aiclose>✕ סגירה</button></div><div class="aq">שאלתם: ${esc(q)}</div>` +
      `<div class="at"><span class="dots">מחפשת במדור</span></div><div class="acards"></div>`;
    box.scrollIntoView({behavior: "smooth", block: "nearest"});
    const at = box.querySelector(".at"), show = t => { if (t) at.innerHTML = answerHtml(t).html; };
    const note = "המשתמש נמצא בדף \"כלים למחנך\" ושואל איפה נמצא משהו. results היא הרשימה המלאה של כל מה שיש במדור. " +
      "ענה מיד מתוכה, בלי חיפוש נוסף: עד 5 פריטים מתאימים, כל אחד כקישור [שם](rN) עם המיקום שלו במדור (where) ומילים ספורות למה הוא מתאים. " +
      "אם אין במדור משהו מתאים – אמור זאת במשפט אחד והצע את הקרוב ביותר. זו תשובה אחת בלי המשך שיחה: אל תסיים בשאלה ואל תציע להרחיב.";
    const messages = [{role: "user", content: q},
      {role: "assistant", content: [{type: "tool_use", id: "toolu_mechanech01", name: "search_archive", input: {query: "כלים למחנך"}}]},
      {role: "user", content: [{type: "tool_result", tool_use_id: "toolu_mechanech01", content: JSON.stringify({note, results: ITEMS.map(brief)})}]}];
    try {
      let text = "";
      for (let round = 0; round < 3; round++) {
        const r = await call(messages, show);
        text = r.content.filter(b => b.type === "text").map(b => b.text).join("");
        const uses = r.content.filter(b => b.type === "tool_use");
        if (r.stop !== "tool_use" || !uses.length) break;
        messages.push({role: "assistant", content: r.content});   // it asked to search again: the same list, narrowed by its words
        messages.push({role: "user", content: uses.map(u => ({type: "tool_result", tool_use_id: u.id, content: JSON.stringify(
          u.name === "search_archive" ? {results: search((u.input || {}).query || "", 15).map(brief), note: "אלה כל ההתאמות במדור. ענה עכשיו."}
            : {results: [], note: "הכלי הזה לא זמין בדף הזה. ענה מתוך הרשימה שכבר קיבלת."})}))});
      }
      const a = answerHtml(text || "לא התקבלה תשובה. נסו לנסח אחרת, או השתמשו בחיפוש הרגיל.");
      at.innerHTML = a.html;
      box.querySelector(".acards").innerHTML = (a.used.length ? `<div class="grid">${a.used.map(i => card(i, "")).join("")}</div>` : "") +
        `<div class="fine">תשובה של בינה מלאכותית מתוך רשימת המדור. הקישורים מובילים רק לפריטים שבמדור.</div>`;
    } catch (e) {
      at.innerHTML = `<p>${esc(ERR[e.message] || "לא הצלחנו להגיע לבינה המלאכותית כרגע. החיפוש הרגיל עובד תמיד.")}</p>`;
      const res = search(q, 8);
      if (res.length) box.querySelector(".acards").innerHTML = `<div class="grid">${res.map(i => card(i, "")).join("")}</div>`;
    }
    busy = false; $("aiGo").disabled = false;
  }

  // ---------------------------------------------------------------- events
  let timer;
  $("q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(route, 90); });
  $("qx").addEventListener("click", () => { $("q").value = ""; route(); $("q").focus(); });
  $("aiForm").addEventListener("submit", e => { e.preventDefault(); ask($("aq").value); });
  $("homeLink").addEventListener("click", e => { e.preventDefault(); $("q").value = ""; if (location.hash) location.hash = ""; else route(); });
  $("emhero").addEventListener("click", () => { const h = $("emhero"); h.classList.remove("dance"); void h.offsetWidth; h.classList.add("dance"); });
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-ask],[data-clear],[data-aiclose]"); if (!a) return;
    if (a.hasAttribute("data-ask")) ask(a.getAttribute("data-ask"));
    else if (a.hasAttribute("data-clear")) { $("q").value = ""; route(); }
    else { $("aiOut").hidden = true; }
  });
  window.addEventListener("hashchange", () => { $("q").value = ""; route(); if (location.hash) window.scrollTo({top: $("main").getBoundingClientRect().top + scrollY - 12}); });
  window.addEventListener("scroll", () => $("top").classList.toggle("show", scrollY > 700), {passive: true});
  $("top").addEventListener("click", () => window.scrollTo({top: 0}));

  load().then(() => {
    if (!ITEMS.length) { $("main").innerHTML = `<div class="empty"><span class="em">😕</span>לא הצלחנו לטעון את המדור. <button type="button" onclick="location.reload()">לנסות שוב</button></div>`; return; }
    const q = new URLSearchParams(location.search).get("q"); if (q) $("q").value = q;
    route();
  });
})();
