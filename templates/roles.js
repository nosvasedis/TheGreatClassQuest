import { DEFAULT_SKY_SCENE, headerTrimHTML, titleFlourishHTML, headerDateHTML, headerTimeHTML } from './app/header.js';
import { buildCloudsHtml } from '../features/skyWeatherArt.js';
import { starsHtml } from '../ui/heavens.js';
import { HEADER_ICON_EXIT } from '../ui/headerIcons.mjs';
import { glyph, officeObject } from '../features/secretary/glyphs.mjs';

// The School Office. Its header is the teacher header's own sky (templates/app/header.js) on one line, with the
// search in the middle. The pages are leather books on a honey-wood shelf at the left; a phone has a dock instead
// (mobile/templates.js). Styles: styles/secretary_office.css.
const officeHeader = `
    <div class="role-header-atmosphere so-sky-head gcq-sky-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">
        <header class="gcq-sky-header relative z-[1] flex w-full items-center justify-between gap-3 bg-transparent p-4 shadow-none overflow-visible">
            <div class="header-night-stars absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">${starsHtml()}</div>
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

// The Family Portal has its own shell on every screen size: a painted cottage (features/parent/scene.js),
// the family's letter below it, and ribbon tabs. Its drawings arrive with features/parentPortal.js.
const familyHeader = `
            <header class="fp-header" aria-label="Πύλη γονέων">
                <div class="fp-scene" data-parent-scene aria-hidden="true"></div>
                <div class="fp-header__row">
                    <div class="fp-portrait" aria-hidden="true"><span class="fp-portrait__face" data-parent-portrait><span>?</span></span></div>
                    <div class="fp-header__copy">
                        <h1 class="fp-header__title" data-parent-title>Φόρτωση…</h1>
                        <p class="fp-header__sub" data-parent-student-name></p>
                        <p class="fp-header__school" data-parent-school></p>
                    </div>
                    <div class="fp-header__actions">
                        <button type="button" id="parent-lang-btn" class="fp-coin fp-coin--lang" aria-label="Γλώσσα / Language" title="Γλώσσα / Language" aria-haspopup="dialog"><span data-lang-code>ΕΛ</span></button>
                        <button type="button" id="parent-refresh-btn" class="fp-coin" title="Έλεγχος για νέα" aria-label="Έλεγχος για νέα" data-fp-glyph="again"></button>
                        <button type="button" id="parent-logout-btn" class="fp-coin" title="Αποσύνδεση" aria-label="Αποσύνδεση" data-fp-charm="door"></button>
                    </div>
                </div>
            </header>`;

const familyNav = `
            <nav id="parent-bottom-nav" class="fp-nav" aria-label="Πύλη γονέων">
                ${[['home', 'cottage', 'Αρχική'], ['homework', 'book', 'Εργασίες'], ['progress', 'sprout', 'Πρόοδος'], ['tips', 'lumi', 'Συμβουλές'], ['messages', 'envelope', 'Μηνύματα']].map(([key, icon, label], index) => `
                <button type="button" class="fp-nav__btn fp-nav__btn--${key}${index === 0 ? ' active' : ''}" data-parent-tab="${key}" aria-current="${index === 0 ? 'page' : 'false'}">
                    <span class="fp-nav__icon"><span data-fp-charm="${icon}"></span><span class="fp-nav__badge hidden" data-parent-badge="${key}"></span></span>
                    <span class="fp-nav__label" data-parent-i18n="${key}">${label}</span>
                </button>`).join('')}
            </nav>`;

export const roleShellsHTML = `
    <div id="parent-screen" class="hidden role-shell fp-shell flex flex-col h-full overflow-hidden" data-time="day" data-tab="home">
        <div class="fp-sky" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>
        <div class="fp-main flex-1 overflow-y-auto custom-scrollbar min-h-0">${familyHeader}${familyNav}
            <main class="fp-book">
                <section class="fp-tab" data-parent-section="home"></section>
                <section class="fp-tab hidden" data-parent-section="homework"></section>
                <section class="fp-tab hidden" data-parent-section="progress"></section>
                <section class="fp-tab hidden" data-parent-section="tips"></section>
                <section class="fp-tab hidden" data-parent-section="messages"></section>
            </main>
        </div>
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
