#!/usr/bin/env node
/**
 * sync_android_assets.js
 * Copies the pure-text PWA files (index.html, styles.css, manifest.json, js/, data/)
 * into app/src/main/assets/www/ so the standalone Android APK works 100% offline.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DEST = path.join(ROOT, "app", "src", "main", "assets", "www");

function copyRecursive(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST, { recursive: true });

for (const item of ["index.html", "styles.css", "manifest.json", "js", "data"]) {
  copyRecursive(path.join(ROOT, item), path.join(DEST, item));
}

console.log(`Synced PWA assets into ${DEST}`);
