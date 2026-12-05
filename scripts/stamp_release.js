'use strict';

/**
 * Stamps the GitLab Pages output directory with a unique per-deploy buildId so
 * pinned browser tabs and HTTP caches immediately detect and load new releases.
 */

var fs = require('fs');
var path = require('path');

var targetDir = path.resolve(process.argv[2] || 'public');
var sha = (process.env.CI_COMMIT_SHORT_SHA || '').replace(/[^a-zA-Z0-9_-]/g, '');
var pipe = (process.env.CI_PIPELINE_ID || process.env.CI_JOB_ID || '').replace(/[^a-zA-Z0-9_-]/g, '');
var ts = Date.now().toString(36);
var buildId = [sha || 'rel', pipe, ts].filter(Boolean).join('-');

var metaPath = path.join(targetDir, 'data', 'meta.json');
var meta = {};
try {
  if (fs.existsSync(metaPath)) {
    meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) || {};
  }
} catch (err) {
  console.warn('[stamp_release] Could not read data/meta.json:', err.message);
}

var versionManifest = {
  buildId: buildId,
  version: meta.version || '',
  updatedAt: meta.updatedAt || '',
  deployedAt: new Date().toISOString()
};
fs.writeFileSync(path.join(targetDir, 'version.json'), JSON.stringify(versionManifest, null, 2) + '\n', 'utf8');

var indexPath = path.join(targetDir, 'index.html');
if (fs.existsSync(indexPath)) {
  var html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace(/(<meta\s+name="app-build"\s+content=")[^"]*(")/i, '$1' + buildId + '$2');
  html = html.replace(/(href="css\/styles\.css)(?:\?[^"]*)?(")/gi, '$1?v=' + buildId + '$2');
  html = html.replace(/(href="manifest\.webmanifest)(?:\?[^"]*)?(")/gi, '$1?v=' + buildId + '$2');
  html = html.replace(/(src="config\.js)(?:\?[^"]*)?(")/gi, '$1?v=' + buildId + '$2');
  html = html.replace(/(src="js\/[^"?]+\.js)(?:\?[^"]*)?(")/gi, '$1?v=' + buildId + '$2');
  fs.writeFileSync(indexPath, html, 'utf8');
}

var swPath = path.join(targetDir, 'sw.js');
if (fs.existsSync(swPath)) {
  var sw = fs.readFileSync(swPath, 'utf8').replace(/^\/\* build: [^*]* \*\/\r?\n/, '');
  fs.writeFileSync(swPath, '/* build: ' + buildId + ' */\n' + sw, 'utf8');
}

console.log('[stamp_release] Stamped', targetDir, 'with buildId:', buildId);
