// Generates the «تمرينتك» (Tamreenetak) app icon + splash screens.
// Logo: an original smiling dumbbell character with energy bolt, orange/red
// gradient background. Runs after `cap sync` via "capacitor:sync:after".
import sharp from "sharp";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resDir = path.join(root, "android", "app", "src", "main", "res");

function logoSVG({ size = 1024, pad = 0, background = true } = {}) {
  const s = size / 1024, inner = 1024 - pad * 2, k = inner / 1024;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#dc2626"/>
    </linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  ${background ? `<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#bg)"/>` : ""}
  <g transform="translate(${pad * s} ${pad * s}) scale(${k * s})">
    <!-- energy bolt behind -->
    <path d="M560 90 L400 470 L510 470 L440 760 L680 360 L560 360 Z" fill="#fde68a" opacity="0.85"/>
    <!-- dumbbell bar -->
    <rect x="250" y="468" width="524" height="88" rx="44" fill="#e2e8f0"/>
    <!-- plates left -->
    <rect x="150" y="300" width="92" height="424" rx="42" fill="url(#plate)"/>
    <rect x="252" y="356" width="76" height="312" rx="36" fill="url(#plate)"/>
    <!-- plates right -->
    <rect x="782" y="300" width="92" height="424" rx="42" fill="url(#plate)"/>
    <rect x="696" y="356" width="76" height="312" rx="36" fill="url(#plate)"/>
    <!-- face on bar centre -->
    <circle cx="470" cy="500" r="17" fill="#0f172a"/>
    <circle cx="554" cy="500" r="17" fill="#0f172a"/>
    <path d="M472 532 q40 34 80 0" fill="none" stroke="#0f172a" stroke-width="15" stroke-linecap="round"/>
    <circle cx="430" cy="528" r="16" fill="#fda4af" opacity="0.9"/>
    <circle cx="594" cy="528" r="16" fill="#fda4af" opacity="0.9"/>
    <!-- sweat/energy sparkles -->
    <circle cx="210" cy="210" r="20" fill="#fff7ed"/>
    <circle cx="820" cy="190" r="15" fill="#fff7ed"/>
    <circle cx="770" cy="810" r="18" fill="#fff7ed" opacity="0.8"/>
  </g>
</svg>`;
}

function splashSVG(width, height) {
  const logoSize = Math.round(Math.min(width, height) * 0.52);
  const x = Math.round((width - logoSize) / 2), y = Math.round((height - logoSize) / 2);
  const inner = logoSVG({ size: logoSize }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#dc2626"/>
  <g transform="translate(${x} ${y})">${inner}</g>
</svg>`;
}

async function render(svg, outPath) {
  await mkdir(path.dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg)).png().toFile(outPath);
  console.log("wrote", path.relative(root, outPath));
}

const mipmaps = [["mipmap-mdpi",48],["mipmap-hdpi",72],["mipmap-xhdpi",96],["mipmap-xxhdpi",144],["mipmap-xxxhdpi",192]];
for (const [dir, size] of mipmaps) {
  await render(logoSVG({ size }), path.join(resDir, dir, "ic_launcher.png"));
  await render(logoSVG({ size }), path.join(resDir, dir, "ic_launcher_round.png"));
  const fg = Math.round(size * 2.25);
  await render(logoSVG({ size: fg, pad: fg * 0.19, background: false }), path.join(resDir, dir, "ic_launcher_foreground.png"));
}
const valuesDir = path.join(resDir, "values");
await mkdir(valuesDir, { recursive: true });
await writeFile(path.join(valuesDir, "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#DC2626</color>\n</resources>\n`);

const splashes = [["drawable-port-mdpi",320,480],["drawable-port-hdpi",480,800],["drawable-port-xhdpi",720,1280],["drawable-port-xxhdpi",960,1600],["drawable-port-xxxhdpi",1280,1920],["drawable-land-mdpi",480,320],["drawable-land-hdpi",800,480],["drawable-land-xhdpi",1280,720],["drawable-land-xxhdpi",1600,960],["drawable-land-xxxhdpi",1920,1280],["drawable",480,320]];
for (const [dir, w, h] of splashes) await render(splashSVG(w, h), path.join(resDir, dir, "splash.png"));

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
console.log("تمرينتك icons + splash generated.");
