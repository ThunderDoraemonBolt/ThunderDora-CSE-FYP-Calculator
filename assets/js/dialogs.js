// Move the single live summary between the desktop rail and mobile sheet.
function releaseDialog() {
  if (modal.contains($("summary"))) $("rail").append($("summary"));
  if (modal.contains($("notice"))) document.body.append($("notice"));
  modal.replaceChildren();
}
function closeDialog() {
  if (modal.open) modal.close();
  releaseDialog();
}
modal.addEventListener("close", () => {
  if (!modal.open) releaseDialog();
});
modal.addEventListener("click", (e) => {
  if (e.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    closeDialog();
});

function show(title, body, sheet = false) {
  releaseDialog();
  modal.classList.toggle("sheet", sheet);
  modal.innerHTML = `<div class="row dialogTitle"><h2 id="modalTitle">${title}</h2>
    ${tool("close", "close", t("Close", "關閉"))}</div><div id="body">${body}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector("button").focus();
}

function showSummary() {
  if (getComputedStyle($("rail")).display !== "none") return;
  show(t("Live results", "即時結果"), "", true);
  $("body").append($("summary"));
}

function resources() {
  const url = "https://cse.hkust.edu.hk/ug/fyp/";
  const year = "?fyp_year=" + prefs.year + "-" + (prefs.year + 1);
  return `<div class="resources">
    <a href="${gradingUrl()}" target="_blank" rel="noopener">${t("Official grading scheme", "官方評分準則")} ${icon("external")}</a>
    <a href="https://fypms.cse.ust.hk/${prefs.year}/" target="_blank" rel="noopener">FYPMS ${yearLabel(prefs.year)} ${icon("external")}</a>
    <a href="${url}${year}" target="_blank" rel="noopener">${t("FYP / FYT information", "畢業項目及論文資訊")} ${icon("external")}</a></div>`;
}

function reference() {
  const result = getResult();
  const grade = result.score == null ? "" : pointsToLetter(result.score);
  show(
    t("Grade reference", "成績對照表"),
    `
    <p>${t("These cutoffs are estimates. The calculator rounds the score to four decimal places before assigning a grade.", "分數界線僅供參考。計算器先將分數四捨五入至小數點後四位，再換算等級。")}</p>
    <table><thead><tr><th>${t("Grade", "等級")}</th><th>${t("Points", "分數")}</th><th>${t("Range", "範圍")}</th></tr></thead><tbody>
    ${SCALE.map(
      (
        { letter, min },
        i,
      ) => `<tr class="${grade === letter ? "selected" : ""}"><th>${letter}</th><td>${points[letter].toFixed(2)}</td>
      <td>${fmt(min)} ≤ ${t("score", "分數")} ${i ? "&lt; " + fmt(SCALE[i - 1].min) : "≤ 4.3000"}</td></tr>`,
    ).join("")}
    </tbody></table>
    <h3>${track()} · ${yearLabel(prefs.year)}</h3>
    <table class="weights"><thead><tr><th>${t("Component", "項目")}</th><th>${roleName("advisor")}</th><th>${roleName("reader")}</th><th>${t("Overall", "總比重")}</th></tr></thead><tbody>
    ${RUBRIC.map(([, , name, a, b]) => {
      const weight = a * ROLES.advisor + b * ROLES.reader;
      return `<tr><td>${label(name)}</td><td>${a ? pct(a) : "—"}</td><td>${b ? pct(b) : "—"}</td><td>${pct(weight)}<div class="bar"><div style="width:${pct(weight / 0.35)}"></div></div></td></tr>`;
    }).join("")}</tbody></table>${resources()}`,
  );
}

function settings() {
  show(
    t("Settings", "設定"),
    `
    <label class="row">${t("Programme", "課程")}<select id="track"><option>FYP</option><option ${prefs.thesis ? "selected" : ""}>FYT</option></select></label>
    <label><input type="checkbox" id="collapse" ${prefs.collapse ? "checked" : ""}> ${t("Collapse completed components", "自動收合已完成的項目")}</label>
    <label><input type="checkbox" id="autosave" ${autosave ? "checked" : ""}> ${t("Save drafts on this device", "在此裝置儲存草稿")}</label>
    <p>${t("Saves your grades, scenarios and preferences in this browser. Leave off on shared devices. Turning this off deletes the saved draft.", "在此瀏覽器儲存成績、情境及設定。共用裝置請勿啟用。停用後將刪除已儲存的草稿。")}</p>
    <div class="buttons"><button class="secondary" data-action="deleteDraft">${t("Delete saved draft", "刪除已儲存的草稿")}</button>
    <button class="primary" id="applySettings">${t("Apply settings", "套用設定")}</button></div>`,
  );
  $("applySettings").onclick = () => {
    prefs.thesis = $("track").value === "FYT";
    prefs.collapse = $("collapse").checked;
    if (autosave && !$("autosave").checked) deleteDraft();
    else autosave = $("autosave").checked;
    closeDialog();
    render();
  };
}
function deleteDraft() {
  autosave = false;
  try {
    localStorage.removeItem(storageKey);
    sessionStorage.removeItem("fypFormState");
    $("autosave").checked = false;
    toast(t("Saved draft deleted. Autosave off.", "草稿已刪除，自動儲存已停用。"));
  } catch {
    toast(t("Storage is unavailable.", "無法使用儲存空間。"));
  }
}

function quickFill() {
  show(
    t("Quick fill", "快速填寫"),
    `
    <label class="row">${t("Grade", "等級")} <select id="fillGrade">${options("A-")}</select></label>
    <label class="row">${t("Apply to", "套用至")}<select id="scope">
      <option value="">${t("Both assessments", "所有評分項目")}</option>
      <option value="advisor">${roleName("advisor")}</option><option value="reader">${roleName("reader")}</option>
    </select></label>
    <div class="buttons"><button class="primary" id="empty">${t("Fill empty fields", "只填空格")}</button>
    <button class="secondary" id="all">${t("Set all grades", "設定所有成績")}</button></div>
    <hr><button class="link" id="matching">${icon("copy")} ${t("Copy matching Advisor grades to Reader", "將指導老師的相應成績複製至評閱老師")}</button>`,
  );
  function fill(onlyEmpty) {
    const patch = {};
    for (const c of components)
      if (!$("scope").value || c.role === $("scope").value) {
        for (const { id } of c.criteria)
          if (!onlyEmpty || !current().grades[id]) patch[id] = $("fillGrade").value;
      }
    closeDialog();
    change(patch);
  }
  $("empty").onclick = () => fill(true);
  $("all").onclick = () => fill(false);
  $("matching").onclick = () => {
    const patch = {};
    for (const { id } of IMPORT_TARGETS.reader) {
      const value = current().grades[id.replace("read_", "adv_")];
      if (value) patch[id] = value;
    }
    closeDialog();
    change(patch);
    if (!Object.keys(patch).length) toast(t("No matching grades yet.", "尚無相應成績。"));
  };
}

function scenariosDialog() {
  show(
    t("Compare scenarios", "比較情境"),
    `<p>${t("Duplicate the current scenario to try changes independently. Scores use each scenario’s calculation mode.", "複製目前情境即可獨立修改。成績按各情境的計算模式顯示。")}</p>
    ${scenarios
      .map((s, i) => {
        const r = getResult(s);
        return `<div class="scenario ${i === active ? "selected" : ""}">
        <div class="row"><b>${t("Scenario ", "情境 ")}${i + 1} · ${r.count}/32</b>
          <strong>${r.score == null ? "—" : pointsToLetter(r.score) + " · " + fmt(r.score)}</strong></div>
        <p>${modeLabel(r, s)}<br>${roleName("advisor")} ${fmt(r.roles.advisor.score)} · ${roleName("reader")} ${fmt(r.roles.reader.score)}</p>
        <div class="row"><button class="link" data-switch="${i}">${i === active ? t("Editing", "編輯中") : t("Edit", "編輯")}</button>
        ${scenarios.length > 1 ? `<button data-remove="${i}">${t("Delete", "刪除")}</button>` : ""}</div>
      </div>`;
      })
      .join("")}
    <button class="primary" id="duplicate">${icon("copy")} ${t("Duplicate current scenario", "複製目前情境")}</button>`,
  );
  function switchTo(i) {
    active = i;
    back = [];
    forward = [];
    validating = false;
    closeDialog();
    render();
  }
  $("duplicate").onclick = () => {
    scenarios.push(structuredClone(current()));
    switchTo(scenarios.length - 1);
    toast(t("Editing scenario ", "正在編輯情境 ") + (active + 1));
  };
  modal.querySelectorAll("[data-switch]").forEach((el) => (el.onclick = () => switchTo(+el.dataset.switch)));
  modal.querySelectorAll("[data-remove]").forEach(
    (el) =>
      (el.onclick = () => {
        const i = +el.dataset.remove;
        confirmChange(t("Delete scenario ", "刪除情境 ") + (i + 1) + "?", () => {
          scenarios.splice(i, 1);
          switchTo(Math.max(0, active - (i <= active ? 1 : 0)));
        });
      }),
  );
}

function targets() {
  const r = getResult();
  const statuses = {
    met: t("Reached", "已達標"),
    missed: t("Below target", "未達標"),
    possible: t("Achievable", "可達標"),
    impossible: t("Impossible", "無法達標"),
  };
  show(
    t("Target grade simulator", "目標成績模擬"),
    `
    <p>${t("Earned contribution", "已取得分數")} <b>${fmt(r.earned)}</b> · ${t("Remaining weight", "餘下比重")} <b>${pct(r.remaining)}</b></p>
    <p>${t("The required average uses only entered grades and rounds up to four decimals. Select a target to track it.", "所需平均分只計算已輸入的成績，並向上取至四位小數。選擇目標以追蹤進度。")}</p>
    <table><thead><tr><th>${t("Target", "目標")}</th><th>${t("Average needed", "所需平均分")}</th><th>${t("Status", "狀態")}</th></tr></thead><tbody>
    ${SCALE.slice(0, -1)
      .map((g) => {
        const result = targetFor(r, g.letter);
        return `<tr class="${g.letter === current().target ? "selected" : ""}"><td><button class="link" data-goal="${g.letter}">${g.letter}</button></td>
        <td>${fmt(result.required)}</td><td>${statuses[result.status]}</td></tr>`;
      })
      .join("")}</tbody></table>
    <button class="primary" data-action="${r.remaining ? "estimate" : "scenarios"}">${r.remaining ? t("Estimate remaining grades", "模擬餘下成績") : t("Compare scenarios", "比較情境")}</button>`,
  );
  modal.querySelectorAll("[data-goal]").forEach(
    (b) =>
      (b.onclick = () => {
        $("target").value = current().target = b.dataset.goal;
        update();
        closeDialog();
        toast($("needed").textContent);
      }),
  );
}

function startImport() {
  show(
    t("Import from FYPMS", "從 FYPMS 匯入"),
    `
    <label class="row">${t("1. Academic year", "1. 學年")} <select id="importYear">${yearOptions()}</select></label>
    <h3>2. <a id="system" target="_blank" rel="noopener">${t("Open FYPMS", "開啟 FYPMS")} ${icon("external", 15)}</a></h3>
    <p>${t("Sign in on FYPMS and open your score page. Copy the score table and paste it below. Use Ctrl+A, Ctrl+C, Ctrl+V or ⌘A, ⌘C, ⌘V on Mac.", "在 FYPMS 登入並開啟成績頁面，複製成績表後貼於下方。請用 Ctrl+A、Ctrl+C、Ctrl+V，Mac 請用 ⌘A、⌘C、⌘V。")}</p>
    <textarea id="paste" autocomplete="off" spellcheck="false" aria-label="FYPMS" placeholder="${t("Paste your score page here…", "將成績頁面貼於此處…")}"></textarea>
    <div id="parseError" role="alert"></div>
    <p>${t("Grades are processed locally in your browser. Pasted text is discarded after parsing.", "所有成績只在瀏覽器內處理。分析後即刪除貼上的原文。")}</p>
    <button id="preview" class="primary">${t("Preview grades", "預覽成績")} ${icon("next")}</button>`,
  );
  const year = $("importYear");
  year.onchange = () => ($("system").href = "https://fypms.cse.ust.hk/" + year.value + "/");
  year.onchange();
  $("preview").onclick = () => {
    const result = parseFypms($("paste").value);
    $("paste").value = "";
    if (result.error) {
      $("parseError").textContent =
        result.error === "multiple"
          ? t(
              "Multiple student IDs found. Paste one student’s rows only.",
              "偵測到多個學生編號。請只貼上一位學生的資料。",
            )
          : t(
              "No grades found. Copy the score table including student ID, evaluator and grade columns.",
              "找不到成績。請複製包含學生編號、評分者及成績的表格。",
            );
      return;
    }
    previewImport(result, Number(year.value));
  };
}

function previewImport({ grades, invalid, uncertain }, year) {
  const recognized = Object.keys(grades).length;
  show(
    t("Review grades", "核對成績"),
    `
    <p>${yearLabel(year)} · ${recognized} ${t("recognized", "項已識別")} · ${fields.length - recognized - invalid.size} ${t("missing", "項缺漏")} · ${invalid.size} ${t("unrecognized", "項未能識別")}</p>
    ${uncertain ? `<p class="warn">${t("Evaluator roles were inferred. Check Advisor and Reader before applying.", "評分者身分為推測所得，請核對指導老師及評閱老師。")}</p>` : ""}
    <button class="link" id="swap">${t("Swap shared Advisor and Reader grades", "互換雙方共同項目的成績")}</button>
    <div class="preview">
    ${components
      .map(
        (c) => `<h4>${roleName(c.role)} · ${label(c.label)}</h4>
      ${c.criteria
        .map(
          ({
            id,
            label: name,
          }) => `<label class="row ${invalid.has(id) ? "warn" : grades[id] ? "recognized" : ""}">
        <span>${label(name)} ${invalid.has(id) ? t("(check)", "（請核對）") : ""}
        ${current().grades[id] ? `<small>${t("Current", "目前")} ${current().grades[id]}</small>` : ""}</span>
        <select id="p_${id}">${options(grades[id], "—")}</select></label>`,
        )
        .join("")}`,
      )
      .join("")}
    </div>
    <label ${getResult().count ? "" : "hidden"}><input id="replace" type="checkbox"> ${t("Allow replacing existing grades", "允許覆寫已有成績")}</label>
    <div class="buttons"><button class="secondary" data-action="import">${t("Paste again", "重新貼上")}</button>
    <button class="primary" id="applyImport"></button></div>`,
  );
  function changes() {
    const patch = {};
    for (const { id } of fields) {
      const letter = $("p_" + id).value;
      const prev = current().grades[id];
      if (letter && letter !== prev && (!prev || $("replace").checked)) patch[id] = letter;
    }
    return patch;
  }
  function refresh() {
    for (const { id } of fields) {
      const input = $("p_" + id);
      input.closest("label").classList.toggle("recognized", !!input.value);
      input.closest("label").classList.toggle("warn", invalid.has(id) && !input.value);
    }
    const n = Object.keys(changes()).length;
    $("applyImport").textContent = t("Apply grades", "套用成績") + " (" + n + ")";
    $("applyImport").disabled = !n;
  }
  $("body").onchange = refresh;
  $("swap").onclick = () => {
    for (const { id } of IMPORT_TARGETS.reader) {
      const a = $("p_" + id.replace("read_", "adv_")),
        b = $("p_" + id);
      if (a) [a.value, b.value] = [b.value, a.value];
    }
    refresh();
  };
  refresh();
  $("applyImport").onclick = () => {
    const patch = changes();
    closeDialog();
    setYear(year);
    change(patch);
    toast(t("Imported grades", "已匯入成績") + " · " + Object.keys(patch).length);
  };
}

function modeLabel(r, s = current()) {
  if (!r.remaining || s.mode === "final") return t("Estimated final grade", "預計最終成績");
  return r.simulated
    ? t("Simulation", "模擬成績") + " (" + s.assumption + ")"
    : t("Current average", "目前平均分");
}
function openDetails() {
  const r = getResult();
  const score = r.score == null ? "—" : pointsToLetter(r.score) + "  " + fmt(r.score);
  const title = productName() + " · " + yearLabel(prefs.year);
  const caption = modeLabel(r) + " · " + r.count + "/32 · " + pct(1 - r.remaining) + t(" graded", " 已評分");
  const lines = Object.entries(r.roles).map(([role, val]) => [
    roleName(role) + " " + pct(ROLES[role]),
    fmt(val.score),
    fmt(val.contribution),
  ]);
  const explanation = r.simulated
    ? t("Empty grades assumed to be ", "空白成績假設為 ") + current().assumption
    : r.remaining
      ? t(
          "Role scores average completed work. Contributions use actual graded weight.",
          "各評分者分數為已完成部分的平均分，貢獻按實際已評分比重計算。",
        )
      : t("Weighted final score", "加權總分");
  const formula =
    !r.simulated && r.remaining && r.score != null
      ? fmt(r.earned) + " ÷ " + pct(1 - r.remaining) + " = " + fmt(r.score)
      : r.score == null
        ? t("Complete all grades to calculate.", "請完成所有成績。")
        : lines[0][2] + " + " + lines[1][2] + " = " + fmt(r.score);
  const heading = [t("Assessment", "評分"), t("Score", "分數"), t("Contribution", "貢獻")];
  const note = t("Unofficial estimate", "非官方估算");
  const output = [
    title,
    caption,
    score,
    heading.join("   "),
    ...lines.map((row) => row.join("   ")),
    formula,
    explanation,
    note,
  ];
  show(
    t("Grade breakdown", "成績詳情"),
    `<div class="result">
    ${title}<h2>${score}</h2>${caption}</div>
    <table><thead><tr>${heading.map((x) => `<th>${x}</th>`).join("")}</tr></thead>
    <tbody>${lines.map((row) => `<tr>${row.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <b>${formula}</b><p>${explanation}</p><p>${note}</p>
    <div class="buttons"><button class="primary" data-action="close">${t("Edit grades", "修改成績")}</button>
    <button class="secondary" data-action="scenarios">${t("Compare scenarios", "比較情境")}</button>
    <button class="secondary" id="copy">${icon("copy", 15)} ${t("Copy", "複製")}</button>
    <button class="secondary" id="png">PNG</button>
    <button class="secondary" id="pdf">${t("Print / Save PDF", "列印／儲存 PDF")}</button>
    <button class="link" data-action="reset">${t("Start over", "重新開始")}</button></div>`,
  );
  $("pdf").onclick = () => window.print();
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.join("\n"));
      toast(t("Copied", "已複製"));
    } catch {
      const text = document.createElement("textarea");
      text.value = output.join("\n");
      $("body").append(text);
      text.select();
    }
  };
  $("png").onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 850;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#38246b";
    ctx.fillRect(0, 0, 1280, 850);
    output.forEach((text, i) => {
      ctx.fillStyle = i === 2 ? "#ffcf75" : "white";
      ctx.font = i === 2 ? "bold 70px sans-serif" : "32px sans-serif";
      ctx.fillText(text, 70, 85 + i * 85, 1140);
    });
    const link = document.createElement("a");
    link.href = canvas.toDataURL();
    link.download = track() + "-estimate.png";
    link.click();
  };
}

function confirmChange(title, callback) {
  show(
    title,
    `<div class="buttons"><button class="secondary" data-action="close">${t("Cancel", "取消")}</button>
    <button class="primary" id="confirm">${t("Confirm", "確認")}</button></div>`,
  );
  $("confirm").onclick = () => {
    closeDialog();
    callback();
  };
}

function dialogAction(action) {
  switch (action) {
    case "close":
      closeDialog();
      break;
    case "settings":
      settings();
      break;
    case "deleteDraft":
      deleteDraft();
      break;
    case "disclaimer":
      show(t("Disclaimer", "免責聲明"), `
        <p>${t("This calculator is an independent, unofficial project developed by ThunderDora for educational and informational purposes.", "本計算器由 ThunderDora 獨立開發，屬非官方項目，僅供教育及資訊用途。")}</p>
        <p>${t("This website is not affiliated with, authorized, sponsored or endorsed by The Hong Kong University of Science and Technology (HKUST) or its Department of Computer Science and Engineering.", "本網站與香港科技大學（HKUST）及其計算機科學與工程學系並無任何隸屬關係，亦未獲其授權、贊助或認可。")}</p>
        <p>${t("All calculated grades are estimates based on publicly available grading information and stated calculation assumptions. Actual grades may differ. Please refer to official university records for confirmed results.", "所有成績均根據公開的評分資料及列明的計算假設估算。實際成績可能有所不同，請以大學正式紀錄為準。")}</p>
        <p>${t("All third-party names, trademarks and intellectual property belong to their respective owners.", "所有第三方名稱、商標及知識產權均屬其各自擁有人所有。")}</p>`);
      break;
    case "privacy":
      show(t("Privacy Notice", "私隱聲明"), `
        <p>${t("All grade calculations and imported assessment information are processed locally in your browser. No university login credentials are required, and no assessment data is transmitted to our servers.", "所有成績計算及匯入的評分資料均在你的瀏覽器內處理。本計算器無需大學登入資料，亦不會將評分資料傳送到伺服器。")}</p>
        <p>${t("Sign in only on the university’s FYPMS site to retrieve grades. Never paste a password here. The calculator discards pasted text after parsing or closing the import window.", "如需查閱成績，請只在大學的 FYPMS 網站登入。切勿在此貼上密碼。計算器會在分析後或關閉匯入視窗時清除原文。")}</p>
        <p>${t("Draft saving is off by default. If enabled, this browser stores your grades, scenarios and preferences. Use Settings to delete the saved draft, then close the tab to clear your working copy.", "草稿儲存預設為關閉。啟用後，此瀏覽器會儲存成績、情境及設定。可在設定中刪除草稿，再關閉分頁清除目前的資料。")}</p>
        <p>${t("The offline cache holds application files only. External links open other sites with their own privacy policies.", "離線快取只儲存應用程式檔案。外部連結所指向的網站各有其私隱政策。")}</p>`);
      break;
    case "reference":
      reference();
      break;
    case "resources":
      show(t("Official resources", "官方資源"), resources());
      break;
    case "help":
      show(
        t("How it works", "使用方法"),
        `
      <p>${t("Import from FYPMS or expand an assessment and select a letter for each criterion. Quick fill applies a single grade to many fields.", "從 FYPMS 匯入或展開各項目，選擇各項成績。快速填寫可一次填寫多個欄位。")}</p>
      <p>${t("Each grade contributes its points × criterion weight × component weight × assessor weight. Advisor grades count for 60% and Reader grades for 40%.", "每項得分為分數 × 準則比重 × 項目比重 × 評分者比重。指導老師佔 60%，評閱老師佔 40%。")}</p>
      <p>${t("Choose Current average to divide earned points by graded weight, Final estimate to require all 32 grades, or Simulation to assume a grade for every blank. The target always uses entered grades only.", "目前平均分為已取得分數除以已評分比重。最終估算需填寫全部 32 項。模擬成績會為空格假設指定等級。目標成績只採用已輸入的分數。")}</p>
      <p>${t("Undo with Ctrl/⌘+Z and redo with Ctrl/⌘+Shift+Z. Use Settings to choose FYT or enable local drafts.", "按 Ctrl/⌘+Z 復原，Ctrl/⌘+Shift+Z 重做。在設定內選擇 FYT 或啟用本機草稿。")}</p>
      <button class="link" data-action="reference">${t("Grade reference", "成績對照表")} ${icon("next")}</button>`,
      );
      break;
    case "import":
      startImport();
      break;
    case "quick":
      quickFill();
      break;
    case "summary":
      showSummary();
      break;
    case "simulate":
      targets();
      break;
    case "details":
      openDetails();
      break;
    case "scenarios":
      scenariosDialog();
      break;
    case "reset":
      confirmChange(t("Clear all grades in this scenario?", "清除此情境的所有成績？"), () => {
        change(Object.fromEntries(fields.map((f) => [f.id, ""])));
        setMode("current");
      });
      break;
    case "example": {
      const loadExample = () =>
        change(Object.fromEntries(fields.map((f) => [f.id, f.id.startsWith("adv_") ? "A" : "B"])));
      if (getResult().count)
        confirmChange(t("Replace these grades with the example?", "以範例取代目前成績？"), loadExample);
      else loadExample();
      break;
    }
  }
}
