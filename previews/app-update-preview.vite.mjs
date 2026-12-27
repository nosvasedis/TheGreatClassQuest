// The whole real app with an invented school (tools/invented-school.js) in place of the database and the sign-in,
// built rather than served, because the service worker and the update only exist in a build.
// tests/browser/app-update.test.mjs builds it and lives through an update in a real browser.
import base from '../vite.config.mjs';
import { previewStubs, realFile, SHARED_FIREBASE } from '../tools/previewStubs.mjs';

const school = JSON.stringify(realFile('tools/invented-school.js'));

const firebase = `
export * from ${JSON.stringify(SHARED_FIREBASE)};
import { docs, collections } from ${school};
const ends = (path, n) => String(path).split('/').filter(Boolean).slice(-n).join('/');
const pathOf = (q) => q?.path || q?._query?.path?.canonicalString?.() || q?._query?.path?.segments?.join('/') || '';
const docSnap = (ref) => { const row = docs[ends(ref.path, 2)]; return { id: ref.id, ref, exists: () => row !== undefined, data: () => row }; };
const listSnap = (q) => {
    const rows = collections[ends(pathOf(q), 1)] || [];
    const list = rows.map((row) => ({ id: row.id, ref: { id: row.id, path: row.id }, exists: () => true, data: () => row, metadata: {} }));
    return { docs: list, empty: !list.length, size: list.length, metadata: {}, forEach: (fn) => list.forEach(fn), docChanges: () => list.map((doc) => ({ type: 'added', doc })) };
};
const read = (what) => (what?.type === 'document' ? docSnap(what) : listSnap(what));
export async function getDoc(ref) { return docSnap(ref); }
export async function getDocs(q) { return listSnap(q); }
export const getDocsFromCache = getDocs;
export function onSnapshot(what, ...rest) {
    const next = rest.map((r) => (typeof r === 'function' ? r : r?.next)).find(Boolean);
    const timer = setTimeout(() => next?.(read(what)), 30);
    return () => clearTimeout(timer);
}
export { auth, onAuthStateChanged, signOut, updateProfile } from ${JSON.stringify(realFile('firebaseAuth.js'))};
`;

const signIn = `
import { user } from ${school};
export const auth = { currentUser: user };
export function onAuthStateChanged(_auth, fn) { setTimeout(() => fn(user), 60); return () => {}; }
export const EmailAuthProvider = { credential: () => ({}) };
const never = async () => { throw new Error('no accounts in this preview'); };
export { never as createUserWithEmailAndPassword, never as reauthenticateWithCredential, never as sendPasswordResetEmail, never as signInWithEmailAndPassword, never as signOut, never as updateProfile };
`;

export default { ...base, plugins: [...base.plugins, previewStubs([{ file: 'firebase.js', code: firebase }, { file: 'firebaseAuth.js', code: signIn }])] };
