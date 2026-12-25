import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

test('Office tabs say which one is open, in colour and to a screen reader', () => {
    const parts = read('features/secretary/parts.js');
    const school = read('features/secretary/school.js');
    const css = read('styles/secretary_office.css');

    assert.match(parts, /role="tablist"/);
    assert.match(parts, /aria-selected=/);
    assert.match(school, /tabRow\(/);
    assert.match(css, /\.so-tab\.is-active\s*\{[\s\S]*?background:/);
    assert.match(css, /\.so-tab\.is-active\s*\{[\s\S]*?color:\s*#fff/);
});

test('Secretary heading uses the teacher title face treatment', () => {
    const roles = read('templates/roles.js');
    const consoleJs = read('features/secretaryConsole.js');
    const ceremony = read('styles/ceremony2.css');

    assert.match(roles, /data-text="Loading\.\.\."/);
    assert.match(roles, /font-title text-2xl text-white[^"]*" data-secretary-title/);
    assert.doesNotMatch(roles, /truncate" \$\{titleAttr\}/);
    assert.match(consoleJs, /titleEl\.dataset\.text\s*=\s*'Secretary Office'/);
    assert.match(ceremony, /header h1\.font-title::before\s*\{/);
    assert.match(ceremony, /content:\s*attr\(data-text\)/);
});

test('Secretary Home is the office front desk', () => {
    const home = read('features/secretary/home.js');
    const roles = read('templates/roles.js');
    const office = read('styles/secretary_office_pages.css');

    assert.match(home, /Needs you today/);
    assert.match(home, /Everyday jobs/);
    assert.match(home, /Letters from families/);
    assert.match(home, /numberPlate\(/);
    assert.match(home, /data-secretary-registry-seat/);
    assert.match(home, /Good Morning/);
    assert.match(office, /\.so-desk\s*\{/);
    assert.match(office, /\.so-task\s*\{/);
    assert.match(roles, /class="role-tab[^"]*" data-secretary-section="home"/);
    assert.doesNotMatch(home, /horizons-grid|weather-card|tools-grid-v2/);
    assert.doesNotMatch(home, /renderTabHero/);
});

test('One search finds any student, class or page from everywhere in the Office', () => {
    const roles = read('templates/roles.js');
    const finder = read('features/secretary/finder.js');
    assert.match(roles, /id="secretary-find"/);
    assert.match(roles, /role="combobox"/);
    assert.match(roles, /id="secretary-find-results" role="listbox"/);
    // It only opens what exists already, through the Office's own hooks.
    assert.match(finder, /data-secretary-card=/);
    assert.match(finder, /data-secretary-view-drawer=/);
    assert.match(finder, /data-secretary-registry-link/);
    assert.doesNotMatch(finder, /db\/actions|setDoc|updateDoc/);
});

test('Secretary Home plan badge has a colored Elite treatment and a visible icon', () => {
    const home = read('features/secretary/home.js');
    const css = read('styles/secretary_office_pages.css');

    assert.match(home, /so-plan so-plan--\$\{key\}/);
    assert.match(home, /officeObject\(key === 'expired'/);
    assert.match(css, /\.so-plan--elite\s*\{[\s\S]*?background:/);
    assert.match(css, /\.so-plan \.so-obj\s*\{/);
});

test('Secretary Admin uses friendly labels and filled active navigation', () => {
    const admin = read('features/secretary/admin.js');
    const year = read('features/schoolYearConsole.js');

    const office = read('styles/secretary_office.css');
    assert.match(admin, /Students & Classes/);
    assert.match(admin, /View plan and billing/);
    assert.match(admin, /One class can be different/);
    assert.doesNotMatch(admin, /Admin control center|Secretary permissions|Manage plan in Stripe/);
    assert.doesNotMatch(year, /Index readiness|Manifest included|Preview Year Close|Finalize September Sync/);
    assert.match(office, /\.so-book\.is-open\s*\{[\s\S]*?box-shadow:/);
    assert.match(read('features/secretaryConsole.js'), /aria-current/);
});

test('Every Secretary Office modal shares one open/close motion', () => {
    const base = read('ui/modals/base.js');
    const office = read('styles/office_wizards.css');
    for (const file of ['features/studentWizard.js', 'features/classWizard.js', 'features/placementWizard.js', 'features/schoolYearConsole.js', 'features/secretary/formerStudents.js']) {
        const src = read(file);
        assert.match(src, /openOfficeModal\(/, `${file} opens with the office motion`);
        assert.match(src, /closeOfficeModal\(/, `${file} closes with the office motion`);
    }
    assert.match(base, /isSecretaryOfficeActive\(\)/);
    assert.match(office, /@keyframes office-file-out/);
    assert.match(office, /@keyframes office-file-in/);
});
