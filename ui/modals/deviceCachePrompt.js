/*
 * The "Keep this device fast?" prompt: the Lantern Keep.
 *
 * Asked once per browser, after the first sign-in settles. A desk window with a
 * brass lantern, then two big choice cards: "Only me" (the lantern stays lit:
 * GCQ keeps its protected cache here) and "Other people too" (GCQ tidies up on
 * sign-out). Lazy-loaded by utils/deviceCache.js#offerDeviceCacheChoice so none of
 * this (or its CSS) rides in the startup bundle.
 */
import { ROLE_PARENT, ROLE_SECRETARY, ROLE_TEACHER } from '../../utils/roles.js';
import { saveDeviceCacheChoice } from '../../utils/deviceCache.js';
import { getFamilyLang } from '../../utils/familyLang.js';
import { deskIcon, ensureDeskIcons } from '../deskIcons.mjs';
import '../../styles/desk.css';
import '../../styles/device_cache_prompt.css';

// Wording adapts to who is actually signed in, since this prompt fires for
// teachers, secretaries/admins, and parents alike. Family wording stays in
// plain everyday words: many parents are not "tech" people.
const ROLE_COPY = {
    [ROLE_TEACHER]: {
        title: 'Who uses this device?',
        lede: 'We ask only once, so the app knows if it may remember things here.',
        yesTitle: 'Only me',
        yesWho: 'It is mine. Students and guests never use it.',
        yesLabel: 'Only me',
        yesPoints: ['Opens faster every time', 'Works better when the internet is slow'],
        noTitle: 'Other people too',
        noWho: 'Students, parents or other teachers use it as well.',
        noLabel: 'Other people too',
        noPoints: ['Nothing stays here after you sign out', 'Opens a little slower'],
    },
    [ROLE_SECRETARY]: {
        title: 'Who uses this device?',
        lede: 'We ask only once, so the app knows if it may remember things here.',
        yesTitle: 'Office staff only',
        yesWho: 'Only the school office uses it.',
        yesLabel: 'Office staff only',
        yesPoints: ['Opens faster every time', 'Remembers your username'],
        noTitle: 'Other people too',
        noWho: 'Students, parents or guests use it as well.',
        noLabel: 'Other people too',
        noPoints: ['Nothing stays here after you sign out', 'Opens a little slower'],
    },
    [ROLE_PARENT]: {
        title: 'Who uses this phone or computer?',
        lede: 'We ask only once, so the app knows if it may remember you here.',
        yesTitle: 'Only our family',
        yesWho: 'Nobody else uses it.',
        yesLabel: 'Only our family',
        yesPoints: ['Opens faster every time', 'Remembers your username'],
        noTitle: 'Other people too',
        noWho: 'Other families or guests use it as well.',
        noLabel: 'Other people too',
        noPoints: ['Nothing stays here after you sign out', 'Opens a little slower'],
    },
};

// Families see this in Greek first (utils/familyLang.js). Plain words, one question,
// two big answers: many parents are not "tech" people and should not have to think.
const PARENT_COPY_EL = {
    title: 'Ποιος χρησιμοποιεί αυτό το κινητό;',
    lede: 'Μία ερώτηση, μόνο την πρώτη φορά. Έτσι η πύλη ξέρει αν μπορεί να θυμάται τη σύνδεσή σας.',
    badge: 'Προτείνεται',
    safe: 'Δεν αλλάζει τίποτα στον λογαριασμό σας. Αφορά μόνο αυτή τη συσκευή.',
    yesTitle: 'Μόνο η οικογένειά μας',
    yesWho: 'Τη συσκευή τη χρησιμοποιούμε μόνο εμείς.',
    yesLabel: 'Ναι, είναι δικό μας',
    yesPoints: ['Ανοίγει πιο γρήγορα κάθε φορά', 'Θυμάται το όνομα χρήστη'],
    noTitle: 'Και άλλοι άνθρωποι',
    noWho: 'Τη συσκευή τη χρησιμοποιούν κι άλλοι (π.χ. κοινόχρηστος υπολογιστής).',
    noLabel: 'Όχι, είναι κοινόχρηστο',
    noPoints: ['Δεν μένει τίποτα μετά την αποσύνδεση', 'Φορτώνει λίγο πιο αργά'],
};

const PARENT_DONE_EL = {
    trusted: { title: 'Έτοιμο! Το φανάρι μένει αναμμένο.', text: 'Την επόμενη φορά η πύλη θα ανοίξει πιο γρήγορα σε αυτή τη συσκευή.' },
    shared: { title: 'Εντάξει. Η συσκευή μένει καθαρή.', text: 'Ό,τι αποθηκεύεται εδώ σβήνεται κάθε φορά που αποσυνδέεστε.' },
};

// "Both languages": Greek first, the English underneath in small type.
function familyCopy(lang) {
    if (lang === 'en') return ROLE_COPY[ROLE_PARENT];
    if (lang !== 'bi') return PARENT_COPY_EL;
    const en = ROLE_COPY[ROLE_PARENT];
    return { ...PARENT_COPY_EL, enTitle: en.title, enYesTitle: en.yesTitle, enNoTitle: en.noTitle };
}

const DONE_COPY = {
    trusted: {
        title: 'All set! The lantern stays lit.',
        text: 'Next time the app opens faster here.',
    },
    shared: {
        title: 'All set! Nothing stays here.',
        text: 'The app clears this device every time you sign out.',
    },
};

// Timings for the dialog's own entrance/exit, kept in one place so every stage
// (open, content swap, close) agrees on how long its animation takes.
const CLOSE_MS = 280;
const SWAP_MS = 200;
const HOLD_MS = { trusted: 2100, shared: 1700 };

const LANTERN_SVG = `
<svg class="dcp-lantern" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
    <defs>
        <radialGradient id="dcp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/>
            <stop offset=".35" stop-color="#fcd34d" stop-opacity=".7"/>
            <stop offset=".7" stop-color="#f59e0b" stop-opacity=".18"/>
            <stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="dcp-brass" x1="0" x2="1">
            <stop offset="0" stop-color="#92400e"/>
            <stop offset=".5" stop-color="#fbbf24"/>
            <stop offset="1" stop-color="#78350f"/>
        </linearGradient>
    </defs>
    <circle class="dcp-lantern-halo" cx="60" cy="88" r="58" fill="url(#dcp-glow)"/>
    <path d="M60 2v14" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <circle cx="60" cy="20" r="7" fill="none" stroke="url(#dcp-brass)" stroke-width="4"/>
    <path d="M36 44 L60 26 L84 44 Z" fill="url(#dcp-brass)"/>
    <rect x="32" y="43" width="56" height="8" rx="3" fill="url(#dcp-brass)"/>
    <rect class="dcp-lantern-glass" x="38" y="51" width="44" height="66" rx="8" fill="rgba(254,243,199,.35)" stroke="url(#dcp-brass)" stroke-width="4"/>
    <path d="M60 51v66M38 84h44" stroke="#b45309" stroke-opacity=".45" stroke-width="2"/>
    <g class="dcp-flame">
        <path d="M60 64c9 11 10 19 10 24a10 10 0 0 1-20 0c0-5 2-9 6-13 0 5 2 7 4 7 0-6-2-11 0-18z" fill="#f59e0b"/>
        <path d="M60 78c4 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z" fill="#fff7d6"/>
    </g>
    <rect x="30" y="117" width="60" height="9" rx="3" fill="url(#dcp-brass)"/>
    <path d="M40 126h40l-6 9H46z" fill="#78350f"/>
</svg>`;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));

const pointsHtml = (points) => points.map((point) => `<li>${escapeHtml(point)}</li>`).join('');

function choiceHtml({ choice, icon, title, en, who, points, label, badge }) {
    return `
        <button type="button" class="dcp-choice" data-cache-choice="${choice}" aria-label="${escapeHtml(label)}. ${escapeHtml(who)}">
            ${deskIcon(icon)}
            <span class="dcp-choice-title">${escapeHtml(title)}${en ? `<span class="dcp-en" lang="en">${escapeHtml(en)}</span>` : ''}</span>
            <span class="dcp-choice-who">${escapeHtml(who)}</span>
            <ul class="dcp-points">${pointsHtml(points)}</ul>
            ${badge ? `<span class="dcp-badge">${escapeHtml(badge)}</span>` : ''}
        </button>`;
}

function promptHtml(copy) {
    return `
        <div class="dcp-card dk-win" data-stage="ask">
            <header class="dk-win__head">
                ${LANTERN_SVG}
                <div class="dk-win__copy">
                    <h2 id="gcq-device-cache-title" class="dk-win__title">${escapeHtml(copy.title)}${copy.enTitle ? `<span class="dcp-en" lang="en">${escapeHtml(copy.enTitle)}</span>` : ''}</h2>
                    <p class="dk-win__sub">${escapeHtml(copy.lede)}</p>
                </div>
            </header>
            <div class="dk-win__body dcp-body">
                <div class="dcp-choices" role="group" aria-labelledby="gcq-device-cache-title">
                    ${choiceHtml({ choice: 'trusted', icon: 'access', title: copy.yesTitle, en: copy.enYesTitle, who: copy.yesWho, points: copy.yesPoints, label: copy.yesLabel, badge: copy.badge || 'Best for most people' })}
                    ${choiceHtml({ choice: 'shared', icon: 'students', title: copy.noTitle, en: copy.enNoTitle, who: copy.noWho, points: copy.noPoints, label: copy.noLabel })}
                </div>
                <p class="dcp-safe">${escapeHtml(copy.safe || 'Your account and your classes stay exactly the same.')}</p>
            </div>
        </div>`;
}

function doneHtml(choice, greek) {
    const table = greek ? PARENT_DONE_EL : DONE_COPY;
    const done = table[choice] || table.shared;
    return `
        <div class="dk-win__body dcp-body dcp-done">
            ${LANTERN_SVG}
            <h2 class="dcp-done__title" id="gcq-device-cache-title">${escapeHtml(done.title)}</h2>
            <p>${escapeHtml(done.text)}</p>
        </div>`;
}

export function openDeviceCachePrompt(role) {
    if (document.getElementById('gcq-device-cache-choice')) return;

    const familyLang = role === ROLE_PARENT ? getFamilyLang() : 'en';
    const greek = familyLang !== 'en';
    const copy = role === ROLE_PARENT ? familyCopy(familyLang) : (ROLE_COPY[role] || ROLE_COPY[ROLE_TEACHER]);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const panel = document.createElement('section');
    panel.id = 'gcq-device-cache-choice';
    panel.className = 'dcp-backdrop';
    panel.dataset.role = role === ROLE_PARENT ? 'parent' : (role === ROLE_SECRETARY ? 'secretary' : 'teacher');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'gcq-device-cache-title');
    panel.lang = greek ? 'el' : 'en';
    ensureDeskIcons();
    panel.innerHTML = promptHtml(copy);

    const card = panel.querySelector('.dcp-card');
    let closing = false;
    let chosen = false;

    // Fades the backdrop and settles the card down, then removes it: every way
    // this dialog closes goes through here, so it never just vanishes.
    const closePanel = () => {
        if (closing) return;
        closing = true;
        panel.classList.remove('is-open');
        panel.classList.add('is-closing');
        setTimeout(() => panel.remove(), reduceMotion ? 0 : CLOSE_MS);
    };

    // Choosing "trusted" only takes effect the next time Firestore's cache is
    // initialised (a one-time-per-app-instance setting), so instead of forcing
    // a disruptive reload we swap the card into a short confirmation and close.
    const showConfirmation = (choice) => {
        const swap = () => {
            card.dataset.stage = 'done';
            card.dataset.choice = choice;
            card.innerHTML = doneHtml(choice, greek);
            card.classList.remove('is-swapping');
        };
        if (reduceMotion) swap();
        else {
            card.classList.add('is-swapping');
            setTimeout(swap, SWAP_MS);
        }
        setTimeout(closePanel, HOLD_MS[choice] || HOLD_MS.shared);
    };

    panel.addEventListener('click', (event) => {
        const button = event.target.closest('[data-cache-choice]');
        if (!button || chosen) return;
        chosen = true;
        const choice = button.dataset.cacheChoice === 'trusted' ? 'trusted' : 'shared';
        try { saveDeviceCacheChoice(choice); } catch (_) { /* private mode: still close kindly */ }
        button.classList.add('is-picked');
        showConfirmation(choice);
    });

    // Keep keyboard focus inside the two choices while the question is open.
    panel.addEventListener('keydown', (event) => {
        if (event.key !== 'Tab' || chosen) return;
        const buttons = [...panel.querySelectorAll('[data-cache-choice]')];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        const next = event.shiftKey ? index - 1 : index + 1;
        buttons[(next + buttons.length) % buttons.length]?.focus();
    });

    document.body.appendChild(panel);
    if (reduceMotion) panel.classList.add('is-open');
    else {
        void panel.offsetWidth; // flush the closed state before animating in
        requestAnimationFrame(() => panel.classList.add('is-open'));
    }
    panel.querySelector('[data-cache-choice="trusted"]')?.focus({ preventScroll: true });
}
