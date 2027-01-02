// The app's own modules, run in Node against the Firestore emulator and the real security rules.
// Real: everything that decides or saves. Stand-ins: what only shows or sounds (ui/*.js, templates, audio, styles), and
// firebase.js itself, which hands out the emulator's signed-in connection instead of the school's.
// A stand-in offers exactly the names the real file offers, so a renamed function still fails here.
import { registerHooks, createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'espree';
import { ROOT } from './source.mjs';

const require = createRequire(import.meta.url);
export const sdk = require('firebase/firestore');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

export const DATA = 'artifacts/great-class-quest/public/data';
const ONLY_SHOWN = /^(?:ui\/.*\.js|templates\/.*|audio\.js|firebaseAuth\.js|firebaseApp\.js|features\/tts\.js)$/;

const connection = { db: null };
/** What the stand-ins were asked to do, newest last: [file, name, arguments]. */
export const shown = [];
globalThis.__gcqEmulator = {
    sdk, connection,
    show: (file, name) => (...args) => { shown.push([file, name, args]); },
};

function namesOf(file) {
    const names = new Set();
    for (const node of parse(readFileSync(path.join(ROOT, file), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }).body) {
        if (node.type === 'ExportAllDeclaration') namesOf(path.posix.join(path.posix.dirname(file), node.source.value)).forEach((name) => names.add(name));
        if (node.type === 'ExportNamedDeclaration') {
            node.specifiers.forEach((s) => names.add(s.exported.name));
            (node.declaration?.declarations || (node.declaration ? [node.declaration] : [])).forEach((d) => names.add(d.id.name));
        }
    }
    return names;
}

function standIn(file) {
    if (file === 'firebase.js') {
        // db is asked for at every use: a test may sign in as somebody else in between.
        const given = [...namesOf(file)].filter((name) => name !== 'db');
        return `const { sdk, connection, show } = globalThis.__gcqEmulator;
            export const db = new Proxy({}, { get: (_, key) => connection.db[key], getPrototypeOf: () => Object.getPrototypeOf(connection.db) });
            const real = (at) => (at === db ? connection.db : at);
            ${given.map((name) => (name === 'auth'
        ? 'export const auth = { get currentUser() { return connection.user; } };'
        : typeof sdk[name] === 'function' ? `export const ${name} = (at, ...rest) => sdk.${name}(real(at), ...rest);` : `export const ${name} = show('${file}', '${name}');`)).join('\n')}`;
    }
    return [...namesOf(file)].map((name) => `export const ${name} = globalThis.__gcqEmulator.show('${file}', '${name}');`).join('\n') || 'export {};';
}

const inApp = (url) => {
    if (!url?.startsWith('file:')) return null;
    const file = path.relative(ROOT, fileURLToPath(url)).replaceAll('\\', '/');
    return file.startsWith('..') || file.startsWith('node_modules') ? null : file;
};

registerHooks({
    resolve(specifier, context, next) {
        if (/^\.{1,2}\//.test(specifier) && inApp(context.parentURL) && !inApp(context.parentURL).startsWith('tests/')) {
            const url = new URL(specifier, context.parentURL);
            const file = inApp(`${url.origin === 'null' ? 'file://' : url.origin}${url.pathname}`);
            if (/\.css$/.test(file) || url.search) return { url: 'gcq-empty:', format: 'module', shortCircuit: true };
            if (file === 'firebase.js' || ONLY_SHOWN.test(file)) return { url: `gcq-shown:${file}`, format: 'module', shortCircuit: true };
        }
        return next(specifier, context);
    },
    load(url, context, next) {
        if (url === 'gcq-empty:') return { format: 'module', source: "export default '';", shortCircuit: true };
        if (url.startsWith('gcq-shown:')) return { format: 'module', source: standIn(url.slice('gcq-shown:'.length)), shortCircuit: true };
        return next(url, context);
    },
});

globalThis.window ||= new EventTarget();
globalThis.CustomEvent ||= class extends Event { constructor(name, init) { super(name); this.detail = init?.detail; } };
globalThis.document ||= Object.assign(new EventTarget(), { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] });

/** A module of the app by its path from the project's root. */
export const loadApp = (file) => import(pathToFileURL(path.join(ROOT, file)).href);

/** A database of this test file's own, with the real rules. */
export async function openEmulator(projectId) {
    sdk.setLogLevel('silent');
    const env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8') } });
    const asServer = async (work) => { let out; await env.withSecurityRulesDisabled(async (context) => { out = await work(context.firestore()); }); return out; };
    const connections = new Map();
    return {
        clear: () => env.clearFirestore(),
        /** What an award sets going on the side (Glory, bounties, familiars) ends by itself some seconds later. */
        close: async () => { await new Promise((resolve) => { setTimeout(resolve, 5500); }); await env.cleanup(); },
        signIn(uid) {
            if (!connections.has(uid)) connections.set(uid, env.authenticatedContext(uid).firestore());
            Object.assign(connection, { db: connections.get(uid), user: { uid } });
        },
        /** Writes past the rules: { 'students/kid': {…} }, paths from the school's data root, or from the top with a leading /. */
        fill: (docs) => asServer((db) => Promise.all(Object.entries(docs).map(([at, data]) => sdk.setDoc(sdk.doc(db, at.startsWith('/') ? at.slice(1) : `${DATA}/${at}`), data)))),
        read: (at) => asServer(async (db) => (await sdk.getDoc(sdk.doc(db, `${DATA}/${at}`))).data()),
        list: (at) => asServer(async (db) => (await sdk.getDocs(sdk.collection(db, `${DATA}/${at}`))).docs.map((d) => ({ id: d.id, ...d.data() }))),
    };
}
