// Downloads the on-device Food-101 recognition model + ONNX Runtime Web wasm
// into www/model and www/vendor at build time (repo stays text-only).
// Model: MobileNetV2 fine-tuned on Food-101, 101 classes, ~14.5MB ONNX.
// Source: https://huggingface.co/spaces/annie66/food101-classifier (model.onnx)
// NOTE: no explicit license was stated on that space; Food-101 dataset is a
// research benchmark. Revisit licensing before commercial launch (see README).
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODEL_URL = "https://huggingface.co/spaces/annie66/food101-classifier/resolve/main/model.onnx";
const MODEL_SHA256 = "3af56dee8bb848b1df627c7d5d459fa28555f971264f5d611485e9732ffa6f99";
async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return buf;
}
const buf = await download(MODEL_URL, path.join(root, "www/model/food101.onnx"));
const sha = createHash("sha256").update(buf).digest("hex");
console.log(`model ${(buf.length/1048576).toFixed(1)}MB sha256=${sha}`);
if (sha !== MODEL_SHA256) console.warn("WARNING: model checksum differs from expected (upstream changed?)");
// ONNX Runtime Web runtime files from node_modules (installed by npm ci)
const ortDist = path.join(root, "node_modules/onnxruntime-web/dist");
for (const f of ["ort.wasm.bundle.min.mjs", "ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  const data = await readFile(path.join(ortDist, f));
  await mkdir(path.join(root, "www/vendor"), { recursive: true });
  await writeFile(path.join(root, "www/vendor", f), data);
  console.log("vendor", f, (data.length/1048576).toFixed(2) + "MB");
}
console.log("on-device food model ready.");
