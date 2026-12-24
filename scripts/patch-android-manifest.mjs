// Ensures the AndroidManifest declares the permissions the food-photo
// feature needs (@capacitor/camera): CAMERA for taking a photo, and photo
// library access for picking one (READ_MEDIA_IMAGES on Android 13+,
// READ_EXTERNAL_STORAGE up to Android 12).
//
// Why a script instead of just editing the manifest: android/ is gitignored
// and CI regenerates it with `npx cap add android`, which produces a fresh
// template manifest WITHOUT these permissions. Run this after `cap add` /
// `cap sync` (the GitHub workflow does) and locally after regenerating
// android/. Idempotent: safe to run on every build.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.join(root, "android/app/src/main/AndroidManifest.xml");
if (!existsSync(manifestPath)) {
  console.error("AndroidManifest.xml not found at " + manifestPath + " — run `npx cap add android` first.");
  process.exit(1);
}

const ENTRIES = [
  // required="false" so devices without a camera can still install the app
  // (declaring CAMERA permission otherwise implies a required camera feature).
  { marker: 'android.hardware.camera',
    xml: '    <uses-feature android:name="android.hardware.camera" android:required="false" />' },
  { marker: 'android.permission.CAMERA',
    xml: '    <uses-permission android:name="android.permission.CAMERA" />' },
  { marker: 'android.permission.READ_MEDIA_IMAGES',
    xml: '    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />' },
  { marker: 'android.permission.READ_EXTERNAL_STORAGE',
    xml: '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />' },
  // Exact alarms for on-time offline notifications (also lost when CI
  // regenerates android/ from the template).
  { marker: 'android.permission.SCHEDULE_EXACT_ALARM',
    xml: '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />' },
  { marker: 'android.permission.POST_NOTIFICATIONS',
    xml: '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />' },
];

let xml = await readFile(manifestPath, "utf8");
const missing = ENTRIES.filter(e => !xml.includes(e.marker));
if (missing.length === 0) {
  console.log("AndroidManifest already declares camera/photo permissions — nothing to patch.");
} else {
  const block = "\n    <!-- Food-photo recognition (@capacitor/camera) — added by scripts/patch-android-manifest.mjs -->\n"
    + missing.map(e => e.xml).join("\n") + "\n";
  if (!xml.includes("</manifest>")) {
    console.error("AndroidManifest.xml has no </manifest> — refusing to patch.");
    process.exit(1);
  }
  xml = xml.replace("</manifest>", block + "</manifest>");
  await writeFile(manifestPath, xml);
  console.log("Patched AndroidManifest.xml, added:", missing.map(e => e.marker).join(", "));
}
// Verify, so a build never silently ships without them again.
const after = await readFile(manifestPath, "utf8");
for (const e of ENTRIES) {
  if (!after.includes(e.marker)) {
    console.error("AndroidManifest.xml still missing " + e.marker);
    process.exit(1);
  }
}
console.log("AndroidManifest camera/photo permissions verified.");
