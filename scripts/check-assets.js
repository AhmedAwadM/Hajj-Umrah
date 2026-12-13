'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const errors = [];

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

// 1. Validate manifest.webmanifest and referenced icons
const manifestPath = path.join(ROOT, 'manifest.webmanifest');
if (!fs.existsSync(manifestPath)) {
  errors.push('Missing manifest.webmanifest');
} else {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const key of ['name', 'short_name', 'start_url', 'display', 'icons']) {
      if (!manifest[key]) errors.push(`manifest.webmanifest is missing required field "${key}"`);
    }
    if (Array.isArray(manifest.icons)) {
      for (const icon of manifest.icons) {
        const iconPath = path.resolve(ROOT, icon.src);
        if (!fs.existsSync(iconPath)) {
          errors.push(`manifest.webmanifest references missing icon: ${icon.src}`);
        }
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in manifest.webmanifest: ${err.message}`);
  }
}

// 2. Validate Service Worker CORE_ASSETS all exist
const swPath = path.join(ROOT, 'sw.js');
if (!fs.existsSync(swPath)) {
  errors.push('Missing sw.js');
} else {
  const swSource = fs.readFileSync(swPath, 'utf8');
  const match = swSource.match(/const\s+CORE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  if (!match) {
    errors.push('Could not find CORE_ASSETS array in sw.js');
  } else {
    const assetPaths = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const asset of assetPaths) {
      if (asset === './' || asset === '/') continue;
      const fullPath = path.resolve(ROOT, asset);
      if (!fs.existsSync(fullPath)) {
        errors.push(`sw.js CORE_ASSETS references missing file: ${asset}`);
      }
    }
  }
}

// 3. Verify Android WebView assets match root PWA files (scripts/sync_assets.py)
const androidAssetsRoot = path.join(ROOT, 'android-app', 'app', 'src', 'main', 'assets');
const syncedFiles = [
  'index.html',
  'styles.css',
  'app.js',
  path.join('assets', 'tawaf-diagram.png')
];

for (const rel of syncedFiles) {
  const srcFile = path.join(ROOT, rel);
  const dstFile = path.join(androidAssetsRoot, rel);
  if (!fs.existsSync(srcFile)) {
    errors.push(`Missing root PWA file: ${rel}`);
    continue;
  }
  if (!fs.existsSync(dstFile)) {
    errors.push(`Missing synced Android asset: android-app/app/src/main/assets/${rel.replace(/\\/g, '/')} (run: python scripts/sync_assets.py)`);
    continue;
  }
  if (sha256(srcFile) !== sha256(dstFile)) {
    errors.push(`Out-of-sync Android asset: ${rel.replace(/\\/g, '/')} differs from root (run: python scripts/sync_assets.py)`);
  }
}

if (errors.length > 0) {
  console.error('PWA asset & sync validation failed:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('All PWA manifest, Service Worker CORE_ASSETS, and Android asset sync checks passed.');
