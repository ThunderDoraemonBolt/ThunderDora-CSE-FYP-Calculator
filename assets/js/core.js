// Pure calculations. A blank is ungraded, while F always counts toward completion.
function normalizeScore(n) {
  return Math.round(n * 10000 + 1e-9) / 10000;
}

function pointsToLetter(score) {
  return SCALE.find((s) => normalizeScore(score) >= s.min).letter;
}

function calculate(grades, mode = "current", assumption = "B+") {
  const roles = {};
  const parts = {};
  let earned = 0,
    weight = 0,
    count = 0;
  for (const [role, ratio] of Object.entries(ROLES)) {
    let total = 0,
      covered = 0,
      entered = 0,
      size = 0;
    for (const c of components.filter((c) => c.role === role)) {
      let sum = 0,
        done = 0;
      for (const field of c.criteria) {
        size++;
        const value = points[grades[field.id]];
        if (typeof value !== "number") continue;
        sum += value * field.weight;
        covered += c.weight * field.weight;
        done++;
      }
      parts[c.id] = { done, score: done === c.criteria.length ? normalizeScore(sum) : null };
      total += sum * c.weight;
      entered += done;
    }
    const contribution = total * ratio;
    earned += contribution;
    weight += ratio * covered;
    count += entered;
    roles[role] = { entered, size, covered, earned: contribution, score: covered ? total / covered : null };
  }
  const remaining = normalizeScore(1 - weight);
  const simulated = mode === "simulate" && remaining > 0;
  const score = simulated
    ? earned + points[assumption] * remaining
    : !weight || (remaining && mode === "final")
      ? null
      : earned / weight;
  for (const [name, role] of Object.entries(roles)) {
    if (simulated) role.score = role.earned / ROLES[name] + points[assumption] * (1 - role.covered);
    role.contribution = simulated ? role.score * ROLES[name] : role.earned;
  }
  return {
    roles,
    parts,
    count,
    remaining,
    earned: normalizeScore(earned),
    score: score === null ? null : normalizeScore(score),
    simulated,
  };
}

function targetFor({ earned, remaining }, letter) {
  const threshold = SCALE.find((s) => s.letter === letter).min;
  const gap = normalizeScore(threshold - earned);
  if (gap <= 0) return { status: "met", required: 0 };
  if (!remaining) return { status: "missed", required: null };
  // Round up so the suggested minimum never falls short of the threshold.
  const required = Math.ceil((gap / remaining) * 10000 - 1e-8) / 10000;
  return { required, status: required > points["A+"] ? "impossible" : "possible" };
}
