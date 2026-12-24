// Generates the «تمرينتك» (Tamreenetak) app icon + splash screens from the
// official logo provided by Mohamed (orange running figure, heartbeat line
// and kettlebell on dark navy), embedded base64 in logo-data.mjs so the repo
// stays text-only. Runs after `cap sync` via "capacitor:sync:after".
import sharp from "sharp";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOGO_JPEG_BASE64 } from "./logo-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resDir = path.join(root, "android", "app", "src", "main", "res");
const NAVY = "#182635"; // sampled from the logo background
const logoBuf = Buffer.from(LOGO_JPEG_BASE64, "base64");

async function writePng(pipeline, outPath) {
  await mkdir(path.dirname(outPath), { recursive: true });
  await pipeline.png().toFile(outPath);
  console.log("wrote", path.relative(root, outPath));
}

// Full-bleed square launcher icon.
async function squareIcon(size, outPath) {
  await writePng(sharp(logoBuf).resize(size, size), outPath);
}

// Round launcher icon: logo masked into a circle.
async function roundIcon(size, outPath) {
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
  await writePng(
    sharp(logoBuf).resize(size, size).composite([{ input: mask, blend: "dest-in" }]),
    outPath);
}

// Adaptive-icon foreground: logo centred at 72% so it stays inside the
// safe zone under circle/squircle masks; background colour is NAVY.
async function foregroundIcon(size, outPath) {
  const inner = Math.round(size * 0.72);
  const logo = await sharp(logoBuf).resize(inner, inner).png().toBuffer();
  await writePng(
    sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: logo, gravity: "center" }]),
    outPath);
}

// Splash: logo centred on the app light-gray background (Mohamed theme).
async function splash(width, height, outPath) {
  const logoSize = Math.round(Math.min(width, height) * 0.52);
  const logo = await sharp(logoBuf).resize(logoSize, logoSize).png().toBuffer();
  await writePng(
    sharp({ create: { width, height, channels: 4, background: "#f4f6f8" } })
      .composite([{ input: logo, gravity: "center" }]),
    outPath);
}

const mipmaps = [["mipmap-mdpi",48],["mipmap-hdpi",72],["mipmap-xhdpi",96],["mipmap-xxhdpi",144],["mipmap-xxxhdpi",192]];
for (const [dir, size] of mipmaps) {
  await squareIcon(size, path.join(resDir, dir, "ic_launcher.png"));
  await roundIcon(size, path.join(resDir, dir, "ic_launcher_round.png"));
  await foregroundIcon(Math.round(size * 2.25), path.join(resDir, dir, "ic_launcher_foreground.png"));
}
const valuesDir = path.join(resDir, "values");
await mkdir(valuesDir, { recursive: true });
await writeFile(path.join(valuesDir, "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${NAVY.toUpperCase()}</color>\n</resources>\n`);

const splashes = [["drawable-port-mdpi",320,480],["drawable-port-hdpi",480,800],["drawable-port-xhdpi",720,1280],["drawable-port-xxhdpi",960,1600],["drawable-port-xxxhdpi",1280,1920],["drawable-land-mdpi",480,320],["drawable-land-hdpi",800,480],["drawable-land-xhdpi",1280,720],["drawable-land-xxhdpi",1600,960],["drawable-land-xxxhdpi",1920,1280],["drawable",480,320]];
for (const [dir, w, h] of splashes) await splash(w, h, path.join(resDir, dir, "splash.png"));

try {
  const stringsPath = path.join(resDir, "values", "strings.xml");
  let strings = await readFile(stringsPath, "utf8");
  strings = strings.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">تمرينتك</string>')
                   .replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">تمرينتك</string>');
  await writeFile(stringsPath, strings);
  console.log("patched app name in strings.xml");
} catch (e) { console.warn("strings.xml patch skipped:", e.message); }
try {
  const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
  let manifest = await readFile(manifestPath, "utf8");
  if (!manifest.includes("SCHEDULE_EXACT_ALARM")) {
    manifest = manifest.replace("</manifest>", '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />\n</manifest>');
    await writeFile(manifestPath, manifest);
    console.log("added SCHEDULE_EXACT_ALARM permission");
  }
} catch (e) { console.warn("AndroidManifest patch skipped:", e.message); }
console.log("تمرينتك icons + splash generated from official logo.");
