import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GUIDEBOOK = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(GUIDEBOOK, '../../..');
const OUT = path.join(ROOT, '.guidebook-dist');

// Reviewed production 326e8021. Compare text across Windows and CI
// without treating checkout line endings as content changes.
const reviewed = {
  'index.html': 'aad03f17d1f96dd6730053853d7b7bbca3786e59a87dad175534357be477e69a',
  'print.html': 'dae237cc5105fceffb3eff1f4acccf71a3333022ea5279beedc4c882db8dae3e',
  'guidebook.css': 'b16b98d7eb5316002a23c764447285037a7883798c1352c035fc5f170b1dabce',
  'guidebook.js': '8fe1be11ff7d0445a4ad84b6d6216f24696b64c48eed0d95d710dddffd763ac4',
  'print.css': 'b8525bc31b52caa4475aa8543c490f933c490928084b2e632dafca8c15a14d2b'
};
const digest = text => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex');
const read = file => fs.readFileSync(path.join(GUIDEBOOK, file), 'utf8');
const reader = read('index.html');
const css = read('guidebook.css');
function guideData(html) {
  const json = html.match(/window\.GCQ_GUIDE\s*=\s*(\{.*?\});<\/script>/s);
  if (!json) throw new Error('Cannot verify Guidebook data');
  return JSON.parse(json[1]);
}
const candidate = guideData(reader);
const chapters = new Set(candidate.chapters.map(ch => ch.id));
const terms = new Set(candidate.terms.map(term => term.id));
if (terms.size !== candidate.terms.length) throw new Error('Duplicate glossary entry');
for (const term of candidate.terms) {
  if (!chapters.has(term.chapter) || !term.def.en?.trim() || !term.def.el?.trim()) {
    throw new Error('Incomplete glossary entry: ' + term.id);
  }
}
for (const family of ['Fredoka', 'Comfortaa', 'Nunito', 'Commissioner']) {
  if (!css.includes('"' + family + '"')) throw new Error('Missing reader font: ' + family);
}
await Promise.all(Object.entries(reviewed).map(async ([file, baseline]) => {
  const route = file === 'index.html' ? '' : file === 'print.html' ? 'print' : file;
  const response = await fetch('https://guidebook.greatclassquest.gr/' + route, {
    cache: 'no-store', signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Cannot verify ${file}: HTTP ${response.status}`);
  const live = await response.text();
  const hash = digest(live);
  if (hash !== baseline && hash !== digest(read(file))) {
    throw new Error(`Production ${file} changed (${hash}). Reconcile live changes in the sources before updating the reviewed hash in stage-site.mjs.`);
  }
  if (file !== 'index.html') return;
  const previous = guideData(live);
  for (const term of previous.terms) {
    if (!terms.has(term.id)) throw new Error('Missing live glossary entry: ' + term.id);
  }
  for (const chapter of previous.chapters) {
    const next = candidate.chapters.find(ch => ch.id === chapter.id);
    if (!next?.textEl?.trim() || !next.textEn?.trim()) throw new Error('Missing translation: ' + chapter.id);
  }
  for (const [marker] of live.matchAll(/class="chapter-wrap" id="[^"]+"|media\/ui\/[\w-]+\.png/g)) {
    if (!reader.includes(marker)) throw new Error('Missing live chapter or image: ' + marker);
  }
}));

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const file of Object.keys(reviewed)) {
  fs.copyFileSync(path.join(GUIDEBOOK, file), path.join(OUT, file));
}

const media = path.join(GUIDEBOOK, 'media');
const references = Object.keys(reviewed).map(read).join('\n');
fs.cpSync(media, path.join(OUT, 'media'), {
  recursive: true,
  filter: src => fs.statSync(src).isDirectory() ||
    references.includes('media/' + path.relative(media, src).split(path.sep).join('/'))
});

console.log(`Staged guidebook site at ${OUT}`);
