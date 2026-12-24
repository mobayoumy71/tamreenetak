// Downloads exercise demonstration images (start/end positions) from
// free-exercise-db (public domain / Unlicense) for exercises matching our
// library, into www/eximg/, and writes www/exercise-images.json mapping.
// Runs in CI before cap sync; repo stays text-only.
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DB_URL = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const IMG_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
// our exercise names (nameEn) from data-exercises.js
const src = await readFile(path.join(root, "www/data-exercises.js"), "utf8");
globalThis.window = {};
eval(src.replace("window.EXERCISES", "globalThis.window.EXERCISES").replace("window.PLANS", "globalThis.window.PLANS"));
const ours = globalThis.window.EXERCISES;
const db = await (await fetch(DB_URL)).json();
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const byName = new Map(db.map(e => [norm(e.name), e]));
const aliases = { "bench press":"barbell bench press - medium grip", "squat":"barbell squat", "deadlift":"barbell deadlift",
  "overhead press":"barbell shoulder press", "lat pulldown":"wide-grip lat pulldown", "push up":"pushups",
  "pull up":"pullups", "plank":"plank", "leg press":"leg press", "bicep curl":"barbell curl", "hammer curl":"hammer curls",
  "tricep pushdown":"triceps pushdown", "lateral raise":"side lateral raise", "romanian deadlift":"romanian deadlift",
  "hip thrust":"barbell hip thrust", "lunges":"barbell lunge", "calf raise":"standing calf raises", "crunch":"crunches",
  "incline bench press":"barbell incline bench press - medium grip", "dumbbell bench press":"dumbbell bench press",
  "seated row":"seated cable rows", "face pull":"face pull", "leg curl":"lying leg curls", "leg extension":"leg extensions" };
function match(name) {
  const n = norm(name);
  if (byName.has(n)) return byName.get(n);
  if (aliases[n] && byName.has(norm(aliases[n]))) return byName.get(norm(aliases[n]));
  // token overlap fallback
  let best = null, bestScore = 0;
  const toks = new Set(n.split(" "));
  for (const e of db) {
    const et = norm(e.name).split(" ");
    const score = et.filter(x => toks.has(x)).length / Math.max(et.length, toks.size);
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return bestScore >= 0.6 ? best : null;
}
const mapping = {}; let matched = 0;
await mkdir(path.join(root, "www/eximg"), { recursive: true });
for (const ex of ours) {
  const m = match(ex[1]);
  if (!m || !m.images?.length) continue;
  const files = [];
  for (let i = 0; i < Math.min(2, m.images.length); i++) {
    const fname = m.id.replace(/[^A-Za-z0-9_-]/g, "_") + "_" + i + ".jpg";
    try {
      const res = await fetch(IMG_BASE + m.images[i]);
      if (!res.ok) continue;
      const raw = Buffer.from(await res.arrayBuffer());
      const small = await sharp(raw).resize({width:480}).jpeg({quality:72}).toBuffer();
      await writeFile(path.join(root, "www/eximg", fname), small);
      files.push("eximg/" + fname);
    } catch {}
  }
  if (files.length) { mapping[ex[1]] = files; matched++; }
}
await writeFile(path.join(root, "www/exercise-images.json"), JSON.stringify(mapping));
console.log(`exercise demo images: ${matched}/${ours.length} matched`);
