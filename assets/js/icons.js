const paths = {
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1",
  file: "M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM13 2v7h7M8 13h8M8 17h6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  shield: "M12 2q4 3 9 4v5q0 7-9 11-9-4-9-11V6q5-1 9-4M8.5 12l2.5 2.5 5-5",
  chart: "M3 3v17h18M8 15v-4m5 4V5m5 10V8",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6",
  video: "M3 5h12v14H3zM15 10l6-4v12l-6-4",
  down: "M6 9l6 6 6-6",
  next: "M4 12h16m-6-6 6 6-6 6",
  user: "M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2",
  moon: "M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z",
  sun: "M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  upload: "M12 15V3M7 8l5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5",
  pen: "M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM15 5l4 4M14 20h7",
  flask: "M9 3h6m-5 0v7L4 19q-1 2 1 2h14q2 0 1-2l-6-9V3M7 15h10",
  undo: "M8 5 3 10l5 5M3 10h12a6 6 0 0 1 6 6v3",
  redo: "M16 5l5 5-5 5m5-5H9a6 6 0 0 0-6 6v3",
  reset: "M3 5v6h6M3 11a9 9 0 1 1 2 7",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7z",
  target: "M21.7 10a10 10 0 1 1-8-7.8M17.9 11a6 6 0 1 1-5-5M12 12l6-6m0 0V3l3-2v3h2l-2 2z",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  close: "M6 6l12 12M6 18 18 6",
  check: "M4 12l5 5L20 6",
  external: "M14 3h7v7m0-7L10 14m0-10H4v16h16v-6",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  menu: "M3 6h18M3 12h18M3 18h18",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  pulse: "M2 12h5l3-9 4 18 3-9h5",
};
function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
