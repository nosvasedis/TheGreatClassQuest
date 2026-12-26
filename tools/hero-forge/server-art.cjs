'use strict';
// Copies the hero pictures beside the Cloud Functions, so the Mirror of Many Faces can paint portraits there.
// Runs before every functions deploy (firebase.json); the copy is not kept in git.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const from = path.join(root, 'assets', 'heroes');
const to = path.join(root, 'functions', 'livingHero', 'art');
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
const files = fs.readdirSync(from).filter((f) => f === 'book.json' || (f.endsWith('.webp') && !/^(thumbs-|gm_|scene-gm_)/.test(f)));
if (!files.includes('book.json')) throw new Error('assets/heroes has no book.json');
files.forEach((f) => fs.copyFileSync(path.join(from, f), path.join(to, f)));
const relics = path.join(root, 'assets', 'relics');
const treasures = fs.readdirSync(relics).filter((f) => /^leg_[a-z_]+\.webp$/.test(f));
treasures.forEach((f) => fs.copyFileSync(path.join(relics, f), path.join(to, `relic_${f}`)));
console.log(`Hero pictures for the server: ${files.length + treasures.length} files`);
