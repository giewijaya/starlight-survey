// Starlight Survey — the hand-in program (Node 22, standard library only).
//
// What it does, in order: it refuses early if the screenshots break the gate's
// own rules (three or four of them, plain names, PNG or JPEG, each at most
// 256 KiB and 1280x720 or smaller), then it copies this repository's game/
// and screenshots/ into the output directory and writes dossier.json there
// with the vendored make.fun library, and finally it prints one line saying
// what was handed in. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SHOT_MAX_BYTES = 262144;
const SHOT_MAX_LONG = 1280;
const SHOT_MIN_SHORT = 480;

// ---- the screenshots, checked before anything is copied ----

/** The pixel size inside a JPEG, read from its SOF marker without decoding it. */
function jpegSize(path: string): { w: number; h: number } | null {
  const buf = readFileSync(path);
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1]!;
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

/** Every way the screenshots in `dir` break the gate's rules; empty when they pass. */
function screenshotFaults(dir: string): string[] {
  const faults: string[] = [];
  if (!existsSync(dir)) return ['screenshots/ is missing'];
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) faults.push(`screenshots/ holds ${names.length} files; the gate wants 3 or 4`);
  for (const name of names) {
    const path = join(dir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      faults.push(`screenshots/${name}: names are letters, digits and . _ -`);
      continue;
    }
    const bytes = statSync(path).size;
    if (bytes > SHOT_MAX_BYTES) faults.push(`screenshots/${name}: ${bytes} bytes, over the 256 KiB cap`);
    const head = readFileSync(path).subarray(0, 8);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    if (!isJpeg && !isPng) {
      faults.push(`screenshots/${name}: not a PNG or a JPEG`);
    } else if (isJpeg) {
      const size = jpegSize(path);
      if (size) {
        if (Math.max(size.w, size.h) > SHOT_MAX_LONG) faults.push(`screenshots/${name}: long side ${Math.max(size.w, size.h)}px, over ${SHOT_MAX_LONG}`);
        if (Math.min(size.w, size.h) < SHOT_MIN_SHORT) faults.push(`screenshots/${name}: short side ${Math.min(size.w, size.h)}px, under ${SHOT_MIN_SHORT}`);
      }
    }
  }
  return faults;
}

const faults = screenshotFaults(join(here, 'screenshots'));
if (faults.length > 0) {
  for (const fault of faults) console.error(`main.ts: ${fault}`);
  process.exit(1);
}
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — there is no game to hand in');
  process.exit(1);
}

// ---- the hand-in ----

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

// ---- the build log: one line, everything counted ----

function tally(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(p).size;
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

const game = tally(join(out, 'game'));
const shots = readdirSync(join(out, 'screenshots'))
  .filter((n) => !n.startsWith('.'))
  .sort()
  .map((n) => `${n} ${statSync(join(out, 'screenshots', n)).size}B`)
  .join(', ');
console.log(`starlight survey build: game/ ${game.files} files, ${game.bytes} bytes; screenshots [${shots}]; dossier.json ${statSync(join(out, 'dossier.json')).size} bytes`);
