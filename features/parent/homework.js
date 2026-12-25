// features/parent/homework.js: what to do for the next lesson, the next test, and earlier homework
import {
    escapeHtml,
    getSnapshot,
    firstName,
    splitHomework,
    shortDate,
    relativeDay,
    countdownLabel,
    daysFromToday,
    toDate,
    toMillis,
    isHomeworkNew,
    familyHomework,
    getNextLesson,
    onWeekday,
    tr,
    isGreek
} from './helpers.js';
import { bi, getLang } from './i18n.js';
import { charm, glyph } from './icons.mjs';
import { calendarLeaf } from './home.js';
import { documentKind } from '../photocopies/photocopyCore.mjs';

/** The homework's photocopy, clipped to the page: the first sheet, the rest stacked behind it. */
function renderPhotocopies(item) {
    const copies = item.photocopies;
    const pages = Array.isArray(copies?.pages) ? copies.pages : [];
    const files = Array.isArray(copies?.files) ? copies.files : [];
    if (!pages.length && !files.length) return '';
    const count = pages.length;
    const first = pages[0];
    const label = count
        ? tr(count === 1 ? '1 page' : `${count} pages`, count === 1 ? '1 σελίδα' : `${count} σελίδες`)
        : (documentKind({ name: files[0].path || files[0].name }) === 'docx' ? tr('Word file', 'Αρχείο Word') : tr('PDF file', 'Αρχείο PDF'));
    return `
        <button type="button" class="fp-copy" data-parent-photocopy="${escapeHtml(item.id)}" aria-label="${escapeHtml(tr(`Look at the photocopy (${label})`, `Δείτε τη φωτοτυπία (${label})`))}">
            <span class="fp-copy__pages${count > 1 ? ' is-stack' : ''}" aria-hidden="true">
                ${first ? `<img src="${escapeHtml(first.thumb || first.url)}" alt="" loading="lazy">` : `<span class="fp-copy__file">${glyph('file')}</span>`}
                ${count > 1 ? `<span class="fp-copy__more">+${count - 1}</span>` : ''}
            </span>
            <span class="fp-copy__copy">
                <span class="fp-copy__kicker">${tr('Photocopy', 'Φωτοτυπία')} · ${escapeHtml(label)}</span>
                <span class="fp-copy__title">${bi('Tap to see it', 'Πατήστε για να τη δείτε')}</span>
                <span class="fp-copy__note">${tr('You can save it or print it too.', 'Μπορείτε επίσης να την αποθηκεύσετε ή να την εκτυπώσετε.')}</span>
            </span>
            ${glyph('next', 'fp-copy__go')}
        </button>`;
}

/** Opens the homework's photocopy in the reader. */
export function openHomeworkPhotocopy(homeworkId) {
    const item = familyHomework().find((entry) => entry.id === homeworkId);
    if (!item?.photocopies) return false;
    import('../photocopies/viewer.js').then((m) => m.openPhotocopyViewer({
        pages: item.photocopies.pages || [],
        files: item.photocopies.files || [],
        lang: getLang(),
        title: tr('Photocopy', 'Φωτοτυπία')
    })).catch((error) => console.warn('Photocopy viewer failed to open:', error));
    return true;
}

function sortedHomework() {
    return familyHomework()
        .slice()
        .sort((a, b) => toMillis(b.publishedAt || b.updatedAt) - toMillis(a.publishedAt || a.updatedAt));
}

function renderTestCard(item, test) {
    const diff = daysFromToday(test.date);
    const upcoming = diff !== null && diff >= 0;
    return `
        <div class="fp-test${upcoming ? '' : ' is-past'}">
            ${calendarLeaf(test.date)}
            <div class="fp-test__copy">
                <p class="fp-kicker">${upcoming ? tr('Test coming up', 'Έρχεται διαγώνισμα') : tr('Test', 'Διαγώνισμα')}</p>
                <p class="fp-test__title">${escapeHtml(test.title)}</p>
                <p class="fp-test__when">${escapeHtml(shortDate(test.date))}${upcoming ? ` · <strong>${escapeHtml(countdownLabel(test.date))}</strong>` : ''}</p>
                ${test.curriculum ? `<p class="fp-test__topics">${escapeHtml(test.curriculum)}</p>` : ''}
            </div>
            ${upcoming ? `<button type="button" class="fp-btn fp-test__cal" data-parent-ics="${escapeHtml(item.id)}">${charm('calendar')} ${tr('Add to calendar', 'Στο ημερολόγιο')}</button>` : ''}
        </div>`;
}

function renderNote(item, { main = false } = {}) {
    const parts = splitHomework(item);
    // The current note is titled by the lesson it is for, the way a family would say it.
    if (main && parts.title === 'Homework') {
        const lesson = getNextLesson(getSnapshot());
        if (lesson) {
            parts.title = lesson.inDays === 0 ? tr('For today', 'Για σήμερα')
                : lesson.inDays === 1 ? tr('For tomorrow', 'Για αύριο')
                    : tr(`For ${onWeekday(lesson.date).replace(/^on /, '')}`, `Για ${onWeekday(lesson.date)}`);
        }
    }
    if (parts.title === 'Homework') parts.title = tr('Homework', 'Εργασία για το σπίτι');
    const isNew = isHomeworkNew(item);
    return `
        <article class="fp-part fp-task${main ? ' fp-task--main' : ''}">
            <header class="fp-task__head">
                <h3 class="fp-task__title">${escapeHtml(parts.title)}${isNew ? `<span class="fp-new">${tr('New', 'Νέο')}</span>` : ''}</h3>
                <p class="fp-task__date">${tr('Set', 'Δόθηκε')} ${escapeHtml(relativeDay(parts.setOn))}${parts.setOn ? ` · ${escapeHtml(shortDate(parts.setOn))}` : ''}</p>
            </header>
            ${parts.body ? `<div class="fp-task__body">${escapeHtml(parts.body)}</div>` : ''}
            ${renderPhotocopies(item)}
            ${parts.test ? renderTestCard(item, parts.test) : ''}
        </article>`;
}

export function renderParentHomework() {
    const items = sortedHomework();
    const name = firstName(getSnapshot().studentName);
    const [current, ...earlier] = items;
    return `
        <div class="fp-spread">
            <div class="fp-leaf">
                <header class="fp-head fp-part">
                    ${charm('book', 'fp-head__art')}
                    <h2 class="fp-title">${bi('Homework', 'Εργασίες')}</h2>
                    <p>${isGreek() ? 'Τι χρειάζεται να γίνει πριν από το επόμενο μάθημα.' : `What ${escapeHtml(name)} needs to do before the next lesson.`}</p>
                </header>
                ${current ? renderNote(current, { main: true }) : `
                    <div class="fp-part fp-empty">
                        ${charm('scroll')}
                        <h3>${bi('No homework yet', 'Δεν έχει δοθεί εργασία ακόμη')}</h3>
                        <p>${tr('When the teacher sets homework after a lesson, it appears here.', 'Όταν δοθεί εργασία μετά το μάθημα, θα εμφανιστεί εδώ.')}</p>
                    </div>`}
            </div>
            <div class="fp-leaf">
                <p class="fp-part fp-whisper">${charm('lumi')}<span>${isGreek()
                    ? 'Λίγα ήρεμα λεπτά κάθε μέρα αξίζουν περισσότερο από ένα μεγάλο απόγευμα διαβάσματος. Ζητήστε από το παιδί σας να σας εξηγήσει την εργασία στα αγγλικά.'
                    : `A few calm minutes a day beats one long evening. Ask ${escapeHtml(name)} to explain the task to you in English.`}</span></p>
                ${earlier.length ? `
                    <h3 class="fp-flourish fp-part"><span>${tr('Earlier', 'Παλαιότερες')}</span></h3>
                    ${earlier.map((item) => renderNote(item)).join('')}` : `
                    <div class="fp-part fp-restful">${charm('cottage')}</div>`}
            </div>
        </div>`;
}

function icsDate(date) {
    return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
}

function icsText(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => `\\${m}`);
}

/** Downloads an all-day calendar event for the homework's test. */
export function downloadTestCalendarEvent(homeworkId) {
    const item = familyHomework().find((entry) => entry.id === homeworkId);
    const test = item ? splitHomework(item).test : null;
    const date = test ? toDate(test.date) : null;
    if (!date) return false;
    const next = new Date(date);
    next.setDate(date.getDate() + 1);
    const snapshot = getSnapshot();
    const summary = `${firstName(snapshot.studentName)}: ${test.title}`;
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//The Great Class Quest//Family Portal//EN',
        'BEGIN:VEVENT',
        `UID:${icsText(`${homeworkId}-${icsDate(date)}`)}@greatclassquest`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
        `DTSTART;VALUE=DATE:${icsDate(date)}`,
        `DTEND;VALUE=DATE:${icsDate(next)}`,
        `SUMMARY:${icsText(summary)}`,
        `DESCRIPTION:${icsText([snapshot.className, test.curriculum].filter(Boolean).join('\n'))}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15H',
        'ACTION:DISPLAY',
        `DESCRIPTION:${icsText(summary)}`,
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${test.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'test'}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
}
