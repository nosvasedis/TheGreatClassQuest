// features/parent/home.js: the Family Portal's Home, a short letter about this week. The first
// screen answers what families ask most: how the child is doing, the next lesson, the homework
// and the next test. Everything else follows below (or on the right-hand page of the open book).
import { teacherFaceHtml } from '../teacherHero/teacherFace.mjs';
import { renderHeroPlate } from './heroPlate.js';
import { normalizeHeroClass } from '../heroClassNames.mjs';
import * as state from '../../state.js';
import { getGuildById } from '../guilds.js';
import { classLogoHtml } from '../../ui/classLogoRender.js';
import {
    escapeHtml,
    getSnapshot,
    firstName,
    initials,
    greeting,
    timeOfDay,
    getNextLesson,
    weekdayName,
    shortDate,
    monthShort,
    relativeDay,
    countdownLabel,
    daysFromToday,
    toDate,
    reasonMeta,
    heroClassMeta,
    splitHomework,
    snapshotAssessmentUses,
    newestHomework,
    isHomeworkNew,
    unreadThreadCount,
    sinceLastVisit
} from './helpers.js';
import { tr, bi, isGreek, countWord, STAR_WORDS, gameName } from './i18n.js';
import { renderFortnight } from './calendar.js';
import { renderInstallCard } from './phone.js';
import { renderHomeTip } from './tips.js';
import { renderJarArt } from './starJar.js';
import { charm, glyph } from './icons.mjs';
import { dressScene } from './scene.js';
import { isPower, powerIconHtml } from '../../ui/powerIcons.mjs';

function formatStars(value) {
    const n = Number(value || 0);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function stars(n) {
    return countWord(n, STAR_WORDS, formatStars);
}

const strong = (text) => `<strong>${escapeHtml(text)}</strong>`;

/** How the child is doing, in one short sentence (HTML). */
function letterOpening(snapshot, name) {
    const week = Number(snapshot.weekStars || 0);
    const month = Number(snapshot.progress?.monthlyStars || 0);
    const child = escapeHtml(name);
    // Greek sentences leave the child's name out: the verb carries it, and no article has to guess a gender.
    if (week > 0) {
        const row = Array.from({ length: Math.min(5, Math.max(1, Math.floor(week))) }, (_, i) => charm('star').replace('<img', `<img style="--i:${i}"`)).join('');
        return `<p class="fp-hello__text">${tr(`${child} earned ${strong(stars(week))} this week.`, `Αυτή την εβδομάδα κέρδισε ${strong(stars(week))}.`)}</p>
            <span class="fp-hello__stars" aria-hidden="true">${row}</span>`;
    }
    return `<p class="fp-hello__text">${month > 0
        ? tr(`${child} is having a good month in class.`, 'Ο μήνας στην τάξη πάει καλά.')
        : tr(`A new month of stars is beginning for ${child}.`, 'Ένας καινούργιος μήνας με αστέρια μόλις ξεκινά.')}</p>`;
}

/** This month's stars and the latest result, big enough to read without reading. */
function renderGlance(snapshot) {
    const month = Number(snapshot.progress?.monthlyStars || 0);
    const tiles = [];
    if (month > 0) {
        tiles.push(`<button type="button" class="fp-tile" data-parent-tab-link="progress"><span class="fp-tile__big">${formatStars(month)} ${charm('star')}</span><span class="fp-tile__small">${tr('this month', 'αυτόν τον μήνα')}</span></button>`);
    }
    const latest = snapshot.latestGrade;
    if (latest?.label && snapshotAssessmentUses(snapshot).any) {
        const isDictation = latest.type === 'dictation' && (!latest.title || latest.title === 'dictation');
        const title = escapeHtml(isDictation ? tr('dictation', 'ορθογραφία') : latest.title || '');
        // "?" is what the teacher writes when a paper could not be marked at all.
        const unmarkable = latest.label === '?';
        tiles.push(`<button type="button" class="fp-tile fp-tile--result" data-parent-tab-link="progress" data-parent-scroll-to="fp-results">
            <span class="fp-tile__big">${unmarkable ? '–' : escapeHtml(String(latest.label))}</span>
            <span class="fp-tile__small">${unmarkable ? tr('could not be marked', 'δεν μπόρεσε να βαθμολογηθεί') : tr('latest result', 'τελευταίος βαθμός')}${title ? `<br>${title}` : ''}</span></button>`);
    }
    return tiles.length ? `<div class="fp-glance">${tiles.join('')}</div>` : '';
}

function renderNews(snapshot, homework) {
    const since = sinceLastVisit(snapshot);
    const chips = [];
    if (since?.stars > 0) chips.push({ tab: 'progress', icon: 'star', text: `+${stars(since.stars)}` });
    const unread = unreadThreadCount();
    if (unread) {
        chips.push({ tab: 'messages', icon: 'envelope', text: tr(`${unread} new message${unread === 1 ? '' : 's'}`, `${unread} ${unread === 1 ? 'νέο μήνυμα' : 'νέα μηνύματα'}`) });
    }
    if (since?.newNote) chips.push({ tab: 'home-note', icon: 'quill', text: tr('New note from the teacher', 'Νέο σημείωμα από την τάξη') });
    // New homework carries its own red tag two lines below.
    if (!chips.length && homework && isHomeworkNew(homework)) return '';
    if (!chips.length) {
        return `<p class="fp-news fp-news--calm">${glyph('check')} ${tr('You are all caught up.', 'Τα έχετε δει όλα.')}</p>`;
    }
    const lead = tr('New since your last visit', 'Νέα από την τελευταία σας επίσκεψη');
    return `
        <div class="fp-news" role="group" aria-label="${lead}">
            <span class="fp-news__lead">${lead}</span>
            ${chips.map((chip, i) => `
                <button type="button" class="fp-chip" style="--i:${i}" ${chip.tab === 'home-note' ? 'data-parent-scroll="fp-latest-note"' : `data-parent-tab-link="${chip.tab}"`}>${charm(chip.icon)}${escapeHtml(chip.text)}</button>`).join('')}
        </div>`;
}

/** A page torn from the calendar: the month on its red band, the day below. */
export function calendarLeaf(date) {
    return `
        <span class="fp-page" aria-hidden="true">
            <span class="fp-page__month">${escapeHtml(monthShort(date))}</span>
            <span class="fp-page__day">${toDate(date)?.getDate() || '–'}</span>
        </span>`;
}

function renderAnswer({ art, kicker, title, meta = '', tab = '', tag = '' }) {
    const body = `
        <span class="fp-answer__art">${art}</span>
        <span class="fp-answer__copy">
            <span class="fp-answer__kicker">${kicker}${tag}</span>
            <span class="fp-answer__title">${title}</span>
            ${meta ? `<span class="fp-answer__meta">${meta}</span>` : ''}
        </span>`;
    return `<li>${tab
        ? `<button type="button" class="fp-answer" data-parent-tab-link="${tab}">${body}${glyph('next', 'fp-answer__go')}</button>`
        : `<div class="fp-answer">${body}</div>`}</li>`;
}

/** The next lesson, the homework and the next test: three lines a tired parent can read at a glance. */
function renderAnswers(lesson, homework, parts) {
    const rows = [];
    rows.push(lesson ? {
        art: calendarLeaf(lesson.date),
        kicker: lesson.makeup ? tr('Next lesson (make-up)', 'Επόμενο μάθημα (αναπλήρωση)') : tr('Next lesson', 'Επόμενο μάθημα'),
        title: `${escapeHtml(countdownLabel(lesson.date))}${lesson.time ? `, ${escapeHtml(lesson.time)}` : ''}`,
        meta: `${escapeHtml(weekdayName(lesson.date))}${lesson.timeEnd ? ` · ${tr('until', 'έως')} ${escapeHtml(lesson.timeEnd)}` : ''}`
    } : {
        art: charm('castle'),
        kicker: tr('Next lesson', 'Επόμενο μάθημα'),
        title: bi('Timetable coming soon', 'Το πρόγραμμα έρχεται σύντομα'),
        meta: tr('The school will add the lesson days.', 'Το σχολείο θα προσθέσει τις μέρες των μαθημάτων.')
    });
    const copies = homework?.photocopies?.pages?.length || homework?.photocopies?.files?.length;
    rows.push(homework ? {
        tab: 'homework',
        art: charm('book'),
        kicker: tr('Homework', 'Για το σπίτι'),
        tag: isHomeworkNew(homework) ? `<span class="fp-new">${tr('New', 'Νέο')}</span>` : '',
        title: `<span class="fp-answer__task">${escapeHtml(parts.body || (parts.title === 'Homework' ? tr('See the photocopy', 'Δείτε τη φωτοτυπία') : parts.title))}</span>`,
        meta: `${tr('Set', 'Δόθηκε')} ${escapeHtml(relativeDay(parts.setOn))}${copies ? ` · ${tr('with a photocopy', 'με φωτοτυπία')}` : ''}`
    } : {
        tab: 'homework',
        art: charm('book'),
        kicker: tr('Homework', 'Για το σπίτι'),
        title: bi('Nothing set yet', 'Δεν έχει δοθεί ακόμη'),
        meta: tr('It appears here after a lesson.', 'Εμφανίζεται εδώ μετά το μάθημα.')
    });
    if (parts?.test && daysFromToday(parts.test.date) >= 0) {
        rows.push({
            tab: 'homework',
            art: calendarLeaf(parts.test.date),
            kicker: tr('Test day', 'Διαγώνισμα'),
            title: escapeHtml(parts.test.title),
            meta: `${escapeHtml(countdownLabel(parts.test.date))} · ${escapeHtml(shortDate(parts.test.date))}`
        });
    }
    return `<ul class="fp-answers fp-part">${rows.map(renderAnswer).join('')}</ul>`;
}

/** Writing to the school, one press away. */
function renderQuickActions() {
    return `
        <nav class="fp-quick fp-part" aria-label="${tr('What would you like to do?', 'Τι θα θέλατε να κάνετε;')}">
            <button type="button" class="fp-btn fp-btn--gold" data-parent-compose="question">${charm('quill')}<span>${bi('Write to the school', 'Γράψτε στο σχολείο')}</span></button>
            <button type="button" class="fp-btn" data-parent-compose="absence">${charm('bed')}<span>${bi('Report an absence', 'Δηλώστε απουσία')}</span></button>
        </nav>`;
}

function renderStarJar(snapshot, name) {
    const progress = snapshot.progress || {};
    const month = Number(progress.monthlyStars || 0);
    const history = Array.isArray(snapshot.starsHistory) ? snapshot.starsHistory : [];
    const best = history.reduce((top, item) => (Number(item.stars) > Number(top?.stars || 0) ? item : top), null);
    const { svg, legend, split } = renderJarArt(snapshot, `${stars(month)} ${tr('this month', 'αυτόν τον μήνα')}`);
    const bestLine = best && Number(best.stars) > 0
        ? tr(`Best month so far: ${escapeHtml(monthShort(`${best.month}-01`))} with ${formatStars(best.stars)}.`,
            `Καλύτερος μήνας ως τώρα: ${escapeHtml(monthShort(`${best.month}-01`))} με ${formatStars(best.stars)}.`)
        : '';
    const howLine = month > 0
        ? (split.coloured
            ? tr('Each colour is a skill.', 'Κάθε χρώμα είναι μια δεξιότητα.')
            : tr('One star in the jar for every star this month.', 'Ένα αστέρι στο βάζο για κάθε αστέρι του μήνα.'))
        : tr('The first star of the month will land here.', 'Το πρώτο αστέρι του μήνα θα πέσει εδώ.');
    return `
        <section class="fp-part fp-jarbox${month > 0 ? '' : ' is-empty'}">
            <h3 class="fp-flourish"><span>${tr('The star jar', 'Το βάζο με τα αστέρια')}</span></h3>
            <div class="fp-jarbox__art">${svg}</div>
            <div class="fp-jarbox__copy">
                <p class="fp-jarbox__big"><strong>${formatStars(month)}</strong> ${tr(month === 1 ? 'star' : 'stars', month === 1 ? 'αστέρι' : 'αστέρια')} ${tr('this month', 'αυτόν τον μήνα')}</p>
                <p class="fp-jarbox__facts">${formatStars(snapshot.weekStars || 0)} ${tr('this week', 'αυτή την εβδομάδα')}<br>${formatStars(progress.totalStars || 0)} ${tr('this year', 'φέτος')}</p>
                ${legend}
            </div>
            <p class="fp-jarbox__note">${howLine}${bestLine ? ` ${bestLine}` : ''}</p>
            <button type="button" class="fp-link" data-parent-tab-link="progress">${isGreek() ? 'Δείτε όλη την πρόοδο' : `See ${escapeHtml(name)}'s progress`} ${glyph('next')}</button>
        </section>`;
}

function noteLabel(note) {
    if (note?.source === 'ember_oath') return tr('A promise kept', 'Μια υπόσχεση που τηρήθηκε');
    if (!note?.label || note.label === 'Parent Summary') return tr('A note from the teacher', 'Ένα σημείωμα από την τάξη');
    return note.label;
}

function renderLetter(snapshot) {
    const notes = Array.isArray(snapshot.publishedNotes) ? snapshot.publishedNotes.filter((note) => note?.body || note?.text) : [];
    if (!notes.length) return '';
    const [latest, ...earlier] = notes;
    const hasThread = (state.get('currentCommunicationThreads') || []).some((thread) => thread.threadType === 'progress-share');
    return `
        <section class="fp-part fp-notecard" id="fp-latest-note">
            ${charm('quill', 'fp-notecard__quill')}
            <h3 class="fp-notecard__label">${escapeHtml(noteLabel(latest))}</h3>
            <blockquote class="fp-notecard__body">${escapeHtml(latest.body || latest.text || '')}</blockquote>
            <div class="fp-notecard__foot">
                ${teacherFaceHtml(snapshot.teacherPortrait, 'fp-teacher')}<span class="fp-notecard__sign">${escapeHtml(snapshot.teacherName ? `${snapshot.teacherName}` : tr('Your child’s teacher', 'Ο/η εκπαιδευτικός της τάξης'))}${latest.createdAt ? `<small>${escapeHtml(relativeDay(latest.createdAt))}</small>` : ''}</span>
                <button type="button" class="fp-btn" data-parent-reply="${hasThread ? 'progress-share' : 'new'}">${glyph('reply')} ${tr('Reply', 'Απάντηση')}</button>
            </div>
            ${earlier.length ? `
                <details class="fp-fold">
                    <summary>${tr('Earlier notes', 'Παλαιότερα σημειώματα')} (${earlier.length}) ${glyph('down')}</summary>
                    ${earlier.map((note) => `
                        <div class="fp-notecard__old">
                            <p class="fp-notecard__old-label">${escapeHtml(noteLabel(note))}${note.createdAt ? ` · ${escapeHtml(shortDate(note.createdAt))}` : ''}</p>
                            <p>${escapeHtml(note.body || note.text || '')}</p>
                        </div>`).join('')}
                </details>` : ''}
        </section>`;
}

function renderMoments(snapshot, name) {
    const moments = (snapshot.recentCelebrations || []).filter((item) => Number(item.stars ?? 1) > 0).slice(0, 4);
    return `
        <section class="fp-part fp-moments">
            <h3 class="fp-flourish"><span>${tr('Star moments', 'Στιγμές με αστέρια')}</span></h3>
            <p class="fp-part__lead">${isGreek() ? 'Γιατί κέρδισε αστέρια' : `Why ${escapeHtml(name)} earned stars`}</p>
            ${moments.length ? `
                <ul>
                    ${moments.map((item) => {
                        const meta = reasonMeta(item.reason || item.title);
                        const note = item.note || (item.description && !/stars? awarded$/i.test(item.description) ? item.description : '');
                        return `
                            <li class="fp-moment">
                                <span class="fp-moment__art">${isPower(item.reason) ? powerIconHtml(item.reason) : charm(meta.icon)}</span>
                                <span class="fp-moment__copy">
                                    <span class="fp-moment__title">${escapeHtml(meta.label)}</span>
                                    ${note ? `<span class="fp-moment__note">${escapeHtml(note)}</span>` : ''}
                                    <span class="fp-moment__when">${escapeHtml(relativeDay(item.date))}</span>
                                </span>
                                ${item.stars ? `<span class="fp-moment__stars">+${formatStars(item.stars)}${charm('star')}</span>` : ''}
                            </li>`;
                    }).join('')}
                </ul>` : `<p class="fp-quietline">${charm('star')}<span>${tr('Stars from class will show up here with the reason they were given.', 'Τα αστέρια της τάξης θα εμφανίζονται εδώ μαζί με τον λόγο που δόθηκαν.')}</span></p>`}
        </section>`;
}

/** A plain-words guide to the tabs, folded away until someone needs it. */
function renderHowTo() {
    const again = `<span class="fp-howto__inline">${glyph('again')}</span>`;
    const rows = [
        ['cottage', tr('<strong>Home</strong> shows this week: stars, the next lesson and any news.', '<strong>Αρχική</strong>: η εβδομάδα με μια ματιά, αστέρια, επόμενο μάθημα και νέα.')],
        ['book', tr('<strong>Homework</strong> shows what to do before the next lesson.', '<strong>Εργασίες</strong>: τι πρέπει να γίνει πριν από το επόμενο μάθημα.')],
        ['sprout', tr('<strong>Progress</strong> shows stars by month, test results and attendance.', '<strong>Πρόοδος</strong>: αστέρια ανά μήνα, βαθμοί και παρουσίες.')],
        ['lumi', tr('<strong>Tips</strong> has Lumi’s short ideas for helping with English at home.', '<strong>Συμβουλές</strong>: σύντομες ιδέες της Lumi για να βοηθάτε στα Αγγλικά από το σπίτι.')],
        ['envelope', tr('<strong>Messages</strong> is where you write to the school and read replies.', '<strong>Μηνύματα</strong>: γράφετε στο σχολείο και διαβάζετε τις απαντήσεις.')],
        ['sun', tr(`New things arrive by themselves. To check now, tap ${again} at the top or pull the page down.`, `Τα νέα έρχονται μόνα τους. Για έλεγχο τώρα, πατήστε ${again} επάνω ή τραβήξτε τη σελίδα προς τα κάτω.`)]
    ];
    return `
        <details class="fp-part fp-fold fp-howto">
            <summary>${charm('question')} ${tr('How to use this page', 'Πώς χρησιμοποιείται η σελίδα')} ${glyph('down')}</summary>
            <ul>${rows.map(([icon, text]) => `<li>${charm(icon)}<span>${text}</span></li>`).join('')}</ul>
        </details>`;
}

/** The child's pet sits on the edge of the letter and says hello; a press leads to all its treasures. */
function renderPet(snapshot) {
    const pet = snapshot.familiar;
    if (!pet?.typeId) return '';
    const egg = pet.state === 'egg';
    const words = egg ? tr('Knock, knock!', 'Τοκ, τοκ!') : tr('Hello!', 'Γεια σας!');
    const label = egg
        ? tr('The egg from the class game. See all treasures', 'Το αυγό από το παιχνίδι της τάξης. Δείτε όλους τους θησαυρούς')
        : tr(`${pet.name || 'The familiar'} from the class game. See all treasures`, `${pet.name || 'Το ζωάκι'} από το παιχνίδι της τάξης. Δείτε όλους τους θησαυρούς`);
    return `
        <button type="button" class="fp-pet" data-parent-tab-link="progress" data-parent-scroll-to="fp-treasures" aria-label="${escapeHtml(label)}">
            <span class="fp-pet__says" aria-hidden="true">${words}</span>
            <span class="fp-pet__art" data-parent-pet-art aria-hidden="true"></span>
        </button>`;
}

export function renderParentHome() {
    const snapshot = getSnapshot();
    const name = firstName(snapshot.studentName);
    const homework = newestHomework();
    const parts = homework ? splitHomework(homework) : null;

    if (!snapshot.studentName) {
        return `
            <div class="fp-spread fp-spread--one">
                <div class="fp-leaf fp-waiting">
                    <span class="fp-waiting__art">${charm('door')}</span>
                    <h2 class="fp-title">${tr('Opening the door…', 'Ανοίγουμε την πόρτα…')}</h2>
                    <p>${tr("Your child's news is on its way from school. If this takes long, tap <strong>Check for news</strong> at the top.", 'Τα νέα του παιδιού σας έρχονται από το σχολείο. Αν αργήσει, πατήστε <strong>Έλεγχος για νέα</strong> επάνω.')}</p>
                </div>
            </div>`;
    }

    const today = new Date();
    return `
        <div class="fp-spread">
            ${renderPet(snapshot)}
            <div class="fp-leaf">
                <article class="fp-hello fp-part">
                    <span class="fp-seal" aria-hidden="true">${snapshot.classLogo ? classLogoHtml(snapshot.classLogo) : charm('star')}</span>
                    <p class="fp-hello__date">${escapeHtml(greeting())} · ${escapeHtml(weekdayName(today))} ${escapeHtml(shortDate(today, { weekday: false }))}</p>
                    <h2 class="fp-title">${bi('Dear family,', 'Αγαπητή οικογένεια,')}</h2>
                    ${letterOpening(snapshot, name)}
                    ${renderGlance(snapshot)}
                </article>
                ${renderHeroPlate(snapshot)}
                ${renderAnswers(getNextLesson(snapshot), homework, parts)}
                ${renderNews(snapshot, homework)}
                ${renderQuickActions()}
                ${renderStarJar(snapshot, name)}
            </div>
            <div class="fp-leaf">
                ${renderFortnight()}
                ${renderLetter(snapshot)}
                ${renderHomeTip(snapshot)}
                ${renderMoments(snapshot, name)}
                ${renderInstallCard()}
                ${renderHowTo()}
            </div>
        </div>`;
}

// Chrome, Samsung Internet, Mi Browser and Huawei Browser colour their own top bar from
// theme-color: match it to the sky above the cottage so the phone's bar and the header read as one.
const BAR_COLOURS = { morning: '#4a94dc', day: '#4a94dc', evening: '#6a58ab', night: '#18204f' };
function tintBrowserBar(time) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    if (!meta.dataset.appColour) meta.dataset.appColour = meta.getAttribute('content') || '';
    meta.setAttribute('content', BAR_COLOURS[time] || BAR_COLOURS.day);
}

/** Header: portrait, first name, class and guild; the sky and the painting follow the time of day. */
export function updateParentHeader(snapshot = getSnapshot()) {
    const screen = document.getElementById('parent-screen');
    if (screen) screen.dataset.time = timeOfDay();
    tintBrowserBar(screen?.dataset.time);
    dressScene(screen, screen?.dataset.time);
    const name = snapshot.studentName || '';
    const titleEl = document.querySelector('[data-parent-title]');
    const subtitleEl = document.querySelector('[data-parent-student-name]');
    const schoolEl = document.querySelector('[data-parent-school]');
    const portraitEl = document.querySelector('[data-parent-portrait]');
    const schoolName = snapshot.schoolName || state.get('schoolName') || '';
    if (titleEl) titleEl.textContent = name ? firstName(name) : tr('Welcome', 'Καλώς ήρθατε');
    if (schoolEl) schoolEl.textContent = schoolName || '';
    if (subtitleEl) {
        const guild = getGuildById(snapshot.guildId);
        const hero = heroClassMeta(snapshot.heroClass);
        // A phone shows the class; the guild and the hero class join it where there is room.
        const bits = [
            snapshot.className ? escapeHtml(snapshot.className) : '',
            guild ? `<span class="fp-header__more">${escapeHtml(gameName(guild.name))}</span>` : '',
            hero ? `<span class="fp-header__more">${escapeHtml(gameName(normalizeHeroClass(snapshot.heroClass)))}</span>` : ''
        ].filter(Boolean);
        subtitleEl.innerHTML = name
            ? bits.join(' ')
            : tr('Waiting for news from school…', 'Περιμένουμε νέα από το σχολείο…');
    }
    if (portraitEl) {
        const avatar = snapshot.avatar;
        const key = avatar || `initials:${initials(name)}`;
        if (portraitEl.dataset.key !== key) {
            portraitEl.dataset.key = key;
            portraitEl.innerHTML = avatar
                ? `<img src="${escapeHtml(avatar)}" alt="" decoding="async">`
                : `<span>${escapeHtml(initials(name))}</span>`;
        }
    }
}
