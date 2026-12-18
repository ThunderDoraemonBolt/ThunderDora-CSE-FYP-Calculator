const $ = (id) => document.getElementById(id);
const modal = $("modal");
const storageKey = "hkust-fyp-v2";
const prefs = { zh: false, thesis: false, year: 2026, collapse: false, dark: false };
const newScenario = () => ({ grades: {}, assumption: "B+", mode: "current", target: "A-" });
let scenarios = [newScenario()],
  active = 0,
  autosave = false;
let back = [],
  forward = [],
  validating = false;
const current = () => scenarios[active];
const t = (en, zh) => (prefs.zh ? zh : en);
const label = (strings) => strings[(prefs.thesis && strings.length > 2 ? 2 : 0) + Number(prefs.zh)];
const roleName = (role) => (role === "advisor" ? t("Advisor", "指導老師") : t("Reader", "評閱老師"));
const track = () => (prefs.thesis ? "FYT" : "FYP");
const productName = () => `ThunderDora’s CSE ${track()} Calculator`;
const gradingUrl = () => `https://cse.hkust.edu.hk/ug/fyp/grading/?fyp_year=${prefs.year}-${prefs.year + 1}`;
const yearLabel = (year) => year + "–" + (year + 1);
const pct = (n) => Number((100 * n).toFixed(2)) + "%";
const fmt = (n) => (n == null ? "—" : n.toFixed(4));
const options = (value, empty = "", excludeF = false) =>
  (empty ? `<option value="">${empty}</option>` : "") +
  GRADES.filter((g) => !excludeF || g.letter !== "F")
    .map((g) => `<option ${value === g.letter ? "selected" : ""}>${g.letter}</option>`)
    .join("");
const yearOptions = () =>
  YEARS.map(
    (y) => `<option value="${y}" ${y === prefs.year ? "selected" : ""}>${yearLabel(y)}</option>`,
  ).join("");
const tool = (action, name, text) =>
  `<button class="tool" data-action="${action}" title="${text}" aria-label="${text}">${icon(name, 20)}</button>`;

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || !Array.isArray(saved.scenarios) || !saved.scenarios.length) return;
    const restored = saved.scenarios.map((s) => {
      const item = newScenario();
      for (const { id } of fields)
        if (Object.hasOwn(points, s.grades[id])) item.grades[id] = String(s.grades[id]);
      if (["current", "final", "simulate"].includes(s.mode)) item.mode = s.mode;
      if (Object.hasOwn(points, s.assumption)) item.assumption = String(s.assumption);
      if (Object.hasOwn(points, s.target) && s.target !== "F") item.target = String(s.target);
      return item;
    });
    for (const key in prefs)
      if (typeof saved.prefs?.[key] === "boolean" && key !== "year") prefs[key] = saved.prefs[key];
    if (YEARS.includes(saved.prefs?.year)) prefs.year = saved.prefs.year;
    scenarios = restored;
    if (Number.isInteger(saved.active) && scenarios[saved.active]) active = saved.active;
    autosave = true;
  } catch {
    /* Private browsing and invalid drafts should not block the calculator. */
  }
}

function save() {
  if (!autosave) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ prefs, scenarios, active }));
  } catch {
    autosave = false;
    toast(t("Could not save on this device.", "無法在此裝置儲存。"));
  }
}

function toast(text) {
  const area = $("notice");
  area.textContent = text;
  (modal.open ? modal : document.body).append(area);
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (area.textContent = ""), 3200);
}

function change(patch) {
  const s = current();
  const grades = { ...s.grades };
  for (const [id, value] of Object.entries(patch)) {
    if (value) grades[id] = value;
    else delete grades[id];
  }
  const changed = Object.keys(patch).filter((id) => grades[id] !== s.grades[id]);
  if (!changed.length) return;
  back.push(s.grades);
  if (back.length > 100) back.shift();
  forward = [];
  s.grades = grades;
  update();
  changed.forEach((id, i) => {
    $(id).style.animationDelay = i * 12 + "ms";
    $(id).classList.remove("flash");
    requestAnimationFrame(() => $(id).classList.add("flash"));
  });
}

function undo(redo = false) {
  const [from, to] = redo ? [forward, back] : [back, forward];
  if (!from.length) return;
  to.push(current().grades);
  current().grades = from.pop();
  update();
}

function componentMarkup(c) {
  return `<section id="${c.id}" class="part">
    <button class="partHead" data-action="expand" aria-controls="${c.id}_panel" aria-expanded="false">
      <span class="rowIcon">${icon(c.icon, 20)}</span>
      <span class="partName">${label(c.label)}</span>
      <span class="weight">${pct(c.weight)}</span>
      <span class="partCount"></span><strong class="partGrade"></strong>${icon("down")}
    </button>
    <div id="${c.id}_panel" class="panel" inert><div><div class="criteria">
      <div class="row fill">
        <small>${pct(c.weight)} · ${roleName(c.role)} &nbsp; / &nbsp; ${pct(c.weight * ROLES[c.role])} ${t("overall", "佔總分")}</small>
        <select data-fill="${c.id}" aria-label="${t("Fill component", "填寫此項")}">${options("", t("Fill all", "全部填入"))}</select>
        <button data-clear="${c.id}">${t("Clear", "清除")}</button>
      </div>
      ${c.criteria
        .map(
          (f) => `<label class="criterion"><span>${label(f.label)}</span>
        <small>${f.weight === 1 / 3 ? "33⅓%" : pct(f.weight)}</small>
        <select id="${f.id}" data-grade>${options("", "—")}</select>
        <span id="${f.id}_pts"></span></label>`,
        )
        .join("")}
      <div class="row subtotal">${t("Component score", "分項成績")} <strong id="${c.id}_score"></strong></div>
    </div></div></div>
  </section>`;
}

function roleMarkup(role) {
  return `<article class="card ${role}">
    <div class="row roleHead">
      <span class="tile">${icon(role === "advisor" ? "user" : "book", 21)}</span>
      <h3>${roleName(role)}${t(" assessment", "評分")}</h3><b class="badge">${pct(ROLES[role])}</b>
      <span class="roleCount" id="${role}Count"></span>
      <div class="bar"><div id="${role}Progress"></div></div>
    </div>
    ${components
      .filter((c) => c.role === role)
      .map(componentMarkup)
      .join("")}
  </article>`;
}

function summaryMarkup() {
  const s = current();
  return `<div id="summary">
    <section class="card">
      <div class="navy">
        <div class="row"><h2>${t("Grade summary", "成績概覽")}</h2><span class="live">${icon("pulse", 15)} ${t("Live", "即時")}</span></div>
        <div class="row scoreRow">
          <div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle id="arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b id="letter"></b></div>
          <div class="scoreText">
            <select id="mode" aria-label="${t("Calculation mode", "計算模式")}">
              <option value="current">${t("Current average", "目前平均分")}</option>
              <option value="final">${t("Final estimate", "最終估算")}</option>
              <option value="simulate">${t("Simulation", "模擬成績")}</option>
            </select>
            <div><b id="score"></b> <span>/ 4.3000</span></div><small id="delta"></small>
          </div>
        </div>
        <div class="scale"><div id="marker"></div></div>
        <div class="ticks">${["F", "D", "C−", "C", "C+", "B−", "B", "B+", "A−", "A", "A+"].map((g) => `<span>${g}</span>`).join("")}</div>
        <div id="gap"></div>
      </div>
      <div class="stats">
        <label id="assumeRow" class="row">${t("Assume for empty fields", "空白項目假設為")} <select id="assumption">${options(s.assumption)}</select></label>
        <div id="roles"></div>
        <div class="completion">
          <div class="row"><b>${t("Completion", "完成進度")}</b><strong id="count"></strong></div>
          <div class="bar"><div id="progress"></div></div>
          <div class="row meta"><span id="covered"></span><button class="link" data-action="jump" id="jump">${t("Next missing", "下一個空格")} ${icon("next", 16)}</button></div>
        </div>
        <button class="secondary wide" data-action="details">${icon("chart")} ${t("View breakdown", "查看計算詳情")}</button>
      </div>
    </section>
    <section class="card target">
      <div class="row">${icon("target", 22)}<h3>${t("Target grade", "目標成績")}</h3>
        <select id="target" aria-label="${t("Target grade", "目標成績")}">${options(s.target, "", true)}</select></div>
      <p id="needed"></p><button class="link" data-action="simulate">${t("Explore targets", "探索目標成績")} ${icon("next", 16)}</button>
    </section>
  </div>`;
}

function render() {
  document.title = productName();
  document.documentElement.lang = prefs.zh ? "zh-Hant" : "en";
  document.documentElement.classList.toggle("dark", prefs.dark);
  $("dashboard").innerHTML = `
    <header><div class="wrap row top">
      <a href="#" class="brand"><img src="assets/thunderdora.svg" alt=""><span>Thunder<b>Dora</b></span></a>
      <nav class="row" id="nav">
        <a href="#">${t("Calculator", "計算器")}</a>
        <button data-action="reference">${t("Grade reference", "成績對照表")}</button>
        <button data-action="help">${t("How it works", "使用方法")}</button>
        <button data-action="resources">${t("Resources", "官方資源")} ${icon("down", 15)}</button>
      </nav>
      <div class="row tools">
        <button data-action="language">${t("繁中", "EN")}</button>
        ${tool("theme", prefs.dark ? "sun" : "moon", t("Switch theme", "切換主題"))}
        ${tool("settings", "settings", t("Settings and draft saving", "設定及儲存草稿"))}
        ${tool("menu", "menu", t("Menu", "選單"))}
      </div>
    </div></header>
    <main class="wrap">
      <div class="hero">
        <div class="row heading">
          <span class="unofficial">${t("Unofficial project", "非官方項目")}</span>
          <label class="year">${icon("calendar", 16)}<select id="year" aria-label="${t("Academic year", "學年")}">${yearOptions()}</select></label>
        </div>
        <h1>${t(productName(), `ThunderDora 的 CSE ${track()} 成績計算器`)}</h1>
        <p>${prefs.thesis ? t("An unofficial grade calculator for HKUST CSE Final Year Thesis (FYT) students.", "供香港科技大學計算機科學與工程學系畢業論文（FYT）學生使用的非官方成績計算器。") : t("An unofficial grade calculator for HKUST CSE Final Year Project (FYP) students.", "供香港科技大學計算機科學與工程學系畢業項目（FYP）學生使用的非官方成績計算器。")}</p>
        <div class="row actions">
          <button class="primary" data-action="import">${icon("upload")} ${t("Import from FYPMS", "從 FYPMS 匯入")}</button>
          <button class="secondary" data-action="manual">${icon("pen")} ${t("Enter manually", "手動輸入")}</button>
          <button class="secondary" data-action="example">${icon("flask")} ${t("Try example", "試用範例")}</button>
        </div>
      </div>
      <div class="columns">
        <div id="editor">
          <div class="row toolbar">
            <h2>${t("Assessments", "評分項目")}</h2>
            <div class="row history">
              ${tool("undo", "undo", t("Undo", "復原"))}${tool("redo", "redo", t("Redo", "重做"))}
              ${tool("reset", "reset", t("Reset grades", "清除成績"))}
            </div>
            <button class="secondary" data-action="quick">${icon("bolt", 16)} ${t("Quick fill", "快速填寫")} ${icon("down", 14)}</button>
          </div>
          <div id="warning" role="status" hidden></div>
          ${roleMarkup("advisor")}${roleMarkup("reader")}
          <div class="row editorEnd">
            <button class="secondary" data-action="scenarios">${icon("layers")} ${t("Compare scenarios", "比較情境")} (${active + 1}/${scenarios.length})</button>
            <button class="primary" data-action="final">${t("Estimate final grade", "估算最終成績")} ${icon("next")}</button>
          </div>
          <section class="attribution">
            <h3>${t("Grading scheme reference", "評分準則來源")}</h3>
            <p>${t("Calculation weights follow the publicly available", "評分比重參考公開的")}
              <a id="schemeLink" href="${gradingUrl()}" target="_blank" rel="noopener">HKUST CSE FYP Grading Scheme ${icon("external", 13)}</a></p>
            <small>${t("Academic year", "學年")} <span id="schemeYear">${yearLabel(prefs.year)}</span> · ${t("Weights checked 18 Dec 2026", "評分比重核對於 2026 年 12 月 18 日")}</small>
          </section>
        </div>
        <aside id="rail">${summaryMarkup()}</aside>
      </div>
      <footer>
        <p><strong>© 2026 ThunderDora. ${t("Independently developed.", "獨立開發。")}</strong></p>
        <p>${t("Unofficial academic tool. Not affiliated with or endorsed by HKUST. All results are estimates.", "非官方學術工具，與香港科技大學無關，亦未獲其認可。所有結果均為估算。")}</p>
        <div class="footerLinks">
          <button class="link" data-action="reference">${t("Grading Reference", "評分準則")}</button>
          <button class="link" data-action="disclaimer">${t("Disclaimer", "免責聲明")}</button>
          <button class="link" data-action="privacy">${t("Privacy Policy", "私隱政策")}</button>
          <a class="link" href="https://github.com/ThunderDoraemonBolt/HKUST-CSE-FYP-Grade-Calculator" target="_blank" rel="noopener">${t("Source Code", "原始碼")} ${icon("external", 13)}</a>
          <a class="link" href="LICENSE" download="ThunderDora-LICENSE.txt">${t("Personal use licence", "個人使用授權")} ↓</a>
        </div>
      </footer>
    </main>
    <button id="mobile" data-action="summary"></button>
    <span class="sr" aria-live="polite" id="announce"></span>`;
  $("mode").value = current().mode;
  update();
}

function togglePart(part, open) {
  part.querySelector("button").setAttribute("aria-expanded", open);
  part.classList.toggle("open", open);
  part.querySelector(".panel").inert = !open;
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function jumpMissing() {
  const missing = fields.find((f) => !current().grades[f.id]) || fields[0];
  const select = $(missing.id);
  togglePart(select.closest(".part"), true);
  select.focus({ preventScroll: true });
  requestAnimationFrame(() =>
    select
      .closest(".part")
      .scrollIntoView({ block: "center", behavior: reduced.matches ? "instant" : "smooth" }),
  );
}

function animateScore(score) {
  const el = $("score");
  const prev = el.dataset.value;
  if (prev === String(score)) return;
  el.dataset.value = score;
  cancelAnimationFrame(animateScore.frame);
  const letter = score == null ? "—" : pointsToLetter(score);
  $("letter").textContent = letter;
  $("delta").textContent = "";
  el.textContent = fmt(score);
  if (score == null || reduced.matches) return;
  $("letter").animate(
    [
      { opacity: 0.3, transform: "scale(.85)" },
      { opacity: 1, transform: "none" },
    ],
    350,
  );
  if (!prev || prev === "null") return;
  const diff = score - Number(prev);
  const start = performance.now();
  function tick(time) {
    const ratio = Math.max(0, 1 - Math.max(0, time - start) / 350);
    el.textContent = fmt(score - diff * ratio ** 3);
    if (ratio > 0) animateScore.frame = requestAnimationFrame(tick);
  }
  animateScore.frame = requestAnimationFrame(tick);
  $("delta").textContent = (diff > 0 ? "+" : "") + fmt(diff);
  clearTimeout(animateScore.timer);
  animateScore.timer = setTimeout(() => ($("delta").textContent = ""), 1800);
}

function getResult(s = current()) {
  return calculate(s.grades, s.mode, s.assumption);
}

function update() {
  const s = current();
  const r = getResult();
  const left = fields.length - r.count;
  if (!left) validating = false;
  for (const c of components) {
    const part = $(c.id);
    const { done, score } = r.parts[c.id];
    const complete = score !== null;
    if (complete && !part.classList.contains("done") && prefs.collapse) togglePart(part, false);
    if (complete !== part.classList.contains("done")) {
      part.classList.toggle("done", complete);
      part.querySelector(".rowIcon").innerHTML = icon(complete ? "check" : c.icon, 20);
    }
    part.querySelector(".partCount").innerHTML =
      `<span class="segments">${c.criteria.map((_, i) => `<i class="${i < done ? "filled" : ""}"></i>`).join("")}</span>${done}/${c.criteria.length}`;
    part.querySelector(".partGrade").textContent = complete ? pointsToLetter(score) : "—";
    $(c.id + "_score").textContent = fmt(score);
    for (const { id } of c.criteria) {
      $(id).value = s.grades[id] || "";
      $(id).classList.toggle("missing", validating && !s.grades[id]);
      $(id + "_pts").textContent = s.grades[id] ? points[s.grades[id]].toFixed(2) : "—";
    }
  }
  for (const [role, stats] of Object.entries(r.roles)) {
    $(role + "Count").textContent = stats.entered + "/" + stats.size + t(" grades", " 項");
    $(role + "Progress").style.width = pct(stats.entered / stats.size);
  }
  for (const [id, disabled] of [
    ["undo", !back.length],
    ["redo", !forward.length],
    ["reset", !r.count],
  ]) {
    document.querySelector(`[data-action="${id}"]`).disabled = disabled;
  }
  $("warning").hidden = !(left && (validating || s.mode === "final"));
  $("warning").innerHTML =
    `${t(left + " grades remaining for a final result.", "還需填寫 " + left + " 項成績。")}
    <button class="link" data-action="jump">${t("Go to first missing", "前往第一個空格")}</button>
    <button class="link" data-action="estimate">${t("Estimate remaining", "模擬餘下成績")}</button>`;
  const letter = r.score == null ? "—" : pointsToLetter(r.score);
  animateScore(r.score);
  const index = SCALE.findIndex((g) => g.letter === letter);
  $("arc").style.strokeDasharray = ((r.score || 0) / 4.3) * 100 + " 100";
  $("marker").hidden = index < 0;
  if (index >= 0) {
    const min = SCALE[index].min,
      max = SCALE[index - 1]?.min || 4.3;
    $("marker").style.left = pct((10 - index + (r.score - min) / (max - min)) / 11);
  }
  $("gap").textContent =
    index > 0
      ? t(
          fmt(SCALE[index - 1].min - r.score) + " points to " + SCALE[index - 1].letter,
          "距離 " + SCALE[index - 1].letter + " 尚差 " + fmt(SCALE[index - 1].min - r.score) + " 分",
        )
      : "";
  $("assumeRow").hidden = s.mode !== "simulate" || !left;
  const previous = [...$("roles").querySelectorAll("b")].map((el) => el.textContent);
  $("roles").innerHTML = Object.entries(r.roles)
    .map(
      ([role, val]) =>
        `<div class="row ${role}"><span class="dot"></span>${roleName(role)} <span>${pct(ROLES[role])}</span>
      <b>${fmt(val.score)}</b></div>`,
    )
    .join("");
  $("roles")
    .querySelectorAll("b")
    .forEach((el, i) => {
      if (previous[i] && previous[i] !== el.textContent) el.classList.add("flash");
    });
  $("count").textContent = r.count + " / " + fields.length;
  $("progress").style.width = pct(r.count / fields.length);
  $("covered").textContent = pct(1 - r.remaining) + t(" weight graded", " 權重已評分");
  $("jump").hidden = !left;
  const { status, required } = targetFor(r, s.target);
  $("needed").textContent = {
    met: t("Target reached with entered grades.", "已輸入的成績已達標。"),
    missed: t("Below target. Try a different scenario.", "未達目標，可嘗試其他情境。"),
    impossible: t(
      "Out of reach with the remaining " + pct(r.remaining) + ".",
      "餘下 " + pct(r.remaining) + " 不足以達標。",
    ),
    possible: t(
      "Average " +
        fmt(required) +
        " or higher on the remaining " +
        pct(r.remaining) +
        " to reach " +
        s.target +
        ".",
      "餘下 " + pct(r.remaining) + " 的平均分需達 " + fmt(required) + " 才可取得 " + s.target + "。",
    ),
  }[status];
  const mobileMode = r.simulated ? t("Assuming ", "假設 ") + s.assumption : r.count + "/32";
  $("mobile").innerHTML =
    `<b>${letter} &nbsp; ${fmt(r.score)}</b><span>${mobileMode}</span>${t("Summary", "概覽")} ${icon("down")}`;
  $("announce").textContent =
    $("mode").selectedOptions[0].text + " " + letter + " " + fmt(r.score) + ", " + r.count + "/32";
  save();
}

function setYear(year) {
  prefs.year = year;
  $("year").value = year;
  $("schemeLink").href = gradingUrl();
  $("schemeYear").textContent = yearLabel(year);
  save();
}

function setMode(mode) {
  current().mode = mode;
  $("mode").value = mode;
  validating = mode === "final";
  update();
}

document.addEventListener("change", (e) => {
  const input = e.target;
  if (input.hasAttribute("data-grade")) change({ [input.id]: input.value });
  else if (input.dataset.fill && input.value) {
    const c = components.find((c) => c.id === input.dataset.fill);
    change(Object.fromEntries(c.criteria.map((f) => [f.id, input.value])));
    input.value = "";
  } else if (input.id === "mode") setMode(input.value);
  else if (["target", "assumption"].includes(input.id)) {
    current()[input.id] = input.value;
    update();
  } else if (input.id === "year") {
    setYear(Number(input.value));
  }
});

document.addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (e.key === "Escape") $("nav").classList.remove("show");
  if ((e.metaKey || e.ctrlKey) && ["z", "y"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    undo(e.shiftKey || e.key.toLowerCase() === "y");
  }
});

document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  const action = button?.dataset.action;
  if (action !== "menu") $("nav").classList.remove("show");
  if (!button) return;
  if (button.dataset.clear) {
    const c = components.find((c) => c.id === button.dataset.clear);
    change(Object.fromEntries(c.criteria.map((f) => [f.id, ""])));
  }
  switch (action) {
    case "menu":
      $("nav").classList.toggle("show");
      break;
    case "theme":
      prefs.dark = !prefs.dark;
      document.documentElement.classList.toggle("dark", prefs.dark);
      button.innerHTML = icon(prefs.dark ? "sun" : "moon", 20);
      save();
      break;
    case "language":
      prefs.zh = !prefs.zh;
      render();
      break;
    case "expand":
      togglePart(button.closest(".part"), button.getAttribute("aria-expanded") !== "true");
      break;
    case "undo":
      undo();
      break;
    case "redo":
      undo(true);
      break;
    case "manual":
    case "jump":
      closeDialog();
      if (action === "jump") {
        validating = true;
        update();
      }
      jumpMissing();
      break;
    case "estimate":
      closeDialog();
      setMode("simulate");
      showSummary();
      $("assumption").focus();
      break;
    case "final":
      setMode("final");
      if (getResult().remaining) jumpMissing();
      else openDetails();
      break;
    default:
      if (action) dialogAction(action, button);
  }
});

restore();
render();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast(t("Offline cache unavailable.", "無法使用離線快取。")));
}
