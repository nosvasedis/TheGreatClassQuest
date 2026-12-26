// ui/authScreen.js — the sign-in book's presentation: role copy, friendly error cards,
// password peek, Caps Lock warning, username hint, QR deep link and remembered role.
// app.js owns the sign-in flow itself; this file only shapes what people see.

import { escapeHtml } from '../utils/html.mjs';
import { popIn, popAway } from './windowMotion.js';
import { friendlyAuthError } from '../utils/friendlyErrors.js';
import { normalizeUsername, ROLE_PARENT, ROLE_SECRETARY, ROLE_TEACHER } from '../utils/roles.js';
import { getFamilyLang, setFamilyLang } from '../utils/familyLang.js';
import { watchAuthFamilyLanguage, syncAuthFamilyLanguage } from './authFamilyWords.js';
import { morphAuthGate } from './authRoleMorph.js';
import { authIcon } from './authIcons.mjs';
import { charmHtml } from '../features/homeCharms.mjs';

const LAST_ROLE_KEY = 'gcq.lastAuthRole';
const LAST_USERNAME_KEY = 'gcq_lastAuthUsername';
const VALID_ROLES = new Set([ROLE_TEACHER, ROLE_PARENT, ROLE_SECRETARY]);

// Words a link or QR code may use for each door.
const DEEP_LINK_ROLES = {
    parent: ROLE_PARENT,
    parents: ROLE_PARENT,
    family: ROLE_PARENT,
    families: ROLE_PARENT,
    teacher: ROLE_TEACHER,
    teachers: ROLE_TEACHER,
    secretary: ROLE_SECRETARY,
    office: ROLE_SECRETARY,
    admin: ROLE_SECRETARY
};

export const AUTH_ROLE_COPY = {
    [ROLE_TEACHER]: {
        keystone: 'book',
        kicker: 'Welcome back, teacher',
        lede: 'Your classes, stars and adventures are waiting beyond the gate.',
        list: [
            ['star', 'Award stars and watch the class sky light up'],
            ['book', 'Keep the Adventure Log and trials in one place'],
            ['shields', 'Guide guilds, quests and ceremonies']
        ],
        login: { title: 'Teacher sign in', subtitle: 'Use the email you signed up with.' },
        signup: { title: 'Create your teacher account', subtitle: 'It takes a minute. The school office will see you once you join.' },
        footnote: 'Families: scan the school’s QR code to land straight on the Parent sign-in.'
    },
    [ROLE_PARENT]: {
        keystone: 'cottage',
        kicker: 'Welcome, families',
        lede: 'Follow your child’s quest from home: homework, stars, progress and notes from school.',
        list: [
            ['scroll', 'See homework and upcoming tests'],
            ['star', 'Celebrate the stars your child earns'],
            ['quill', 'Send a note to the school office']
        ],
        login: { title: 'Family sign in', subtitle: 'Use the username and password the school gave you.' },
        footnote: 'Lost your details? Your child’s teacher or the school office can set a new password in seconds.'
    },
    [ROLE_SECRETARY]: {
        keystone: 'scroll',
        kicker: 'School office',
        lede: 'Enrol students, open classes, manage family logins and keep the school year on track.',
        list: [
            ['faces', 'Students, classes and former students'],
            ['cottage', 'Family logins for every student'],
            ['calendar', 'School year, holidays and grading']
        ],
        login: { title: 'Secretary sign in', subtitle: 'Use the username chosen when the school was activated.' },
        footnote: ''
    }
};

const ACTIVATION_COPY = {
    keystone: 'castle',
    kicker: 'School activation',
    lede: 'This one-time link creates the school’s administrator account.',
    list: []
};

function readStorage(key) {
    try { return window.localStorage.getItem(key) || ''; } catch (_) { return ''; }
}

function writeStorage(key, value) {
    try {
        if (value) window.localStorage.setItem(key, value);
        else window.localStorage.removeItem(key);
    } catch (_) { /* storage unavailable */ }
}

let linkedUsername = '';
let linkedKey = '';

/** The username a family's QR code carried, handed over once. */
export function takeLinkedAuthUsername() {
    const value = linkedUsername;
    linkedUsername = '';
    return value;
}

/**
 * The role a QR code or link asked for: ?login=parent, ?role=parent or #parent.
 * The request is removed from the address bar so a refresh or bookmark stays clean.
 */
export function consumeAuthDeepLinkRole() {
    if (typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    const fromQuery = url.searchParams.get('login') || url.searchParams.get('role') || '';
    const hash = url.hash.replace(/^#/, '').trim().toLowerCase();
    const fromHash = DEEP_LINK_ROLES[hash] ? hash : '';
    const role = DEEP_LINK_ROLES[String(fromQuery || fromHash).trim().toLowerCase()] || '';
    if (!role) return '';
    // A family's own slip or notebook card also carries its username (?u=maria.p), so only the password is left to type.
    linkedUsername = String(url.searchParams.get('u') || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
    // A printed slip (which already shows the password) also carries it after the # (#k=...), so
    // the family is signed straight in. After the # it never reaches a server or its logs.
    // Notebook QR cards never carry it.
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
    linkedKey = linkedUsername && role === ROLE_PARENT ? String(hashParams.get('k') || '').slice(0, 128) : '';
    url.searchParams.delete('login');
    url.searchParams.delete('role');
    url.searchParams.delete('u');
    if (fromHash || hashParams.has('k')) url.hash = '';
    try {
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    } catch (_) { /* address bar stays as it was */ }
    return role;
}

export function readRememberedAuthRole() {
    const role = readStorage(LAST_ROLE_KEY);
    return VALID_ROLES.has(role) ? role : '';
}

export function rememberAuthRole(role) {
    if (VALID_ROLES.has(role)) writeStorage(LAST_ROLE_KEY, role);
}

/** Usernames are remembered only on devices the person marked as their own. */
export function rememberAuthUsername(role, username, { trustedDevice = false } = {}) {
    if (!trustedDevice || role === ROLE_TEACHER) return;
    writeStorage(LAST_USERNAME_KEY, username ? `${role}:${username}` : '');
}

export function readRememberedUsername(role) {
    const saved = readStorage(LAST_USERNAME_KEY);
    const [savedRole, savedUser] = saved.split(':');
    return savedRole === role ? (savedUser || '') : '';
}

/** Paints the welcome column, keystone, footnote and arrival note for a role. */
export function paintAuthRoleCopy(role, { mode = 'login', activation = false, arrivedByLink = false } = {}) {
    const screen = document.getElementById('auth-screen');
    const copy = activation ? ACTIVATION_COPY : (AUTH_ROLE_COPY[role] || AUTH_ROLE_COPY[ROLE_TEACHER]);
    if (screen) screen.dataset.authRole = activation ? 'activation' : role;

    const kicker = document.querySelector('[data-auth-welcome-kicker]');
    const lede = document.querySelector('[data-auth-welcome-lede]');
    const list = document.querySelector('[data-auth-welcome-list]');
    const footnote = document.querySelector('[data-auth-footnote]');
    const keystone = document.querySelector('[data-auth-keystone-icon]');
    if (kicker) kicker.textContent = copy.kicker;
    if (lede) lede.textContent = copy.lede;
    if (list) {
        const next = (copy.list || []).map(([icon, text]) => `<li><span class="auth-welcome__icon" aria-hidden="true">${charmHtml(icon)}</span><span>${escapeHtml(text)}</span></li>`).join('');
        if (list.dataset.role !== (activation ? 'activation' : role)) {
            list.innerHTML = next;
            list.dataset.role = activation ? 'activation' : role;
        }
    }
    if (footnote) footnote.textContent = activation ? '' : (copy.footnote || '');
    if (keystone && keystone.dataset.charm !== copy.keystone) {
        keystone.dataset.charm = copy.keystone;
        keystone.innerHTML = charmHtml(copy.keystone);
        const stone = keystone.parentElement;
        stone?.classList.remove('is-turning');
        void stone?.offsetWidth;
        stone?.classList.add('is-turning');
        setTimeout(() => stone?.classList.remove('is-turning'), 420);
    }

    document.querySelectorAll('#auth-role-switcher .auth-role-btn').forEach((btn) => {
        btn.setAttribute('aria-selected', btn.dataset.authRole === role ? 'true' : 'false');
    });
    const usernameInput = document.getElementById('login-username');
    if (usernameInput) usernameInput.placeholder = role === ROLE_SECRETARY ? 'e.g. office' : 'e.g. maria.p';
    const familyLink = arrivedByLink && role === ROLE_PARENT && !activation;
    document.getElementById('auth-arrival')?.classList.toggle('hidden', !familyLink);
    // A family that scanned its QR code only needs the Parent door: the other two step aside.
    if (screen && !familyLink) screen.classList.remove('auth-screen--family-link');
    else if (screen && familyLink && !screen.dataset.otherDoorOpened) screen.classList.add('auth-screen--family-link');
    paintFamilyLangPill(role === ROLE_PARENT && !activation);

    const forgot = document.getElementById('auth-forgot-btn');
    if (forgot) forgot.classList.toggle('hidden', activation || mode !== 'login');
    if (activation) return null;
    return (mode === 'signup' && copy.signup) || copy.login;
}

// ── Families: Greek first, one tap to English ──────────────────────────────

function paintFamilyLangPill(show) {
    const pill = document.getElementById('auth-family-lang');
    if (!pill) return;
    pill.classList.toggle('hidden', !show);
    const english = getFamilyLang() === 'en';
    const label = pill.querySelector('[data-auth-family-lang-label]');
    if (label) label.textContent = english ? 'Ελληνικά' : 'English';
    pill.lang = english ? 'el' : 'en';
    pill.setAttribute('aria-label', english ? 'Ελληνικά' : 'Read in English');
}

/** The QR code already carried the username: say so, and send the cursor to the password. */
export function noteLinkedUsernameArrival() {
    const key = linkedKey;
    linkedKey = '';
    const text = document.querySelector('[data-auth-arrival-text]');
    if (text) text.textContent = key ? 'Your slip has your details. Signing you in…' : 'Your username is already filled in. Just type your password.';
    document.getElementById('auth-screen')?.classList.add('auth-screen--username-ready');
    // The gate may still be rising behind the loading screen: wait until the field can be seen.
    let tries = 0;
    const whenVisible = () => {
        const field = document.getElementById('login-password');
        const screen = document.getElementById('auth-screen');
        if (field && field.getClientRects().length && !screen?.classList.contains('hidden') && getComputedStyle(screen).opacity > 0.9) {
            if (key && !field.value) {
                // Signed straight in. A wrong or changed password shows the usual message and
                // leaves the box empty for the family to type.
                field.value = key;
                const box = document.getElementById('auth-error');
                if (box) {
                    const watch = new MutationObserver(() => {
                        if (!box.textContent.trim()) return;
                        watch.disconnect();
                        field.value = '';
                        if (text) text.textContent = 'Your username is already filled in. Just type your password.';
                        field.focus({ preventScroll: true });
                    });
                    watch.observe(box, { childList: true, subtree: true, characterData: true });
                    setTimeout(() => watch.disconnect(), 30000);
                }
                document.getElementById('login-form')?.requestSubmit();
            } else if (!field.value) field.focus({ preventScroll: true });
        } else if (++tries < 40) setTimeout(whenVisible, 150);
    };
    setTimeout(whenVisible, 300);
}

function wireFamilyLanguage(screen) {
    watchAuthFamilyLanguage();
    document.getElementById('auth-family-lang')?.addEventListener('click', () => {
        const nextLang = getFamilyLang() === 'en' ? 'el' : 'en';
        morphAuthGate(() => {
            setFamilyLang(nextLang);
            paintFamilyLangPill(true);
            syncAuthFamilyLanguage();
        });
    });
    document.getElementById('auth-other-door')?.addEventListener('click', () => {
        screen.dataset.otherDoorOpened = '1';
        morphAuthGate(() => {
            screen.classList.remove('auth-screen--family-link');
            document.getElementById('auth-role-switcher')?.querySelector('[data-auth-role="teacher"]')?.focus({ preventScroll: true });
        });
    });
}

// ── Friendly errors ─────────────────────────────────────────────────────────

const FIELD_IDS = {
    login: { id: ['login-email-wrap', 'login-username-wrap'], password: ['login-password'], email: ['login-email-wrap'] },
    signup: { id: ['signup-email'], email: ['signup-email'], password: ['signup-password'], name: ['signup-name'] },
    activation: { id: ['activation-username'], password: ['activation-password'], name: ['activation-display-name'] }
};

function fieldFor(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return null;
    return el.classList.contains('auth-field') ? el : el.closest('.auth-field');
}

export function clearAuthError() {
    const box = document.getElementById('auth-error');
    if (box) {
        box.innerHTML = '';
        box.className = 'auth-error';
    }
    document.querySelectorAll('#auth-screen .auth-field.is-invalid').forEach((field) => field.classList.remove('is-invalid'));
}

/**
 * Shows a friendly card under the form. Accepts a Firebase error, a plain message,
 * or { title, text, field }. field points the red outline at the right input.
 */
export function showAuthError(problem, { role = ROLE_TEACHER, form = 'login', tone = 'error' } = {}) {
    clearAuthError();
    const box = document.getElementById('auth-error');
    if (!box) return;
    let details;
    if (problem && typeof problem === 'object' && 'title' in problem) details = problem;
    else if (typeof problem === 'string') details = { title: problem, text: '', field: '' };
    else details = friendlyAuthError(problem, { role });

    // Sit the card right above the button that was pressed, so it's seen without scrolling.
    const activeForm = [...document.querySelectorAll('#login-form-container form')].find((form) => !form.classList.contains('hidden'));
    const submit = activeForm?.querySelector('[type="submit"]');
    if (submit && box.nextElementSibling !== submit) submit.before(box);

    const icon = tone === 'notice' ? 'note' : 'oops';
    box.className = `auth-error${tone === 'notice' ? ' auth-error--notice' : ''}`;
    box.innerHTML = `
        <span class="auth-error__icon" aria-hidden="true">${authIcon(icon)}</span>
        <span><strong class="auth-error__title">${escapeHtml(details.title)}</strong>${details.text ? escapeHtml(details.text) : ''}</span>`;

    const targets = FIELD_IDS[form]?.[details.field] || [];
    let focusTarget = null;
    targets.forEach((id) => {
        const field = fieldFor(id);
        if (!field || field.classList.contains('hidden')) return;
        field.classList.add('is-invalid');
        focusTarget ||= field.querySelector('input');
    });
    if (focusTarget && details.field !== 'password') focusTarget.focus({ preventScroll: true });
    box.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
}

// ── Field helpers ───────────────────────────────────────────────────────────

function setPeek(button, visible) {
    const input = document.getElementById(button.dataset.authPeek);
    if (!input) return;
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', visible ? 'true' : 'false');
    button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    button.innerHTML = authIcon(visible ? 'eyeOff' : 'eye');
}

/** Hides every revealed password again (after a sign-in attempt or sign-out). */
export function resetPasswordPeeks() {
    document.querySelectorAll('#auth-screen [data-auth-peek]').forEach((button) => setPeek(button, false));
}

function passwordLevel(value) {
    const text = String(value || '');
    if (!text) return 0;
    if (text.length < 6) return 1;
    const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((re) => re.test(text)).length;
    return text.length >= 10 && variety >= 2 ? 3 : 2;
}

/** Shows the username a parent or secretary will actually sign in with, when typing changed it. */
export function updateUsernameHint() {
    const input = document.getElementById('login-username');
    const hint = document.getElementById('login-username-hint');
    if (!input || !hint) return;
    const typed = input.value.trim();
    // Greek phones often start on the Greek keyboard; usernames are always Latin letters.
    if (/[\u0370-\u03ff\u1f00-\u1fff]/.test(typed)) {
        hint.classList.remove('hidden');
        hint.textContent = 'Greek letters? Switch the keyboard to English (Latin) letters.';
        return;
    }
    const normalized = normalizeUsername(typed);
    if (!typed || typed === normalized) {
        hint.classList.add('hidden');
        hint.innerHTML = '';
        return;
    }
    hint.classList.remove('hidden');
    hint.innerHTML = normalized
        ? `Usernames have no spaces or capitals, so we’ll use <code>${escapeHtml(normalized)}</code>.`
        : 'Usernames use English letters, numbers, dots or dashes.';
}

export function wireAuthFieldHelpers() {
    const screen = document.getElementById('auth-screen');
    if (!screen || screen.dataset.helpersWired) return;
    screen.dataset.helpersWired = '1';
    wireFamilyLanguage(screen);

    screen.addEventListener('click', (event) => {
        const peek = event.target.closest('[data-auth-peek]');
        if (!peek) return;
        setPeek(peek, peek.getAttribute('aria-pressed') !== 'true');
        document.getElementById(peek.dataset.authPeek)?.focus({ preventScroll: true });
    });

    const capsCheck = (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || !event.getModifierState) return;
        const hint = screen.querySelector(`[data-auth-caps-for="${input.id}"]`);
        if (hint) hint.classList.toggle('hidden', !event.getModifierState('CapsLock'));
    };
    screen.addEventListener('keydown', capsCheck);
    screen.addEventListener('keyup', capsCheck);
    screen.addEventListener('focusout', (event) => {
        const hint = screen.querySelector(`[data-auth-caps-for="${event.target?.id}"]`);
        hint?.classList.add('hidden');
    });

    screen.addEventListener('input', (event) => {
        const target = event.target;
        target.closest?.('.auth-field')?.classList.remove('is-invalid');
        if (target.id === 'login-username') updateUsernameHint();
        if (target.id === 'signup-password') {
            const meter = screen.querySelector('[data-auth-strength]');
            if (meter) meter.dataset.level = String(passwordLevel(target.value));
        }
    });
}

/** The "Forgot password?" panel. Teachers get a reset email; families and the office get who to ask. */
export function renderForgotPanel(role, { email = '', onSendReset } = {}) {
    const panel = document.getElementById('auth-forgot-panel');
    if (!panel) return;
    if (!panel.classList.contains('hidden') && panel.dataset.role === role) {
        hideForgotPanel();
        return;
    }
    panel.dataset.role = role;
    panel.classList.remove('hidden');
    popIn(panel, { near: true });
    if (role === ROLE_PARENT) {
        panel.innerHTML = `<strong>No problem.</strong> Family passwords are set by the school. Ask your child’s teacher or the school office, and they can give you a new one in seconds.
            <div class="auth-forgot__actions"><button type="button" class="auth-forgot__btn auth-forgot__btn--quiet" data-auth-forgot-close>Got it</button></div>`;
    } else if (role === ROLE_SECRETARY) {
        panel.innerHTML = `<strong>Forgot the office password?</strong> If you’re still signed in on another device, change it under Admin → School Details. Otherwise ask the school’s technical contact for a recovery link.
            <div class="auth-forgot__actions"><button type="button" class="auth-forgot__btn auth-forgot__btn--quiet" data-auth-forgot-close>Got it</button></div>`;
    } else {
        panel.innerHTML = `<strong>We’ll email you a reset link.</strong> ${email ? `It goes to <code>${escapeHtml(email)}</code>.` : 'Type your email above first.'}
            <div class="auth-forgot__actions">
                <button type="button" class="auth-forgot__btn" data-auth-send-reset ${email ? '' : 'disabled'}>Send reset link</button>
                <button type="button" class="auth-forgot__btn auth-forgot__btn--quiet" data-auth-forgot-close>Cancel</button>
            </div>`;
        panel.querySelector('[data-auth-send-reset]')?.addEventListener('click', (event) => onSendReset?.(event.currentTarget));
    }
    panel.querySelector('[data-auth-forgot-close]')?.addEventListener('click', hideForgotPanel);
}

export function hideForgotPanel() {
    const panel = document.getElementById('auth-forgot-panel');
    if (panel && !panel.classList.contains('hidden')) popAway(panel, { then: () => panel.classList.add('hidden') });
}
