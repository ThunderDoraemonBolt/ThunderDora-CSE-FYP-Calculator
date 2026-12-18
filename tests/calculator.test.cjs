const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const src = ["config", "core", "parser"]
  .map((name) => fs.readFileSync(path.join(__dirname, "../assets/js", name + ".js"), "utf8"))
  .join("\n");
const { calculate, pointsToLetter, fields, targetFor, parseFypms, components, SCALE, GRADES } =
  vm.runInNewContext(
    src + "\n({calculate, pointsToLetter, fields, targetFor, parseFypms, components, SCALE, GRADES})",
  );
const fill = (advisor, reader) =>
  Object.fromEntries(fields.map(({ id }) => [id, id.startsWith("adv_") ? advisor : reader]));

test("32 unique criteria with normalized weights", () => {
  assert.equal(new Set(fields.map((f) => f.id)).size, 32);
  for (const role of ["advisor", "reader"]) {
    const parts = components.filter((c) => c.role === role);
    assert.equal(parts.reduce((n, c) => n + c.weight, 0).toFixed(6), "1.000000");
    for (const c of parts) assert.equal(c.criteria.reduce((n, f) => n + f.weight, 0).toFixed(6), "1.000000");
  }
});
test("reference example with complete assessments", () => {
  const r = calculate(fill("A", "B"), "final");
  assert.equal(r.score, 3.6);
  assert.equal(pointsToLetter(r.score), "A-");
  assert.equal(r.roles.advisor.contribution.toFixed(4), "2.4000");
  assert.equal(r.roles.reader.contribution.toFixed(4), "1.2000");
  assert.equal(r.remaining, 0);
  assert.equal(targetFor(r, "A").status, "missed");
  assert.equal(targetFor(r, "A-").status, "met");
});
test("every grade, every lower threshold and its predecessor", () => {
  for (const g of GRADES) assert.equal(calculate(fill(g.letter, g.letter)).score, g.points);
  for (const [i, g] of SCALE.entries()) {
    assert.equal(pointsToLetter(g.min), g.letter);
    if (g.min) assert.equal(pointsToLetter(g.min - 0.0001), SCALE[i + 1].letter);
  }
  assert.equal(pointsToLetter(3.4999), "B+");
  assert.equal(pointsToLetter(3.49995), "A-");
});
test("blank, F, incomplete final, current and assumed grades", () => {
  const grades = { adv_prop_c1: "F", read_prop_c1: "A" };
  assert.equal(calculate({}).score, null);
  assert.equal(calculate({ adv_prop_c1: "F" }).score, 0);
  assert.equal(calculate(grades, "final").score, null);
  const r = calculate(grades);
  assert.equal(r.remaining, 0.97);
  assert.equal(r.score, 1.6);
  assert.equal(r.count, 2);
  assert.equal(calculate(grades, "simulate", "B").score, 2.958);
  assert.equal(calculate({}, "simulate", "F").score, 0);
  assert.equal(calculate({ adv_monthly_c1: "A+" }).earned, 0.043);
  assert.equal(Object.keys(grades).length, 2);
});
test("required grades use actual remaining weight and round up", () => {
  const r = { earned: 2.1, remaining: 0.4 };
  assert.equal(targetFor(r, "A").status, "impossible");
  assert.equal(targetFor(r, "A-").required, 3.5);
  assert.equal(targetFor(r, "B+").required, 2.625);
  assert.equal(targetFor(calculate({ adv_prop_c1: "B+" }), "A-").required, 3.5037);
  assert.equal(targetFor(calculate(fill("A", undefined)), "A+").status, "impossible");
});
const row = (role, grade = "A (4.00)", student = "12345678") => {
  const cells = Array(28).fill("");
  const indexes = [0, 1, 2, 5, 6, 7, 10, 11, 12, 14, 15, 16];
  if (role === "Advisor") indexes.push(23, 24, 25);
  if (role === "Reader") indexes.push(19, 20);
  for (const i of indexes) cells[i] = grade;
  return [student, role, ...cells].join("\t");
};
test("FYPMS import handles reversed rows and independent monthly reports", () => {
  const raw = [
    row("Reader", "B (3.00)"),
    row("Advisor"),
    ...["Oct", "Nov", "Dec/Jan"].map((m) => "Monthly Report " + m + " A (4.00)"),
  ].join("\n");
  const result = parseFypms(raw);
  assert.equal(result.uncertain, false);
  assert.deepEqual({ ...result.grades }, fill("A", "B"));
  assert.ok(!JSON.stringify(result).includes("12345678"));
});
test("sparse rows keep empty tabs, mismatched or conflicting grades are flagged", () => {
  const raw = "12345678\tAdvisor\t\tA (4.00)\tA (2.00)\t--\t--\tF (0.00)";
  const r = parseFypms(raw);
  assert.deepEqual({ ...r.grades }, { adv_prop_c1: "A", adv_prog_c2: "F" });
  assert.ok(r.invalid.has("adv_prop_c3"));
  assert.equal(parseFypms(row("Other")).uncertain, true);
  assert.equal(parseFypms(row("Advisor") + "\n" + row("Advisor", "A-")).invalid.size, 15);
});
test("no cross-student or cross-role grade leakage", () => {
  assert.equal(parseFypms("not a grade").error, "empty");
  assert.equal(parseFypms(row("Advisor") + "\n" + row("Reader", "B", "23456789")).error, "multiple");
  const r = parseFypms(row("Reader"));
  assert.equal(Object.keys(r.grades).length, 14);
  assert.ok(!r.grades.adv_prop_c1);
});

test("uncertain imports stay reviewable and short monthly grades are recognized", () => {
  const malformed = parseFypms("12345678\tAdvisor\tA (3.00)");
  assert.ok(malformed.invalid.has("adv_prop_c2"));
  const monthly = parseFypms("Monthly Report Oct B+\nMonthly Report November A−");
  assert.equal(monthly.grades.adv_monthly_c1, "B+");
  assert.equal(monthly.grades.adv_monthly_c2, "A-");
  assert.equal(parseFypms(row("Advisor").replace("Advisor", "Faculty")).uncertain, true);
});
