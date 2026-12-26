'use strict';

// functions/livingHero/portrait.js: the server paints a hero's portrait from its recipe, with the browser's own
// composer. So a family login never sends a picture. The pictures are copied from assets/heroes before each
// deploy (tools/hero-forge/server-art.cjs, firebase.json predeploy); in the repository they are read from there.
const fs = require('node:fs');
const path = require('node:path');

const PLACES = [path.join(__dirname, 'art'), path.join(__dirname, '..', '..', 'assets', 'heroes')];
let composer = null;
/** A treasure's picture, as the Market keeps it. Its address comes from the child's Satchel, never from the phone. */
async function fromStorage(url) {
  if (new URL(url).hostname !== 'firebasestorage.googleapis.com') throw new Error('Not a picture of the Market.');
  const answer = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
  if (!answer.ok || !/^image\/(png|jpeg|webp)/.test(answer.headers.get('content-type') || '')) throw new Error('The treasure has no picture.');
  const bytes = Buffer.from(await answer.arrayBuffer());
  if (bytes.length > 6e6) throw new Error('The picture is too large.');
  return bytes;
}
async function getComposer() {
  if (composer) return composer;
  const { createCanvas, loadImage, ImageData, Path2D } = require('@napi-rs/canvas');
  const { createComposer } = await import('./compose.mjs');
  composer = createComposer({
    canvas: createCanvas,
    book: async (file) => JSON.parse(await fs.promises.readFile(file, 'utf8')),
    picture: async (file) => loadImage(/^https:/.test(file) ? await fromStorage(file) : await fs.promises.readFile(file)),
    Shape: Path2D,
    pixels: (data, w, h) => new ImageData(data, w, h),
    webp: (cv) => cv.encode('webp', 90)
  });
  return composer;
}

/** @returns {Promise<Buffer>} the square webp portrait of a checked recipe */
async function paintHeroPortrait(hero, px = 512) {
  const folder = PLACES.find((place) => fs.existsSync(path.join(place, 'book.json')));
  if (!folder) throw new Error('The hero pictures are not on the server.');
  const [{ picturesOf }, { sceneOf }] = await Promise.all([import('./recipe.mjs'), import('./catalogue.mjs')]);
  const { pictureUrl } = await import('./treasures.mjs');
  const where = { book: path.join(folder, 'book.json') };
  for (const name of [...picturesOf(hero, true), sceneOf(hero)]) {
    if (pictureUrl(name)) { where[name] = pictureUrl(name); continue; }
    const copy = path.join(folder, `${name}.webp`);
    // In the repository the legendary treasures keep a folder of their own.
    where[name] = name.startsWith('relic_') && !fs.existsSync(copy) ? path.join(folder, '..', 'relics', `${name.slice(6)}.webp`) : copy;
  }
  return (await (await getComposer()).flat(hero, px, where)).blob;
}

module.exports = { paintHeroPortrait };
