'use strict';

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
function getArg(flag) {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : null;
}

const root = process.cwd();
const conf = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8'));
const version = conf.version;
const notes = getArg('--notes') || `D-Music v${version}`;
const customDir = getArg('--dir');

const candidates = [
  customDir ? path.resolve(root, customDir) : null,
  path.join(root, 'src-tauri', 'target', 'release', 'bundle', 'nsis'),
  process.env.CARGO_TARGET_DIR
    ? path.join(process.env.CARGO_TARGET_DIR, 'release', 'bundle', 'nsis')
    : null,
  'G:/d-music-build/target/release/bundle/nsis',
].filter(Boolean);

let nsisDir = null;
let exeName = null;
let sigName = null;

for (const dir of candidates) {
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir);
  const exe = files.find(
    (f) => f.endsWith('.exe') && f.includes(`_${version}_`) && files.includes(`${f}.sig`)
  );
  if (exe) {
    nsisDir = dir;
    exeName = exe;
    sigName = `${exe}.sig`;
    break;
  }
}

if (!nsisDir || !exeName || !sigName) {
  console.error(`[ERR] Installer + .sig untuk versi ${version} tidak ditemukan.`);
  console.error('Folder yang dicek:', candidates.join(', '));
  process.exit(1);
}

const signature = fs.readFileSync(path.join(nsisDir, sigName), 'utf8').trim();
const url = `https://github.com/DffSM/d-music/releases/download/v${version}/${encodeURIComponent(exeName)}`;

const manifest = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    'windows-x86_64': {
      signature,
      url,
    },
  },
};

const outPath = path.join(nsisDir, 'latest.json');
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('[OK] Created:', outPath);
console.log('Upload 3 file ini ke GitHub Release v' + version + ':');
console.log('  1.', path.join(nsisDir, exeName));
console.log('  2.', path.join(nsisDir, sigName));
console.log('  3.', outPath);
