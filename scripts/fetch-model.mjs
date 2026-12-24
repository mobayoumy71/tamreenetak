// Downloads the on-device Food-101 recognition model + ONNX Runtime Web wasm
// into www/model and www/vendor at build time (repo stays text-only).
// Model: MobileNetV2 fine-tuned on Food-101, 101 classes, ~14.5MB ONNX.
// Source: https://huggingface.co/spaces/annie66/food101-classifier (model.onnx)
// NOTE: no explicit license was stated on that space; Food-101 dataset is a
// research benchmark. Revisit licensing before commercial launch (see README).
//
// Runtime files: onnxruntime-web >= 1.17 ships ONLY the simd-threaded wasm
// build (there is no ort-wasm-simd.wasm / ort-wasm.wasm to copy). That build
// runs fine single-threaded in the Android WebView when the app sets
// env.wasm.numThreads=1 and env.wasm.proxy=false (no SharedArrayBuffer /
// cross-origin isolation needed) — see ensureFoodModel() in www/app-part2.js.
// This script fails the build loudly if any expected file is missing, empty,
// or renamed by an onnxruntime-web upgrade, instead of shipping an APK whose
// food-photo feature silently dies on the phone.
import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODEL_URL = "https://huggingface.co/spaces/annie66/food101-classifier/resolve/main/model.onnx";
const MODEL_SHA256 = "3af56dee8bb848b1df627c7d5d459fa28555f971264f5d611485e9732ffa6f99";
// Files the app loads at runtime (www/app-part2.js + the ort bundle itself,
// which dynamically imports ort-wasm-simd-threaded.mjs and fetches the .wasm).
const REQUIRED_VENDOR = ["ort.wasm.bundle.min.mjs", "ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"];
// Copied too if a future onnxruntime-web ships them again.
const OPTIONAL_VENDOR = ["ort-wasm-simd.wasm", "ort-wasm.wasm", "ort-wasm-simd.mjs", "ort-wasm.mjs"];

async function download(url, dest) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed ${res.status} ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1024 * 1024) throw new Error(`downloaded model is suspiciously small: ${buf.length} bytes`);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, buf);
      return buf;
    } catch (e) {
      lastErr = e;
      console.warn(`model download attempt ${attempt}/3 failed: ${e.message}`);
    }
  }
  throw lastErr;
}

const buf = await download(MODEL_URL, path.join(root, "www/model/food101.onnx"));
const sha = createHash("sha256").update(buf).digest("hex");
console.log(`model ${(buf.length / 1048576).toFixed(1)}MB sha256=${sha}`);
if (sha !== MODEL_SHA256) console.warn("WARNING: model checksum differs from expected (upstream changed?)");

// ONNX Runtime Web runtime files from node_modules (installed by npm ci)
const ortPkg = JSON.parse(await readFile(path.join(root, "node_modules/onnxruntime-web/package.json"), "utf8"));
console.log("onnxruntime-web", ortPkg.version);
const ortDist = path.join(root, "node_modules/onnxruntime-web/dist");
await mkdir(path.join(root, "www/vendor"), { recursive: true });
for (const f of REQUIRED_VENDOR) {
  const src = path.join(ortDist, f);
  if (!existsSync(src)) throw new Error(
    `required onnxruntime-web file missing: dist/${f} (onnxruntime-web ${ortPkg.version} may have renamed its wasm files — update REQUIRED_VENDOR here and ensureFoodModel() in www/app-part2.js)`);
  const data = await readFile(src);
  if (data.length === 0) throw new Error(`required onnxruntime-web file is empty: dist/${f}`);
  await writeFile(path.join(root, "www/vendor", f), data);
  console.log("vendor", f, (data.length / 1048576).toFixed(2) + "MB");
}
for (const f of OPTIONAL_VENDOR) {
  const src = path.join(ortDist, f);
  if (!existsSync(src)) continue;
  const data = await readFile(src);
  await writeFile(path.join(root, "www/vendor", f), data);
  console.log("vendor (optional)", f, (data.length / 1048576).toFixed(2) + "MB");
}
// The bundle must reference exactly the wasm glue/binary we copied; if an
// upgrade renames them, catch it here rather than on Mohamed's phone.
const bundle = await readFile(path.join(root, "www/vendor/ort.wasm.bundle.min.mjs"), "utf8");
for (const f of ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  if (!bundle.includes(f)) throw new Error(
    `ort.wasm.bundle.min.mjs does not reference ${f} — onnxruntime-web ${ortPkg.version} changed its wasm file names; update this script and www/app-part2.js`);
}
// Final on-disk verification of everything the phone will load.
for (const rel of ["www/model/food101.onnx", ...REQUIRED_VENDOR.map(f => "www/vendor/" + f)]) {
  const st = await stat(path.join(root, rel));
  if (st.size === 0) throw new Error(`copied file is empty: ${rel}`);
  console.log("verified", rel, (st.size / 1048576).toFixed(2) + "MB");
}
console.log("on-device food model ready.");
