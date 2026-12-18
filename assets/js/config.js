// ──────────────────────────────────────────────────────────────────────────
// config.js — Grade scales, components, criteria, import targets
// ──────────────────────────────────────────────────────────────────────────

const GRADES = [
  { letter: "A+", points: 4.30 },
  { letter: "A",  points: 4.00 },
  { letter: "A-", points: 3.70 },
  { letter: "B+", points: 3.30 },
  { letter: "B",  points: 3.00 },
  { letter: "B-", points: 2.70 },
  { letter: "C+", points: 2.30 },
  { letter: "C",  points: 2.00 },
  { letter: "C-", points: 1.70 },
  { letter: "D",  points: 1.00 },
  { letter: "F",  points: 0.00 },
];

const SCALE = [
  { min: 4.15, letter: "A+" },
  { min: 3.85, letter: "A" },
  { min: 3.50, letter: "A-" },
  { min: 3.15, letter: "B+" },
  { min: 2.85, letter: "B" },
  { min: 2.50, letter: "B-" },
  { min: 2.15, letter: "C+" },
  { min: 1.85, letter: "C" },
  { min: 1.35, letter: "C-" },
  { min: 0.50, letter: "D" },
  { min: 0.00, letter: "F" },
];

const IMPORT_TARGETS = {
  advisor: [
    { id: "adv_prop_c1", index: 1 },
    { id: "adv_prop_c2", index: 0 },
    { id: "adv_prop_c3", index: 2 },
    { id: "adv_prog_c1", index: 6 },
    { id: "adv_prog_c2", index: 5 },
    { id: "adv_prog_c3", index: 7 },
    { id: "adv_oral_c1", index: 10 },
    { id: "adv_oral_c2", index: 11 },
    { id: "adv_oral_c3", index: 12 },
    { id: "adv_final_c1", index: 15 },
    { id: "adv_final_c2", index: 14 },
    { id: "adv_final_c3", index: 16 },
    { id: "adv_ethics_c1", index: 23 },
    { id: "adv_ethics_c2", index: 24 },
    { id: "adv_ethics_c3", index: 25 },
  ],
  reader: [
    { id: "read_prop_c1", index: 1 },
    { id: "read_prop_c2", index: 0 },
    { id: "read_prop_c3", index: 2 },
    { id: "read_prog_c1", index: 6 },
    { id: "read_prog_c2", index: 5 },
    { id: "read_prog_c3", index: 7 },
    { id: "read_oral_c1", index: 10 },
    { id: "read_oral_c2", index: 11 },
    { id: "read_oral_c3", index: 12 },
    { id: "read_final_c1", index: 15 },
    { id: "read_final_c2", index: 14 },
    { id: "read_final_c3", index: 16 },
    { id: "read_video_c1", index: 20 },
    { id: "read_video_c2", index: 19 },
  ],
};

// Both tracks share the same weights for 2024–25 through 2026–27.
// Labels are [English, Traditional Chinese, optional thesis labels].
const YEARS = [2026, 2025, 2024];
const ROLES = {advisor: .6, reader: .4};
const clarity = ["Structure, readability and use of English", "表達、組織及英語水平"];
const techniques = ["Application of software engineering practices", "軟件工程技術", "Research approach and analytical methods", "研究方法及分析"];
const RUBRIC = [
  ["prop", "file", ["Project Proposal", "項目計劃書", "Thesis Proposal", "論文計劃書"], .05, .05, [
    [.6, ["The problem, goals and proposed approach", "目標、方法及背景"]],
    [.3, clarity], [.1, ["Plan for the next stages", "後續工作計劃"]]
  ]],
  ["ethics", "shield", ["Individual Essay on Ethics", "個人倫理短文"], .05, 0, [
    [.4, ["Substance of the argument", "論述內容"]], [.3, ["How clearly ideas are explained", "表達清晰度"]], [.3, ["Connection to the topic", "與題目的關聯"]]
  ]],
  ["prog", "chart", ["Project Progress Report", "項目進度報告", "Thesis Progress Report", "論文進度報告"], .2, .15, [
    [.6, ["Progress made so far", "已完成的工作"]], [.3, clarity], [.1, techniques]
  ]],
  ["final", "book", ["Final Project Report", "項目總結報告", "Final Thesis Report", "畢業論文"], .35, .35, [
    [.6, ["Outcomes of the work", "研究成果"]], [.3, clarity], [.1, techniques]
  ]],
  ["oral", "mic", ["Oral Presentation", "口頭匯報", "Thesis Defense", "論文答辯"], .3, .4, [
    [.4, ["Demonstration of the project in action", "項目示範", "Explanation of the findings", "研究成果展示"]],
    [.4, ["Speaking, audience engagement, visual aids and pacing", "演說、互動、投影片及時間控制"]],
    [.2, ["Responses to questions", "回答質素"]]
  ]],
  ["monthly", "calendar", ["Monthly Reports", "每月報告"], .05, 0, [
    [1/3, ["October", "十月"]], [1/3, ["November", "十一月"]], [1/3, ["December / January", "十二月／一月"]]
  ]],
  ["video", "video", ["Poster or Preview Video", "海報展示／預告片"], 0, .05, [
    [.5, ["Visual clarity and organisation", "清晰度及表達"]], [.5, ["How well the main ideas come across", "傳達的資訊"]]
  ]]
];

const components = Object.keys(ROLES).flatMap(role =>
  RUBRIC.map(([key, icon, label, advisor, reader, criteria]) => {
    const id = (role === "advisor" ? "adv_" : "read_") + key;
    return {
      id, role, icon, label, weight: role === "advisor" ? advisor : reader,
      criteria: criteria.map(([weight, label], i) => ({weight, label, id: id + "_c" + (i+1)}))
    };
  }).filter(c => c.weight)
);
const fields = components.flatMap(c => c.criteria);
const points = Object.fromEntries(GRADES.map(g => [g.letter, g.points]));
