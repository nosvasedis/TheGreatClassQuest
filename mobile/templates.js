import { officeObject } from '../features/secretary/glyphs.mjs';
import { starsHtml } from '../ui/heavens.js';
import { DEFAULT_SKY_SCENE, trimSparksHTML } from '../templates/app/header.js';
import { buildCloudsHtml } from '../features/skyWeatherArt.js';
import { PHONE_PINS, drapeHtml } from '../ui/headerDrape.mjs';
import { HEADER_ICON_BOOK, HEADER_ICON_CHEVRON, HEADER_ICON_EXIT, HEADER_ICON_GEAR, HEADER_ICON_GENERAL, HEADER_ICON_WAND } from '../ui/headerIcons.mjs';
import { navIconSvg } from '../ui/navIcons.mjs';
const APP_LOGO_URL = new URL('../assets/great-class-quest-logo.svg', import.meta.url).href;

const HEADER_CLOUDS = `
    <div class="m-header__glow" aria-hidden="true"></div>
    <div class="m-header__clouds wx-clouds" aria-hidden="true">${buildCloudsHtml(DEFAULT_SKY_SCENE, 'mobile')}</div>
    <div class="wx-stage wx-stage--mobile" aria-hidden="true"></div>
    <div class="sky-theater-sky m-sky-theater-sky" aria-hidden="true"></div>`;

// Same gilded thread as the desktop header (styles/header_flourish.css), sized for a phone.
const HEADER_TRIM = `
    <div class="m-header__trim" aria-hidden="true">
        ${drapeHtml(PHONE_PINS, 'm-header__thread')}
        <span class="m-header__bead" style="--x: 12%; --d: -0.4s"></span>
        <span class="m-header__bead" style="--x: 31%; --d: -2.1s"></span>
        <svg class="m-header__gem" viewBox="0 0 96 20" focusable="false">
            <path d="M4 10 C 16 10, 26 5, 38 9 C 30 8.5, 22 13, 4 10 Z" fill="#fff7d6"/>
            <path d="M92 10 C 80 10, 70 5, 58 9 C 66 8.5, 74 13, 92 10 Z" fill="#fff7d6"/>
            <path d="M48 1.5 L56.5 10 L48 18.5 L39.5 10 Z" fill="#fcd34d" stroke="#fffdf2" stroke-width="1.4"/>
            <path d="M48 5.5 L52.5 10 L48 14.5 L43.5 10 Z" fill="#fffdf2" opacity="0.85"/>
        </svg>
        <span class="m-header__bead" style="--x: 69%; --d: -1.3s"></span>
        <span class="m-header__bead" style="--x: 88%; --d: -3s"></span>
        ${trimSparksHTML}
    </div>`;

const TITLE_SWASH = `
    <svg class="m-header__swash" viewBox="0 0 260 18" aria-hidden="true" focusable="false">
        <path d="M4 11 C 46 15, 86 4, 128 9 S 206 14, 238 7" fill="none" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M60 13.2 C 92 15.5, 118 10.5, 150 12.4" fill="none" stroke="#fffbe8" stroke-width="1" stroke-linecap="round" opacity="0.75"/>
        <path class="m-header__star" d="M249 7 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" fill="#fff7d6"/>
    </svg>`;

const HEADER_ACTION_BTN = (id, icon, label, extraClass = '') => `
    <button type="button" id="${id}" class="m-header-btn m-header-btn--mini m-pressable bubbly-button ${extraClass}" title="${label}" aria-label="${label}">
        ${icon.startsWith('<svg') ? icon : `<i class="fas ${icon}"></i>`}
    </button>`;

const teacherHeaderHTML = `
    <header id="m-teacher-header" class="m-header m-header--teacher" aria-label="App header">
        <div class="header-night-stars" aria-hidden="true">${starsHtml()}</div>
        ${HEADER_CLOUDS}
        <div class="m-header__row m-header__row--primary">
            <div class="m-header__brand m-header__brand--pressable" id="m-teacher-brand">
                <img class="m-header__logo" src="${APP_LOGO_URL}" alt="" width="44" height="44" decoding="async" />
                <span class="m-header__title-wrap">
                    <h1 class="m-header__title font-title" data-text="The Great Class Quest">The Great Class Quest</h1>
                    ${TITLE_SWASH}
                </span>
                <div class="m-header__brand-sparkle" aria-hidden="true">
                    <span class="m-header__sparkle-star m-hss-1">✨</span>
                    <span class="m-header__sparkle-star m-hss-2">⭐</span>
                    <span class="m-header__sparkle-star m-hss-3">✨</span>
                </div>
            </div>
        </div>
        <div class="m-header__row m-header__row--class">
            <button type="button" id="m-class-selector-btn" class="m-class-pill m-class-pill--compact m-pressable bubbly-button" aria-haspopup="dialog" aria-label="Choose class">
                <span id="m-class-selector-logo" class="m-class-pill__logo" aria-hidden="true">${HEADER_ICON_GENERAL}</span>
                <span class="m-class-pill__copy">
                    <span id="m-class-selector-eyebrow" class="m-class-pill__eyebrow">Viewing</span>
                    <span id="m-class-selector-text" class="m-class-pill__text">General</span>
                </span>
                ${HEADER_ICON_CHEVRON.replace('gcq-hico--chev', 'gcq-hico--chev m-class-pill__chev')}
            </button>

            <div class="m-header__clock m-header__clock--center" aria-live="polite">
                <span id="m-current-time" class="m-header__time" data-text="--:--">--:--</span>
                <span id="m-current-date" class="m-header__date" data-text="Loading…">Loading…</span>
            </div>

            <div class="m-header__actions">
                <div id="m-gcq-update-ready-mount" data-gcq-update-mount class="m-header__update-mount" aria-live="polite"></div>
                ${HEADER_ACTION_BTN('m-app-info-btn', HEADER_ICON_BOOK, 'Game Guide')}
                ${HEADER_ACTION_BTN('m-header-settings-btn', HEADER_ICON_GEAR, 'Settings')}
            </div>
        </div>
        ${HEADER_TRIM}
    </header>`;

// Phone dock: a floating glass "sky island" (not the desktop clouds). One coloured gem slides under
// the open tab (mobile/dock.js); Award Stars, the thing a teacher does most on a phone, is a raised
// gold star coin in the middle. Styles: mobile/styles/chrome.css ("Sky island dock").
const tabIcon = (tab) => `<span class="icon gcq-nico-wrap">${navIconSvg(tab)}</span>`;
/** `icon`: a tab id wears its own drawn icon (ui/navIcons.mjs); a Font Awesome name stays a glyph (School Office). */
const dockBtn = (attrs, color, icon, label, aria, extra = '') => `
        <button type="button" class="nav-button m-dock-btn m-pressable nav-color-${color}${extra}" ${attrs} aria-label="${aria}">
            <span class="m-dock-icon" aria-hidden="true">${navIconSvg(icon) ? tabIcon(icon) : `<i class="fas ${icon} icon"></i>`}</span><span class="text">${label}</span>
        </button>`;

const teacherDockHTML = `
    <nav id="m-teacher-dock" class="m-dock m-dock--teacher" aria-label="Main navigation">
        <span class="m-dock-ind" aria-hidden="true"></span>
        <button type="button" class="nav-button m-dock-btn m-pressable nav-color-cyan active" data-tab="about-tab" aria-label="Home" aria-current="page">
            <span class="m-dock-icon" aria-hidden="true">${tabIcon('about-tab')}</span><span class="text">Home</span>
        </button>${dockBtn('data-tab="class-leaderboard-tab"', 'amber', 'class-leaderboard-tab', 'Team', 'Team Quest')}
        <button type="button" class="nav-button m-dock-btn m-dock-btn--coin m-pressable nav-color-rose" data-tab="award-stars-tab" aria-label="Award Stars">
            <span class="m-dock-coin" aria-hidden="true">${tabIcon('award-stars-tab')}</span><span class="text">Award</span>
        </button>${dockBtn('data-tab="student-leaderboard-tab"', 'purple', 'student-leaderboard-tab', 'Heroes', 'Heroes')}
        <button type="button" id="m-more-btn" class="nav-button m-dock-btn m-pressable nav-color-indigo" aria-label="More" aria-haspopup="dialog" aria-expanded="false">
            <span class="m-dock-icon" aria-hidden="true"><span class="icon gcq-nico-wrap" id="m-more-btn-icon">${navIconSvg('more')}</span><span class="m-dock-more-dots"><i></i><i></i><i></i></span></span><span class="text" id="m-more-btn-text">More</span>
        </button>
    </nav>`;

const moreItem = (tab, color, label, hint) => `
    <button type="button" class="nav-button m-more-item m-pressable ${color}" data-tab="${tab}" aria-label="${label}">
        <span class="m-more-item__medal" aria-hidden="true">${tabIcon(tab)}</span>
        <span class="text">${label}</span>
        <span class="m-more-item__hint">${hint}</span>
    </button>`;

const moreSheetHTML = `
    <div id="m-more-sheet" class="m-sheet m-sheet--more" role="dialog" aria-modal="true" aria-label="More destinations" aria-hidden="true">
        <button type="button" class="m-sheet__backdrop" data-m-sheet-close="more" tabindex="-1" aria-label="Close"></button>
        <div class="m-sheet__panel">
            <div class="m-sheet__grabber" aria-hidden="true"></div>
            <div class="m-sheet__heading m-sheet__heading--compact">
                <p class="m-sheet__eyebrow">Every corner of the Quest</p>
                <h2 class="m-sheet__title font-title">Jump to&hellip;</h2>
                <button type="button" id="m-more-close-btn" class="m-sheet__close m-pressable bubbly-button" aria-label="Close"><i class="fas fa-times"></i></button>
            </div>
            <div class="m-sheet__list m-more-grid">
                ${moreItem('shop-tab', 'nav-color-lime', 'Mystic Market', 'Spend Gold')}
                ${moreItem('guilds-tab', 'nav-color-guild', 'Guild Hall', 'Four guilds')}
                ${moreItem('adventure-log-tab', 'nav-color-teal', 'Adventure Log', 'Class diary')}
                ${moreItem('scholars-scroll-tab', 'nav-color-scroll', "Scholar's Scroll", 'Tests & marks')}
                ${moreItem('calendar-tab', 'nav-color-blue', 'Quest Calendar', 'Plan the days')}
                ${moreItem('reward-ideas-tab', 'nav-color-indigo', 'Training Grounds', 'Class games')}
                ${moreItem('manage-students-tab', 'nav-color-fuchsia', 'Student Roster', 'Your heroes')}
                <button type="button" id="m-quest-remote-item" class="nav-button m-more-item m-pressable nav-color-amber hidden" aria-label="Quest Remote">
                    <span class="m-more-item__medal" aria-hidden="true"><span class="icon gcq-nico-wrap">${HEADER_ICON_WAND}</span></span>
                    <span class="text">Quest Remote</span>
                    <span class="m-more-item__hint">Run the projector</span>
                </button>
                ${moreItem('options-tab', 'nav-color-gray', 'Settings', 'Classes & tools')}
            </div>
            <div class="m-sheet__footer">
                <button type="button" id="m-more-guide-btn" class="m-sheet__footer-btn m-pressable">
                    <i class="fas fa-book-open-reader" aria-hidden="true"></i><span>Game Guide</span>
                </button>
                <button type="button" id="m-logout-btn" class="m-sheet__footer-btn m-sheet__footer-btn--leave m-pressable">
                    <i class="fas fa-sign-out-alt" aria-hidden="true"></i><span>Log out</span>
                </button>
            </div>
        </div>
    </div>`;

const classPickerSheetHTML = `
    <div id="m-class-picker-sheet" class="m-sheet m-sheet--picker" role="dialog" aria-modal="true" aria-label="Choose a class" aria-hidden="true">
        <button type="button" class="m-sheet__backdrop" data-m-sheet-close="picker" tabindex="-1" aria-label="Close"></button>
        <div class="m-sheet__panel">
            <div class="m-sheet__grabber" aria-hidden="true"></div>
            <div class="m-sheet__heading">
                <p class="m-sheet__eyebrow" id="m-class-picker-eyebrow">Currently viewing</p>
                <h2 class="m-sheet__title font-title">Choose a class</h2>
                <button type="button" id="m-class-picker-close-btn" class="m-sheet__close m-pressable bubbly-button" aria-label="Close"><i class="fas fa-times"></i></button>
            </div>
            <div class="m-sheet__list m-class-picker">
                <button type="button" id="m-class-follow-schedule" class="m-class-option m-class-option--special m-pressable">
                    <span class="m-class-option__logo" aria-hidden="true">⏰</span>
                    <span class="m-class-option__body"><strong>Follow today's schedule</strong><small>Auto-switch to the class in session, or General when none is</small></span>
                    <span class="m-class-option__switch" aria-hidden="true"><span></span></span>
                </button>
                <button type="button" id="m-class-general-option" class="m-class-option m-class-option--special m-pressable" data-m-class-id="">
                    <span class="m-class-option__logo" aria-hidden="true">🏫</span>
                    <span class="m-class-option__body"><strong>General view</strong><small>See everything at once</small></span>
                    <i class="fas fa-check m-class-option__chev" aria-hidden="true"></i>
                </button>
                <p class="m-class-picker__label">Your classes</p>
                <div id="m-class-list" class="m-class-picker__list"></div>
            </div>
        </div>
    </div>`;

const optionsSubtabDropdownHTML = `
    <div class="m-subtab-dropdown" id="m-options-subtab-dropdown">
        <button type="button" id="m-options-subtab-trigger" class="m-subtab-dropdown__trigger m-pressable bubbly-button" aria-haspopup="dialog" aria-expanded="false" aria-label="Choose settings section">
            <span class="m-subtab-dropdown__icon" id="m-options-subtab-trigger-icon" aria-hidden="true"><i class="fas fa-chalkboard-teacher"></i></span>
            <span class="m-subtab-dropdown__copy">
                <span class="m-subtab-dropdown__eyebrow">Section</span>
                <span class="m-subtab-dropdown__label" id="m-options-subtab-trigger-label">My Classes</span>
            </span>
            <i class="fas fa-chevron-down m-subtab-dropdown__chev" aria-hidden="true"></i>
        </button>
    </div>`;

const optionsSubtabSheetHTML = `
    <div id="m-options-subtab-sheet" class="m-sheet m-sheet--subtab" role="dialog" aria-modal="true" aria-label="Choose settings section" aria-hidden="true">
        <button type="button" class="m-sheet__backdrop" data-m-sheet-close="subtab" tabindex="-1" aria-label="Close"></button>
        <div class="m-sheet__panel">
            <div class="m-sheet__grabber" aria-hidden="true"></div>
            <div class="m-sheet__heading m-sheet__heading--compact">
                <p class="m-sheet__eyebrow">Teacher Settings</p>
                <h2 class="m-sheet__title font-title">Jump to section</h2>
                <button type="button" id="m-options-subtab-close-btn" class="m-sheet__close m-pressable bubbly-button" aria-label="Close"><i class="fas fa-times"></i></button>
            </div>
            <div class="m-sheet__list" id="m-options-subtab-list"></div>
        </div>
    </div>`;

const roleHeaderHTML = (role, markIcon, eyebrow, titleId, subtitleId, actions) => `
    <header id="m-${role}-header" class="m-header m-header--role m-header--${role}" aria-label="${eyebrow} header">
        ${HEADER_CLOUDS}
        <div class="m-header__row m-header__row--primary">
            <div class="m-header__brand m-header__brand--pressable" id="m-${role}-brand">
                <img class="m-header__logo" src="${APP_LOGO_URL}" alt="" width="40" height="40" decoding="async" />
                <div class="m-header__copy">
                    <p class="m-header__eyebrow">${eyebrow}</p>
                    <h1 id="${titleId}" class="m-header__title font-title" data-text="Loading…">Loading…</h1>
                    <p id="${subtitleId}" class="m-header__subtitle"></p>
                </div>
                <div class="m-header__brand-sparkle" aria-hidden="true">
                    <span class="m-header__sparkle-star m-hss-1">✨</span>
                    <span class="m-header__sparkle-star m-hss-2">⭐</span>
                    <span class="m-header__sparkle-star m-hss-3">✨</span>
                </div>
            </div>
            <div class="m-header__actions">
                ${actions}
            </div>
        </div>
        ${HEADER_TRIM}
    </header>`;

const secretaryHeaderHTML = roleHeaderHTML(
    'secretary',
    'fa-wand-magic-sparkles',
    'School Office',
    'm-secretary-title',
    'm-school-name',
    '<div data-gcq-update-mount class="m-header__update-mount" aria-live="polite"></div>'
    + HEADER_ACTION_BTN('m-secretary-logout-btn', HEADER_ICON_EXIT, 'Log out', 'm-header-btn--danger')
);

// The Office's own objects (features/secretary/glyphs.mjs), as on its shelf on a computer.
const officeDockBtn = (tab, color, object, label) => `
        <button type="button" class="nav-button m-dock-btn m-pressable nav-color-${color}${tab === 'home' ? ' active' : ''}" data-secretary-tab="${tab}" aria-label="${label}"${tab === 'home' ? ' aria-current="page"' : ''}>
            <span class="m-dock-icon" aria-hidden="true">${officeObject(object)}</span><span class="text">${label}</span>
        </button>`;

const secretaryDockHTML = `
    <nav id="m-secretary-dock" class="m-dock m-dock--secretary" aria-label="School office navigation">
        <span class="m-dock-ind" aria-hidden="true"></span>${[
        ['home', 'cyan', 'bell', 'Home'], ['school', 'green', 'school', 'School'], ['grades', 'amber', 'scroll', 'Grades'],
        ['messages', 'purple', 'letter', 'Messages'], ['admin', 'indigo', 'cabinet', 'Admin']
    ].map((item) => officeDockBtn(...item)).join('')}
    </nav>`;

export const mobileHomeShellHTML = `
    <div id="home-dashboard-mobile" class="m-home-root"></div>`;

export function injectMobileShells() {
    const appScreen = document.getElementById('app-screen');
    if (appScreen && !document.getElementById('m-teacher-header')) {
        const desktopHeader = document.getElementById('award-header-atmosphere');
        if (desktopHeader) {
            desktopHeader.insertAdjacentHTML('afterend', teacherHeaderHTML);
        } else {
            appScreen.insertAdjacentHTML('afterbegin', teacherHeaderHTML);
        }
        const bottomNav = document.getElementById('bottom-nav-bar');
        if (bottomNav) {
            bottomNav.insertAdjacentHTML('afterend', teacherDockHTML);
        } else {
            appScreen.insertAdjacentHTML('beforeend', teacherDockHTML);
        }
        const aboutTab = document.getElementById('about-tab');
        if (aboutTab) {
            aboutTab.insertAdjacentHTML('beforeend', mobileHomeShellHTML);
        }
        const subtabBar = document.querySelector('#options-tab .options-subtab-bar');
        if (subtabBar && !document.getElementById('m-options-subtab-dropdown')) {
            subtabBar.insertAdjacentHTML('beforebegin', optionsSubtabDropdownHTML);
        }
    }

    const secretaryScreen = document.getElementById('secretary-screen');
    if (secretaryScreen && !document.getElementById('m-secretary-header')) {
        const secretaryMain = secretaryScreen.querySelector('.role-main');
        if (secretaryMain) {
            secretaryMain.insertAdjacentHTML('beforebegin', secretaryHeaderHTML);
        } else {
            secretaryScreen.insertAdjacentHTML('afterbegin', secretaryHeaderHTML);
        }
        const secretaryNav = document.getElementById('secretary-bottom-nav');
        if (secretaryNav) {
            secretaryNav.insertAdjacentHTML('afterend', secretaryDockHTML);
        } else {
            secretaryScreen.insertAdjacentHTML('beforeend', secretaryDockHTML);
        }
    }

    const appRoot = document.getElementById('app-root');
    if (appRoot && !document.getElementById('m-more-sheet')) {
        appRoot.insertAdjacentHTML('beforeend', moreSheetHTML + classPickerSheetHTML + optionsSubtabSheetHTML);
    }
}
