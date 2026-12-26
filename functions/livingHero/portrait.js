'use strict';

// functions/livingHero/portrait.js: the server paints a hero's portrait from its recipe, with the browser's own
// composer. So a family login never sends a picture. The pictures are copied from assets/heroes before each
// deploy (tools/hero-forge/server-art.cjs, firebase.json predeploy); in the repository they are read from there.
const fs = require('node:fs');
const path = require('node:path');

const PLACES = [path.join(__dirname, 'art'), path.join(__dirname, '..', '..', 'assets', 'heroes')];
let composer = null;
async function getComposer() {
  if (composer) return composer;
  const { createCanvas, loadImage, ImageData, Path2D } = require('@napi-rs/canvas');
  const { createComposer } = await import('./compose.mjs');
  composer = createComposer({
    canvas: createCanvas,
    book: async (file) => JSON.parse(await fs.promises.readFile(file, 'utf8')),
    picture: async (file) => loadImage(await fs.promises.readFile(file)),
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
  const where = { book: path.join(folder, 'book.json') };
  for (const name of [...picturesOf(hero, true), sceneOf(hero)]) {
    const copy = path.join(folder, `${name}.webp`);
    // In the repository the legendary treasures keep a folder of their own.
    where[name] = name.startsWith('relic_') && !fs.existsSync(copy) ? path.join(folder, '..', 'relics', `${name.slice(6)}.webp`) : copy;
  }
  return (await (await getComposer()).flat(hero, px, where)).blob;
}

module.exports = { paintHeroPortrait };
