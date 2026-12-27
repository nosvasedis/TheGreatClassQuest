// ESLint (flat config). It is here to see real mistakes: an undefined name, an unreachable branch, a duplicate key,
// something left over that nothing uses. The count is zero, so every rule is an error and `npm run lint` fails on
// the first new one (.github/workflows/checks.yml). A rare exception is written beside the line, with its reason.
import js from '@eslint/js';
import globals from 'globals';

const recommended = Object.fromEntries(
    Object.keys(js.configs.recommended.rules).map((rule) => [rule, 'error'])
);

export default [
    {
        ignores: [
            'dist/**', 'node_modules/**', 'functions/node_modules/**', 'promo/**', 'docs/**',
            'scratch/**', '.guidebook-dist/**', '.claude/**', 'playwright-report/**', 'test-results/**',
            '**/*.data.mjs', 'styles/**',
        ],
    },
    {
        files: ['**/*.{js,mjs}'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.browser,
                __GCQ_BUILD_ID__: 'readonly',
            },
        },
        rules: {
            ...recommended,
            'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^_' }],
            'no-empty': ['error', { allowEmptyCatch: true }],
        },
    },
    {
        // Node: Cloud Functions, build scripts, tools and tests.
        files: ['functions/**/*.{js,cjs,mjs}', 'scripts/**', 'tools/**', 'tests/**', 'e2e/**', '*.config.{js,mjs,cjs}'],
        languageOptions: { globals: { ...globals.node } },
    },
    {
        files: ['**/*.cjs', 'functions/**/*.js'],
        languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
        rules: { ...recommended, 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }] },
    },
    {
        // Playwright specs: code inside page.evaluate() runs in the browser.
        files: ['e2e/**'],
        languageOptions: { globals: { ...globals.node, ...globals.browser } },
    },
    {
        // __GCQ_PRECACHE_MANIFEST__ is filled in by scripts/finalize-vite-build.cjs.
        files: ['service-worker.js'],
        languageOptions: { globals: { ...globals.serviceworker, __GCQ_PRECACHE_MANIFEST__: 'readonly' } },
    },
];
