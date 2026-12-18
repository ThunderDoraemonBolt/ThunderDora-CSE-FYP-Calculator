// FYPMS pastes use positional columns. Keep empty tab cells so later grades
// never slide into a different criterion. Only return known field IDs and letters.
function parseGradeToken(text) {
  const token = (text || "").trim().toUpperCase().replace(/[−–]/g, "-");
  if (!token || /^(?:-+|N\/A|NIL|PENDING)$/.test(token)) return null;
  const match = token.match(/^([A-F][+-]?)\s*(?:\((\d+(?:\.\d+)?)\))?$/);
  if (!match || !Object.hasOwn(points, match[1])) return false;
  if (match[2] && Number(match[2]) !== points[match[1]]) return false;
  return match[1];
}

function parseFypms(raw) {
  const grades = {},
    invalid = new Set(),
    ids = new Set(),
    rows = [];
  let uncertain = false;
  function add(id, grade) {
    if (grade == null || invalid.has(id)) return;
    if (!grade || (grades[id] && grades[id] !== grade)) {
      invalid.add(id);
      delete grades[id];
    } else grades[id] = grade;
  }
  for (const line of raw.split(/\r?\n/)) {
    const cells = (line.includes("\t") ? line.split("\t") : line.split(/ {2,}/)).map((s) => s.trim());
    const pos = cells.findIndex((s) => /^\d{8}$/.test(s));
    if (pos >= 0 && cells.length >= pos + 3) {
      ids.add(cells[pos]);
      const evaluator = cells[pos + 1];
      const values = cells.slice(pos + 2).map(parseGradeToken);
      // A row made entirely of unsupported grades still needs a review.
      if (!values.some(Boolean) && !cells.slice(pos + 2).some((s) => /^[A-F][+-]?\s*\(/i.test(s))) continue;
      const ethics = values.slice(23, 26).some(Boolean);
      const video = values.slice(19, 21).some(Boolean);
      const explicit = /advis[oe]r|supervisor|tutor/i.test(evaluator)
        ? "advisor"
        : /reader/i.test(evaluator)
          ? "reader"
          : null;
      if (!explicit) uncertain = true;
      const role = explicit || (ethics === video ? null : ethics ? "advisor" : "reader");
      rows.push({ role, values });
    } else if (/monthly\s+report/i.test(line)) {
      const month = /oct/i.test(line) ? 1 : /nov/i.test(line) ? 2 : /dec|jan/i.test(line) ? 3 : null;
      const token =
        line.match(/\b[A-F][+−–-]?\s*\([\d.]+\)/i)?.[0] ||
        line.trim().match(/\s([A-F][+−–-]?)$/i)?.[1] ||
        cells.at(-1);
      if (month) add("adv_monthly_c" + month, parseGradeToken(token));
    }
  }
  if (ids.size > 1) return { error: "multiple" };
  const known = new Set(rows.filter((r) => r.role).map((r) => r.role));
  for (const row of rows) {
    let role = row.role;
    if (!role) {
      uncertain = true;
      role = known.has("reader") ? "advisor" : "reader";
      known.add(role);
    }
    for (const { id, index } of IMPORT_TARGETS[role]) add(id, row.values[index]);
  }
  return Object.keys(grades).length || invalid.size ? { grades, invalid, uncertain } : { error: "empty" };
}
