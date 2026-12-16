// === DATA: the only part to edit. One entry per task; waves are numbered from 0. ===
const WAVE_NAMES = { 0: "Wave 0: foundation", 1: "Wave 1: parallel", 2: "Wave 2" };
const TASKS = [
  { id: "01", title: "Foundation",        wave: 0, deps: [],                files: ["app/layout.tsx", "package.json"] },
  { id: "02", title: "Word counter",      wave: 1, deps: ["01"],            files: ["app/word-counter/page.tsx"] },
  { id: "03", title: "Colour converter",  wave: 1, deps: ["01"],            files: ["app/color-converter/page.tsx"] },
  { id: "04", title: "JSON formatter",    wave: 1, deps: ["01"],            files: ["app/json-formatter/page.tsx"] },
  { id: "05", title: "Home page cards",   wave: 2, deps: ["02", "03", "04"], files: ["app/page.tsx"] },
];
// === END DATA ===
