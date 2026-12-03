#!/usr/bin/env node
/**
 * Structural lint for character visual locks.
 *
 * This is not a YAML parser. It checks the shape this layer depends on, line by line,
 * so that a record cannot quietly lose the field that keeps a character recognisable.
 * If a record needs syntax no other record uses, that is a signal to fix the record.
 *
 *   node visual-locks/validate.mjs
 *
 * Exit 0 = every record complete. Non-zero = listed violations.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, 'characters');

const REQUIRED_TOP = ['id', 'name', 'canon_status', 'approval', 'fixed', 'variable', 'forbidden', 'reference_images'];
const REQUIRED_FIXED = ['silhouette', 'palette', 'face', 'wardrobe', 'mark'];
const HEX = /#[0-9a-fA-F]{6}\b/;

const files = readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort();
if (files.length === 0) {
  console.error('No .yaml records found in ' + dir);
  process.exit(2);
}

let failures = 0;
let fileFailed = false;
const seenIds = new Map();

function fail(file, msg) {
  failures++;
  fileFailed = true;
  console.log(`FAIL  ${file}  ${msg}`);
}

for (const file of files) {
  fileFailed = false;
  const raw = readFileSync(join(dir, file), 'utf8');
  const lines = raw.split(/\r?\n/);

  // Header comment must state the provenance and the canon-wins rule.
  if (!/^# Visual lock — derived layer\. Canon wins\./.test(lines[0] ?? '')) {
    fail(file, 'missing provenance header on line 1');
  }
  if (!/@ [0-9a-f]{7,40}/.test(lines[0] ?? '')) {
    fail(file, 'header does not pin a source commit');
  }

  for (const key of REQUIRED_TOP) {
    if (!new RegExp(`^${key}:`, 'm').test(raw)) fail(file, `missing top-level key: ${key}`);
  }

  for (const key of REQUIRED_FIXED) {
    if (!new RegExp(`^  ${key}:`, 'm').test(raw)) fail(file, `missing fixed.${key}`);
  }

  const canonStatus = raw.match(/^canon_status:\s*(\S+)/m)?.[1];
  if (canonStatus !== 'derived') fail(file, `canon_status must be "derived", got "${canonStatus}"`);

  const approval = raw.match(/^approval:\s*(\S+)/m)?.[1];
  if (approval !== 'pending-canon-owner') fail(file, `approval must be "pending-canon-owner", got "${approval}"`);

  const id = raw.match(/^id:\s*(\S+)/m)?.[1];
  if (id) {
    if (seenIds.has(id)) fail(file, `duplicate id "${id}" also in ${seenIds.get(id)}`);
    seenIds.set(id, file);
    if (!/^[a-z0-9-]+$/.test(id)) fail(file, `id must be kebab-case, got "${id}"`);
  }

  // Palette: at least four entries, each a hex carrying the canon phrase it came from.
  const paletteBlock = raw.split(/^  palette:/m)[1]?.split(/^  face:/m)[0] ?? '';
  const hexes = paletteBlock.match(/#[0-9a-fA-F]{6}/g) ?? [];
  if (hexes.length < 4) fail(file, `palette needs at least 4 hex values, found ${hexes.length}`);
  const phrases = (paletteBlock.match(/canon_phrase:/g) ?? []).length;
  if (phrases < hexes.length) {
    fail(file, `every hex needs a canon_phrase (hex=${hexes.length}, phrases=${phrases})`);
  }
  if (!/derived:\s*true/.test(paletteBlock)) fail(file, 'palette must be marked derived: true');

  // A hex that is not six digits, or a stray three-digit hex, is a typo waiting to drift.
  for (const m of raw.matchAll(/#([0-9a-fA-F]{3,5})\b/g)) {
    if (m[1].length !== 6) fail(file, `malformed hex "#${m[1]}"`);
  }

  // Forbidden list is mandatory and must actually refuse things.
  const forbidBlock = raw.split(/^forbidden:/m)[1]?.split(/^reference_images:/m)[0] ?? '';
  const forbidItems = (forbidBlock.match(/^  - .+/gm) ?? []).length;
  if (forbidItems < 3) fail(file, `forbidden list needs at least 3 entries, found ${forbidItems}`);

  // A mark that is empty or generic is not a tie-breaker.
  // mark: may be inline or a block scalar (>- / |), so read the value either way.
  const markIdx = lines.findIndex((l) => /^  mark:/.test(l));
  let markValue = '';
  if (markIdx >= 0) {
    const inline = lines[markIdx].replace(/^  mark:\s*/, '').trim();
    if (inline && inline !== '>-' && inline !== '|' && inline !== '>') {
      markValue = inline;
    } else {
      const buf = [];
      for (let i = markIdx + 1; i < lines.length; i++) {
        if (/^\s{2}\S/.test(lines[i]) && !/^\s{4,}/.test(lines[i])) break;
        if (lines[i].trim()) buf.push(lines[i].trim());
      }
      markValue = buf.join(' ');
    }
  }
  if (markValue.length < 30) {
    fail(file, `mark looks too short to identify anyone (${markValue.length} chars)`);
  }

  if (!fileFailed) console.log(`PASS  ${file}`);
}

// Report per-file PASS only for files with no failure attributed to them.
if (failures > 0) {
  console.log('');
  console.log(`${failures} violation(s) across ${files.length} record(s)`);
  process.exit(1);
}

console.log('');
console.log(`${files.length}/${files.length} records valid`);
console.log('Every record carries five fixed parts, a pinned source commit,');
console.log('derived-status palette with hex + canon phrase, and a forbidden list.');
process.exit(0);
