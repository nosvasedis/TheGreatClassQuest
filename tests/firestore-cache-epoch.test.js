// A device that kept an offline copy of a database that has since been replaced lets go of it, once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('each device drops its offline copy once when the database is replaced', async () => {
  const { resetFirestoreCacheIfEpochChanged, firestoreCacheDbName, FIRESTORE_EPOCH_STORAGE_KEY } = await import('../utils/firestoreCacheEpoch.mjs');
  const store = new Map();
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const deleted = [];
  const idb = { deleteDatabase: (name) => deleted.push(name) };
  assert.equal(firestoreCacheDbName('the-great-class-quest'), 'firestore/[DEFAULT]/the-great-class-quest/main');
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'nam5', storage, idb }), true);
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'nam5', storage, idb }), false);
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'europe-west1', storage, idb }), true);
  assert.deepEqual(deleted, ['firestore/[DEFAULT]/p/main', 'firestore/[DEFAULT]/p/main']);
  assert.equal(store.get(FIRESTORE_EPOCH_STORAGE_KEY), 'europe-west1');
  const broken = { getItem: () => { throw new Error('blocked'); } };
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'x', storage: broken, idb }), false);
  // firebase.js resets before Firestore opens its cache.
  const firebaseJs = read('firebase.js');
  assert.ok(firebaseJs.indexOf('resetFirestoreCacheIfEpochChanged({') < firebaseJs.indexOf('const db = initializeFirestore('));
  assert.match(read('constants.js'), /export const FIRESTORE_DATA_EPOCH = '[a-z0-9-]+';/);
});
