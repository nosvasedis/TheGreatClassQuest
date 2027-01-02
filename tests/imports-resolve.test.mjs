import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { parse, VisitorKeys } from 'espree';
import { parseSync } from 'vite';
import { readFileSync, ROOT } from './helpers/source.mjs';

// Most windows load their code only when they are opened, and the previews, the tools and the guidebook are not part
// of the build. So a renamed or removed function can stay unnoticed until somebody presses the button. This reads
// every script and checks that each file it imports is there and really offers the names asked of it.
const known = new Map();
const isFile = (file) => {
    if (!known.has(file)) known.set(file, !!statSync(join(ROOT, file), { throwIfNoEntry: false })?.isFile());
    return known.get(file);
};
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.js', '*.mjs'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 })
    .split('\n').filter((file) => file && !file.startsWith('assets/') && isFile(file));

const names = (pattern) => (!pattern ? [] : pattern.type === 'Identifier' ? [pattern.name]
    : pattern.type === 'ObjectPattern' ? pattern.properties.flatMap((p) => names(p.value || p.argument))
        : pattern.type === 'ArrayPattern' ? pattern.elements.flatMap(names)
            : names(pattern.left || pattern.argument));

function childrenOf(node) {
    const children = [];
    for (const key of VisitorKeys[node.type] || []) {
        const value = node[key];
        if (Array.isArray(value)) { for (const child of value) if (child) children.push(child); } else if (value) children.push(value);
    }
    return children;
}

/** The names read from `object` anywhere in `node`: object.name. Not where another thing of that name is made. */
function membersOf(object, node) {
    const found = new Set();
    const visit = (at) => {
        if (/Function/.test(at.type) && at.params.flatMap(names).includes(object)) return;
        if (at.type === 'BlockStatement' && at.body.some((n) => n.type === 'VariableDeclaration' && n.declarations.flatMap((d) => names(d.id)).includes(object))) return;
        if (at.type === 'MemberExpression' && !at.computed && at.object.type === 'Identifier' && at.object.name === object) found.add(at.property.name);
        for (const child of childrenOf(at)) visit(child);
    };
    visit(node);
    return [...found];
}

const isCommonJs = (source) => /\b(?:module\.exports|exports\.\w+)\s*=/.test(source);

/** The same answer as `read`, from the list of imports the bundler's own fast parser gives. It knows nothing of how a name
 * is used further down, so a script with import() or `import * as` is read in full below. */
function readQuickly(file, source) {
    const { module, errors } = parseSync(file, source, { sourceType: 'module' });
    if (errors.length) return null;
    const at = (request) => source.slice(request.start + 1, request.end - 1);
    const given = module.staticExports.flatMap((e) => e.entries);
    const passed = given.filter((e) => e.moduleRequest);
    const offers = new Set(given.map((e) => (e.exportName.kind === 'Default' ? 'default' : e.exportName.name)).filter(Boolean));
    const passes = passed.filter((e) => e.importName.kind === 'AllButDefault').map((e) => at(e.moduleRequest));
    const asks = [
        ...module.staticImports.map((i) => [at(i.moduleRequest), i.entries.map((e) => (e.importName.kind === 'Default' ? 'default' : e.importName.name)).filter(Boolean)]),
        ...passed.map((e) => [at(e.moduleRequest), e.importName.kind === 'Name' ? [e.importName.name] : []])
    ];
    return { asks, offers, passes, commonjs: !offers.size && !passes.length && isCommonJs(source) };
}

/** What a script asks of others and what it offers. Null for a CommonJS file (it offers whatever it likes). */
function read(source) {
    let ast;
    try { ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' }); } catch { return null; }
    const asks = [], offers = new Set(), passes = [];
    const visit = (node, parent, above) => {
        if (node.type === 'ImportDeclaration') asks.push([node.source.value, node.specifiers.flatMap((s) => (s.type === 'ImportSpecifier' ? [s.imported.name ?? s.imported.value] : s.type === 'ImportDefaultSpecifier' ? ['default'] : []))]);
        if (node.type === 'ExportAllDeclaration') { asks.push([node.source.value, []]); if (node.exported) offers.add(node.exported.name); else passes.push(node.source.value); }
        if (node.type === 'ExportDefaultDeclaration') offers.add('default');
        if (node.type === 'ExportNamedDeclaration') {
            if (node.source) asks.push([node.source.value, node.specifiers.map((s) => s.local.name ?? s.local.value)]);
            node.specifiers.forEach((s) => offers.add(s.exported.name ?? s.exported.value));
            (node.declaration?.declarations || (node.declaration ? [node.declaration] : [])).flatMap((d) => names(d.id)).forEach((n) => offers.add(n));
        }
        // const { a, b } = await import('./x.js')
        if (node.type === 'ImportExpression' && node.source.type === 'Literal') {
            const into = parent?.type === 'AwaitExpression' && above?.type === 'VariableDeclarator' && above.id.type === 'ObjectPattern' ? above.id.properties : [];
            asks.push([node.source.value, into.filter((p) => p.type === 'Property' && !p.computed).map((p) => p.key.name)]);
        }
        // import('./x.js').then((m) => m.open())
        if (node.type === 'CallExpression' && node.callee.property?.name === 'then' && node.callee.object.type === 'ImportExpression' && node.callee.object.source.type === 'Literal') {
            const [into] = node.arguments[0]?.params || [];
            if (into?.type === 'Identifier') asks.push([node.callee.object.source.value, membersOf(into.name, node.arguments[0].body)]);
            if (into?.type === 'ObjectPattern') asks.push([node.callee.object.source.value, into.properties.filter((p) => p.type === 'Property' && !p.computed).map((p) => p.key.name)]);
        }
        for (const child of childrenOf(node)) visit(child, node, parent);
    };
    visit(ast, null, null);
    // import * as actions from './x.js' ... actions.save()
    for (const node of ast.body.filter((n) => n.type === 'ImportDeclaration')) {
        for (const all of node.specifiers.filter((s) => s.type === 'ImportNamespaceSpecifier')) asks.push([node.source.value, membersOf(all.local.name, ast)]);
    }
    return { asks, offers, passes, commonjs: !offers.size && !passes.length && isCommonJs(source) };
}

const cache = new Map();
const scriptAt = (file) => {
    if (!cache.has(file)) {
        const source = readFileSync(join(ROOT, file), 'utf8');
        cache.set(file, /\bimport\s*(?:\(|\*)/.test(source) ? read(source) : readQuickly(file, source));
    }
    return cache.get(file);
};
const target = (from, spec) => {
    const path = spec.split('?')[0];
    return normalize(path.startsWith('/') ? path.slice(1) : join(dirname(from), path));
};
/** Every name a file offers, those it passes on included; null when that cannot be known. */
function offeredBy(file, seen = new Set()) {
    if (seen.has(file)) return new Set();
    seen.add(file);
    const script = /\.m?js$/.test(file) ? scriptAt(file) : null;
    if (!script || script.commonjs) return null;
    const all = new Set(script.offers);
    for (const spec of script.passes) {
        const more = /^[./]/.test(spec) ? offeredBy(target(file, spec), seen) : null;
        if (!more) return null;
        more.forEach((name) => all.add(name));
    }
    return all;
}

test('every import finds its file, and the names it asks for', () => {
    assert.ok(files.length > 1000, 'the scripts were found');
    const broken = [];
    for (const file of files) {
        for (const [spec, wanted] of scriptAt(file)?.asks || []) {
            if (typeof spec !== 'string' || !/^\.{0,2}\//.test(spec) || spec.startsWith('/@')) continue;
            const to = target(file, spec);
            if (!isFile(to)) { broken.push(`${file}: no file ${spec}`); continue; }
            const offered = wanted.length && !/\?(?:raw|url)/.test(spec) ? offeredBy(to) : null;
            if (offered) wanted.filter((name) => !offered.has(name)).forEach((name) => broken.push(`${file}: ${to} has no ${name}`));
        }
    }
    assert.deepEqual(broken, []);
});
