import { DEFAULT_SKY_SCENE, headerTrimHTML, titleFlourishHTML, headerDateHTML, headerTimeHTML } from './app/header.js';
import { buildCloudsHtml } from '../features/skyWeatherArt.js';
import { HEADER_ICON_EXIT } from '../ui/headerIcons.mjs';
import { glyph, officeObject } from '../features/secretary/glyphs.mjs';

// The School Office. Its header is the teacher header's own sky (templates/app/header.js) on one line, with the
// search in the middle. The pages are leather books on a honey-wood shelf at the left; a phone has a dock instead
// (mobile/templates.js). Styles: styles/secretary_office.css.
const officeHeader = `
    <div class="role-header-atmosphere so-sky-head gcq-sky-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">
        <header class="gcq-sky-header relative z-[1] flex w-full items-center justify-between gap-3 bg-transparent p-4 shadow-none overflow-visible">
            <div class="header-night-stars absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true"></div>
            <div class="header-sky-clouds wx-clouds absolute inset-0 z-[1] overflow-hidden pointer-events-none" aria-hidden="true">${buildCloudsHtml(DEFAULT_SKY_SCENE, 'header')}</div>
${headerTrimHTML}
            <div class="so-brand z-10 min-w-0 overflow-visible">
                <div class="gcq-title-wrap">
                    <h1 class="font-title text-2xl text-white whitespace-nowrap" data-secretary-title data-text="Loading...">Loading...</h1>
${titleFlourishHTML}
                </div>
                <p class="so-brand__school" data-school-name></p>
            </div>
            <span class="gcq-header-controls so-find-mark" aria-hidden="true"></span>
            <div class="so-time z-10 flex shrink-0 items-center gap-4 font-title date-time-hover-group relative">
${headerDateHTML()}
${headerTimeHTML()}
                <div class="gcq-header-controls gcq-header-pill flex items-center gap-1 rounded-full p-1 overflow-visible">
                    <div data-gcq-update-mount class="gcq-update-mount hidden shrink-0" aria-live="polite"></div>
                    <button type="button" id="secretary-logout-btn"
                        class="gcq-hbtn gcq-hbtn--danger bg-red-500/80 hover:bg-red-500 text-white h-8 w-8 rounded-full bubbly-button flex items-center justify-center border border-white/30"
                        title="Log Out" aria-label="Log Out">
                        ${HEADER_ICON_EXIT}
                    </button>
                </div>
            </div>
        </header>
    </div>`;

// One search for the whole Office (features/secretary/finder.js): over the header on a computer, under it on a phone.
const officeFinder = `
    <div class="so-find" role="search">
        <label class="so-find__box">
            ${glyph('search')}
            <input type="search" id="secretary-find" placeholder="Find a student, a class or a page" autocomplete="off" spellcheck="false"
                role="combobox" aria-expanded="false" aria-controls="secretary-find-results" aria-autocomplete="list" aria-label="Find a student, a class or a page">
            <kbd aria-hidden="true">/</kbd>
        </label>
        <div class="so-find__results hidden" id="secretary-find-results" role="listbox" aria-label="Found"></div>
    </div>`;

const book = ({ tab, area = '', object, label, tone, active }) => `
            <button type="button" class="so-book so-book--${tone}${area ? '' : ` nav-button${active ? ' active' : ''}`}${active ? ' is-open' : ''}"
                ${area ? `data-secretary-tab-link="${tab}" data-secretary-admin-subtab="${area}" data-secretary-book="${area}"` : `data-secretary-tab="${tab}" data-secretary-book="${tab}"`}
                aria-current="${active ? 'page' : 'false'}">
                ${officeObject(object)}<span class="text">${label}</span>
            </button>`;

const officeShelf = `
    <nav id="secretary-bottom-nav" class="so-shelf" aria-label="School Office pages">
        <div class="so-shelf__case">
            ${[
                { tab: 'home', object: 'bell', label: 'Home', tone: 'sky', active: true },
                { tab: 'school', object: 'school', label: 'School', tone: 'green' },
                { tab: 'grades', object: 'scroll', label: 'Grades', tone: 'gold' },
                { tab: 'messages', object: 'letter', label: 'Messages', tone: 'violet' }
            ].map(book).join('')}
            <button type="button" class="so-shelf__plate nav-button" data-secretary-tab="admin" aria-current="false"><span class="text">Admin</span></button>
            ${[
                { tab: 'admin', area: 'registry', object: 'cabinet', label: 'Students &amp; Classes', tone: 'rose' },
                { tab: 'admin', area: 'families', object: 'key', label: 'Family Logins', tone: 'teal' },
                { tab: 'admin', area: 'year', object: 'calendar', label: 'School Year', tone: 'orange' },
                { tab: 'admin', area: 'settings', object: 'home', label: 'School Details', tone: 'blue' },
                { tab: 'admin', area: 'grading', object: 'pencil', label: 'Grading', tone: 'plum' }
            ].map(book).join('')}
        </div>
    </nav>`;

// The Family Portal has its own home-like shell (header and tab bar) on every screen size.
const familyHeader = `
    <header class="fp-header" aria-label="Πύλη γονέων">
        <div class="fp-header__town" aria-hidden="true">
            <span class="fp-town fp-town--back"></span>
            <span class="fp-town fp-town--front"></span>
            <span class="fp-town fp-town--windows"></span>
        </div>
        <div class="fp-header__row">
            <div class="fp-portrait" data-parent-portrait aria-hidden="true"><span>?</span></div>
            <div class="fp-header__copy">
                <p class="fp-header__eyebrow"><i class="fas fa-house-chimney-window" aria-hidden="true"></i> <span data-parent-i18n="portal">Πύλη γονέων</span><span class="fp-header__school" data-parent-school></span></p>
                <h1 class="fp-header__title" data-parent-title>Φόρτωση…</h1>
                <p class="fp-header__sub" data-parent-student-name></p>
            </div>
            <div class="fp-header__actions">
                <button type="button" id="parent-lang-btn" class="fp-lang" aria-label="Γλώσσα / Language" title="Γλώσσα / Language" aria-haspopup="dialog">
                    <i class="fas fa-globe" aria-hidden="true"></i><span class="fp-lang__code" data-lang-code>ΕΛ</span>
                </button>
                <button type="button" id="parent-refresh-btn" class="fp-icon-btn" title="Έλεγχος για νέα" aria-label="Έλεγχος για νέα">
                    <i class="fas fa-rotate" aria-hidden="true"></i>
                </button>
                <button type="button" id="parent-logout-btn" class="fp-icon-btn fp-icon-btn--quiet" title="Αποσύνδεση" aria-label="Αποσύνδεση">
                    <i class="fas fa-arrow-right-from-bracket" aria-hidden="true"></i>
                </button>
            </div>
        </div>
    </header>`;

// Lumi's star for the Tips tab: one flat path so it takes the tab's colour.
// Lumi as a tab icon: one solid colour like the other icons, the face cut out of the star.
const NAV_LUMI = '<svg class="fp-nav__lumi" viewBox="0 3 100 90" aria-hidden="true" focusable="false"><defs><mask id="fp-nav-lumi-face"><rect x="0" y="0" width="100" height="100" fill="#fff"/><circle cx="42" cy="53" r="5" fill="#000"/><circle cx="58" cy="53" r="5" fill="#000"/><path d="M43 63q7 5.5 14 0" stroke="#000" stroke-width="4.5" fill="none" stroke-linecap="round"/></mask></defs><path mask="url(#fp-nav-lumi-face)" d="M45.4 8.7Q50 0 54.6 8.7L60.7 20.3Q65.3 29 75 30.6L87.9 32.9Q97.6 34.5 90.7 41.6L81.6 51Q74.7 58 76.1 67.8L78 80.7Q79.4 90.5 70.6 86.1L58.8 80.3Q50 76 41.2 80.3L29.4 86.1Q20.6 90.5 22 80.7L23.9 67.8Q25.3 58 18.4 51L9.3 41.6Q2.4 34.5 12.1 32.9L25 30.6Q34.7 29 39.3 20.3Z" fill="currentColor"/></svg>';

const familyNav = `
    <nav id="parent-bottom-nav" class="fp-nav" aria-label="Πύλη γονέων">
        ${[
            { key: 'home', icon: 'fa-house', label: 'Αρχική' },
            { key: 'homework', icon: 'fa-book-open', label: 'Εργασίες' },
            { key: 'progress', icon: 'fa-seedling', label: 'Πρόοδος' },
            { key: 'tips', icon: 'lumi', label: 'Συμβουλές' },
            { key: 'messages', icon: 'fa-envelope', label: 'Μηνύματα' }
        ].map(({ key, icon, label }, index) => `
            <button type="button" class="fp-nav__btn fp-nav__btn--${key}${index === 0 ? ' active' : ''}" data-parent-tab="${key}" aria-current="${index === 0 ? 'page' : 'false'}">
                <span class="fp-nav__icon">${icon === 'lumi' ? NAV_LUMI : `<i class="fas ${icon}" aria-hidden="true"></i>`}<span class="fp-nav__badge hidden" data-parent-badge="${key}"></span></span>
                <span class="fp-nav__label" data-parent-i18n="${key}">${label}</span>
            </button>
        `).join('')}
    </nav>`;

export const roleShellsHTML = `
    <div id="parent-screen" class="hidden role-shell fp-shell flex flex-col h-full overflow-hidden" data-time="day">
        ${familyHeader}
        <main class="fp-main flex-1 overflow-y-auto custom-scrollbar min-h-0">
            <section class="fp-tab" data-parent-section="home"></section>
            <section class="fp-tab hidden" data-parent-section="homework"></section>
            <section class="fp-tab hidden" data-parent-section="progress"></section>
            <section class="fp-tab hidden" data-parent-section="tips"></section>
            <section class="fp-tab hidden" data-parent-section="messages"></section>
        </main>
        ${familyNav}
    </div>

    <div id="secretary-screen" class="hidden role-shell role-shell--secretary flex flex-col h-full overflow-hidden">
        ${officeHeader}
        ${officeFinder}
        ${officeShelf}
        <div class="so-clouds" aria-hidden="true"><i></i><i></i><i></i></div>
        <main class="role-main secretary-role-main flex-1 overflow-y-auto custom-scrollbar min-h-0">
            <section class="role-tab" data-secretary-section="home"></section>
            <section class="role-tab hidden" data-secretary-section="school"></section>
            <section class="role-tab hidden" data-secretary-section="grades"></section>
            <section class="role-tab hidden" data-secretary-section="messages"></section>
            <section class="role-tab hidden" data-secretary-section="admin"></section>
        </main>
    </div>
`;
