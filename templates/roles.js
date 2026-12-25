import { DEFAULT_SKY_SCENE, headerTrimHTML, titleFlourishHTML, pillStarHTML, headerDateHTML, headerTimeHTML } from './app/header.js';
import { buildCloudsHtml } from '../features/skyWeatherArt.js';
import { HEADER_ICON_EXIT } from '../ui/headerIcons.mjs';

// Same sky, trim, title face, pill, date and clock as the teacher header (templates/app/header.js).
const roleHeader = (role, titleAttr, subtitleAttr, logoutId) => `
    <div class="role-header-atmosphere role-header-atmosphere--${role} gcq-sky-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">
        <header class="gcq-sky-header relative z-[1] flex w-full items-center justify-between gap-3 bg-transparent p-4 shadow-none overflow-visible">
            <div class="header-night-stars absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true"></div>
            <div class="header-sky-clouds wx-clouds absolute inset-0 z-[1] overflow-hidden pointer-events-none" aria-hidden="true">${buildCloudsHtml(DEFAULT_SKY_SCENE, 'header')}</div>
${headerTrimHTML}
            <div class="role-header-brand z-10 min-w-0 flex flex-1 flex-col justify-between overflow-visible">
                <div class="gcq-title-wrap">
                    <h1 class="font-title text-2xl text-white sm:text-4xl whitespace-nowrap" ${titleAttr} data-text="Loading...">Loading...</h1>
${titleFlourishHTML}
                </div>
                <div class="gcq-header-pill gcq-quote gcq-office-pill self-start inline-flex items-center rounded-full mt-2 min-w-0 max-w-full">
                    ${pillStarHTML('l')}
                    <p class="gcq-quote__text truncate"><span class="gcq-office-pill__eyebrow">School Office</span><span class="gcq-office-pill__dot" aria-hidden="true">·</span><span ${subtitleAttr}></span></p>
                    ${pillStarHTML('r')}
                </div>
            </div>
            <div class="z-10 ml-auto flex shrink-0 flex-col justify-between items-end font-title date-time-hover-group relative">
${headerDateHTML()}
                <div class="relative z-[4] mt-2 flex items-center gap-2 sm:gap-4">
                    <div class="gcq-header-controls gcq-header-pill flex items-center gap-1 rounded-full p-1 overflow-visible">
                        <div data-gcq-update-mount class="gcq-update-mount hidden shrink-0" aria-live="polite"></div>
                        <button type="button" id="${logoutId}"
                            class="gcq-hbtn gcq-hbtn--danger bg-red-500/80 hover:bg-red-500 text-white h-7 w-7 rounded-full bubbly-button flex items-center justify-center border border-white/30 sm:h-8 sm:w-8"
                            title="Log Out" aria-label="Log Out">
                            ${HEADER_ICON_EXIT}
                        </button>
                    </div>
${headerTimeHTML()}
                </div>
            </div>
        </header>
    </div>`;

const bottomNav = (role, items) => `
    <nav id="${role}-bottom-nav" class="role-bottom-nav role-bottom-nav--${role} relative z-50 grid gap-1 p-2 shadow-inner"
        style="background: linear-gradient(to right, #89f7fe 0%, #66a6ff 100%); grid-template-columns: repeat(${items.length}, minmax(0, 1fr));">
        ${items.map(({ key, icon, label, color, active }) => `
            <button type="button" class="nav-button nav-color-${color}${active ? ' active' : ''}"
                data-${role}-tab="${key}" aria-label="${label}" aria-current="${active ? 'page' : 'false'}">
                <i class="fas ${icon} icon"></i>
                <span class="text">${label}</span>
            </button>
        `).join('')}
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
        ${roleHeader('secretary', 'data-secretary-title', 'data-school-name', 'secretary-logout-btn')}
        <main class="role-main secretary-role-main flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 min-h-0">
            <section class="role-tab max-w-7xl mx-auto" data-secretary-section="home"></section>
            <section class="role-tab max-w-4xl mx-auto hidden" data-secretary-section="school"></section>
            <section class="role-tab max-w-4xl mx-auto hidden" data-secretary-section="grades"></section>
            <section class="role-tab max-w-4xl mx-auto hidden" data-secretary-section="messages"></section>
            <section class="role-tab role-tab--admin w-full mx-auto hidden" data-secretary-section="admin"></section>
        </main>
        ${bottomNav('secretary', [
            { key: 'home', icon: 'fa-home', label: 'Home', color: 'cyan', active: true },
            { key: 'school', icon: 'fa-school', label: 'School', color: 'green' },
            { key: 'grades', icon: 'fa-chart-bar', label: 'Grades', color: 'amber' },
            { key: 'messages', icon: 'fa-comments', label: 'Messages', color: 'purple' },
            { key: 'admin', icon: 'fa-cog', label: 'Admin', color: 'indigo' }
        ])}
    </div>
`;
