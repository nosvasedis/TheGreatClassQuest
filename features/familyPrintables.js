// features/familyPrintables.js — the pages a family login is printed on: the school's QR poster,
// the bilingual family slips (Greek first, smaller English beneath) and a class's sheet of
// notebook QR cards with cut lines. Loaded only when something is printed (see familyAccessKit.js).

import { escapeHtml } from '../utils/html.mjs';
import { officeObject } from './secretary/glyphs.mjs';
import { getFamilyLoginUrl, getParentLoginUrl, renderQrSvg } from './familyAccessKit.js';

const LOGO_URL = new URL('../assets/great-class-quest-logo.svg', import.meta.url).href;
const OBJECTS_URL = new URL('../assets/office/objects.webp', import.meta.url).href;
const WOOD_URL = new URL('../assets/office/honey.webp', import.meta.url).href;

const PRINT_FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet">';

// Every page is dark ink on white or very pale paper, with real borders, so a black and white printer
// (or one that leaves out backgrounds) loses nothing a family needs.
const PRINT_BASE_CSS = `
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #ffffff; color: #1f2450; font-family: 'Open Sans', system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h1, h2, p, ol { margin: 0; }
    h1, h2, .display { font-family: 'Fredoka', 'Comfortaa', system-ui, sans-serif; font-weight: 600; }
    :lang(el) > h1, h1:lang(el), .display:lang(el) { font-family: 'Comfortaa', 'Open Sans', system-ui, sans-serif; font-weight: 700; -webkit-text-stroke: 0.14mm currentColor; }
    .qr svg { display: block; width: 100%; height: auto; }
    .so-obj { display: inline-block; flex: none; width: 1em; height: 1em; background: url('${OBJECTS_URL}') var(--ox, 0) var(--oy, 0) / 700% 500% no-repeat; }
    .frame { padding: 3mm; border: 0.4mm solid #8a5a17; border-radius: 6mm; background: #e9bd72 url('${WOOD_URL}') center / 70mm auto; box-shadow: inset 0 0.5mm 0 rgba(255, 246, 216, 0.9), inset 0 -0.7mm 1mm rgba(100, 54, 10, 0.45); }
    .frame .qr { padding: 1mm; border: 0.3mm solid #b98a3c; border-radius: 3.5mm; background: #ffffff; overflow: hidden; }
    @media screen { body { padding: 8mm 0; background: #dbe6fb; } }
`;

/** A bank of soft clouds; the paper begins where they end. */
const CLOUDS = `<svg class="clouds" viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 52c30-26 66-22 84-4 22-34 78-36 98-2 20-18 52-16 66 4 26-38 90-34 106 2 20-22 60-20 74 2 22-30 70-26 86 2 18-18 52-20 86 2v32H0z" fill="#ffffff" opacity=".55"/>
    <path d="M0 70c26-20 58-16 74 0 24-26 70-24 88 0 18-14 46-12 58 4 28-28 80-24 94 0 20-16 54-14 66 2 24-24 74-20 88 2 24-20 82-24 132-4v16H0z" fill="#ffffff"/></svg>`;

const POSTER_COPY = {
    en: {
        title: 'Family sign-in QR',
        heading: 'Follow your child’s <span>quest</span><br>from home',
        lede: 'Homework, stars, progress and notes from school, all in The Great Class Quest family app.',
        scan: 'Scan to sign in',
        steps: [
            'Open your phone’s camera and point it at the code.',
            'Tap the link. The Parent sign-in opens by itself.',
            'Type the username and password the school gave you.'
        ],
        foot: 'No login yet? Ask your child’s teacher or the school office.'
    },
    el: {
        title: 'QR σύνδεσης γονέων',
        heading: 'Ακολουθήστε την <span>περιπέτεια</span><br>του παιδιού σας από το σπίτι',
        lede: 'Εργασίες, αστέρια, πρόοδος και σημειώσεις από το σχολείο, όλα στην εφαρμογή οικογένειας του The Great Class Quest.',
        scan: 'Σκανάρετε για σύνδεση',
        steps: [
            'Ανοίξτε την κάμερα του κινητού σας και στρέψτε τη στον κωδικό.',
            'Πατήστε τον σύνδεσμο. Η σύνδεση γονέα ανοίγει αυτόματα.',
            'Πληκτρολογήστε το όνομα χρήστη και τον κωδικό που σας έδωσε το σχολείο.'
        ],
        foot: 'Δεν έχετε ακόμη λογαριασμό; Ρωτήστε τον εκπαιδευτικό του παιδιού σας ή τη γραμματεία.'
    }
};

// Fredoka has no Greek letters, so the Greek poster uses Comfortaa, a rounded face that does.
const GREEK_FONT = '<link href="https://fonts.googleapis.com/css2?family=Comfortaa:wght@700&display=swap" rel="stylesheet">';

/** The school's QR poster (A4), for the notice board, the front door or a letter home. lang: 'en' or 'el'. */
export function buildFamilyPosterHtml({ schoolName = '', qrSvg = '', url = '', logoUrl = LOGO_URL, lang = 'en' } = {}) {
    const school = escapeHtml(schoolName || 'The Great Class Quest');
    const greek = lang === 'el';
    const copy = POSTER_COPY[greek ? 'el' : 'en'];
    return `<!doctype html><html lang="${greek ? 'el' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${copy.title} · ${school}</title>${PRINT_FONT}${greek ? GREEK_FONT : ''}
<style>
    ${PRINT_BASE_CSS}
    @page { size: A4 portrait; margin: 0; }
    .poster { position: relative; display: flex; flex-direction: column; align-items: center; width: 210mm; height: 296.5mm; overflow: hidden; padding: 13mm 16mm 9mm; text-align: center; }
    .sky { position: absolute; inset: 0 0 auto; height: 128mm; background: radial-gradient(60mm 34mm at 78% 8%, rgba(255, 246, 200, 0.95), transparent), linear-gradient(180deg, #9ed5fb 0%, #cfeaff 62%, #eaf6ff 100%); }
    .clouds { position: absolute; left: -2%; bottom: -0.3mm; width: 104%; height: 34mm; }
    .meadow { position: absolute; inset: auto 0 0; width: 100%; height: 50mm; }
    .poster > :not(.sky, .meadow) { position: relative; }
    .crest { width: 21mm; height: 21mm; }
    .school { margin-top: 2mm; font-size: 13pt; font-weight: 700; color: #1f2f7a; }
    h1 { margin-top: 3mm; font-size: 35pt; line-height: 1.06; color: #232c86; }
    h1 span { text-decoration: underline; text-decoration-color: #f0ae32; text-decoration-thickness: 1.4mm; text-underline-offset: 1.6mm; text-decoration-skip-ink: none; }
    .lede { margin-top: 5mm; max-width: 158mm; font-size: 13pt; font-weight: 600; line-height: 1.45; color: #2d335f; }
    .frame { width: 104mm; margin-top: 7mm; padding: 5mm; border-radius: 9mm; }
    .frame .qr { padding: 2mm; border-radius: 5mm; }
    .plate { margin-top: -5mm; padding: 2.2mm 9mm 2.6mm; border: 0.4mm solid #8a5a17; border-radius: 8mm; background: linear-gradient(180deg, #fff8dc, #fbd873 55%, #eab23e); font-size: 17pt; color: #4a280a; }
    .url { margin-top: 2.5mm; font-size: 10pt; font-weight: 600; color: #2d335f; overflow-wrap: anywhere; }
    .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; width: 100%; margin-top: 6mm; padding: 0; list-style: none; }
    .steps li { position: relative; padding: 2.5mm 4mm 3.5mm; border: 0.35mm solid #d8b768; border-radius: 5mm; background: #fffdf7; font-size: 10.5pt; font-weight: 600; line-height: 1.38; color: #262b55; }
    .steps .so-obj { display: block; margin: 0 auto 0.5mm; font-size: 15mm; }
    .steps b { position: absolute; top: 2.5mm; left: 3mm; font: 600 17pt/1 'Fredoka', system-ui, sans-serif; color: #3f47c2; }
    .foot { margin-top: auto; padding: 1.2mm 6mm; border-radius: 5mm; background: #ffffff; font-size: 10.5pt; font-weight: 700; color: #1d4a2e; }
    .poster:lang(el) h1 { font-size: 27pt; line-height: 1.2; }
    .poster:lang(el) .plate { font-size: 14.5pt; }
    .poster:lang(el) .steps li { font-size: 10pt; }
    @media screen { .poster { margin: 0 auto; background: #ffffff; box-shadow: 0 10px 40px rgba(30, 40, 100, 0.25); } }
</style></head><body>
<main class="poster" lang="${greek ? 'el' : 'en'}">
    <div class="sky">${CLOUDS}</div>
    <svg class="meadow" viewBox="0 0 600 140" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="far" x2="0" y2="1"><stop stop-color="#e2f5d8"/><stop offset="1" stop-color="#bfe6b4"/></linearGradient><linearGradient id="near" x2="0" y2="1"><stop stop-color="#c3eab0"/><stop offset="1" stop-color="#8fcf8a"/></linearGradient></defs>
        <path d="M0 58C120 10 250 22 360 48s180 22 240-12v104H0z" fill="url(#far)"/><path d="M0 104c140-34 280-26 400-6s150 10 200-8v50H0z" fill="url(#near)"/>
    </svg>
    <img class="crest" src="${escapeHtml(logoUrl)}" alt="">
    <p class="school">${school}</p>
    <h1>${copy.heading}</h1>
    <p class="lede">${copy.lede}</p>
    <div class="frame"><div class="qr">${qrSvg}</div></div>
    <p class="plate display">${copy.scan}</p>
    ${url ? `<p class="url">${escapeHtml(url)}</p>` : ''}
    <ol class="steps">
        ${copy.steps.map((step, i) => `<li><b>${i + 1}</b>${officeObject(['phone', 'door', 'key'][i])}${step}</li>`).join('\n        ')}
    </ol>
    <p class="foot">${copy.foot}</p>
</main>
</body></html>`;
}

// Greek is what most families read first, so every slip line is Greek with the English beneath it, smaller.
const SLIP_COPY = {
    title: { el: 'Σύνδεση οικογένειας', en: 'Family login' },
    child: { el: 'Για το παιδί σας', en: 'For your child' },
    username: { el: 'Όνομα χρήστη', en: 'Username' },
    password: { el: 'Κωδικός', en: 'Password' },
    steps: [
        { el: 'Ανοίξτε την κάμερα του κινητού σας και στρέψτε τη στον κωδικό QR.', en: 'Open your phone’s camera and point it at the QR code.' },
        { el: 'Πατήστε τον σύνδεσμο που εμφανίζεται. Η σελίδα γονέα ανοίγει μόνη της.', en: 'Tap the link that appears. The Parent page opens by itself.' },
        { el: 'Συνδέεστε αμέσως. Αν σας ζητηθεί κωδικός, γράψτε τον ακριβώς όπως είναι εδώ.', en: 'You are signed in straight away. If it asks for the password, type it exactly as written.' }
    ],
    scan: { el: 'Σκανάρετε για σύνδεση', en: 'Scan to sign in' },
    keep: { el: 'Κρατήστε αυτό το χαρτί σε ασφαλές μέρος: ο κωδικός QR συνδέει όποιον τον σκανάρει.', en: 'Keep this slip private: its QR code signs in whoever scans it.' },
    orType: { el: 'Ή γράψτε:', en: 'Or type:' }
};

const bi = (pair, tag = 'span') => `<${tag} class="bi"><span class="el" lang="el">${pair.el}</span><span class="en" lang="en">${pair.en}</span></${tag}>`;

/**
 * Family login slips, two to an A4 page with a cut line between them.
 * slips: [{ studentName, className, username, password, qrSvg? }]. Each slip's QR opens the Parent
 * door with its username already typed, so the family only types the password.
 */
export function buildFamilySlipsHtml({ schoolName = '', slips = [], qrSvg = '', url = '', logoUrl = LOGO_URL } = {}) {
    const slip = (item) => `
    <section class="slip">
        <div class="scan-side">
            ${CLOUDS}
            <p class="scan display" lang="el">${SLIP_COPY.scan.el}</p>
            <p class="scan-en" lang="en">${SLIP_COPY.scan.en}</p>
            <div class="frame"><div class="qr">${item.qrSvg || qrSvg}</div></div>
            <p class="private">${officeObject('lock')}<span><strong lang="el">${SLIP_COPY.keep.el}</strong><span lang="en">${SLIP_COPY.keep.en}</span></span></p>
        </div>
        <div class="paper">
            <header>
                <img class="crest" src="${escapeHtml(logoUrl)}" alt="">
                <div>
                    <p class="school">${escapeHtml(schoolName || 'The Great Class Quest')}${item.className ? ` · ${escapeHtml(item.className)}` : ''}</p>
                    <h1 lang="el" class="name${nameSizeClass(item.studentName)}">${item.studentName ? escapeHtml(item.studentName) : `${SLIP_COPY.child.el} <small lang="en">${SLIP_COPY.child.en}</small>`}</h1>
                    <p class="kind"><b lang="el">${SLIP_COPY.title.el}</b> <span lang="en">${SLIP_COPY.title.en}</span></p>
                </div>
            </header>
            <div class="key">${officeObject('person')}<div>${bi(SLIP_COPY.username)}<strong>${escapeHtml(item.username)}</strong></div></div>
            <div class="key">${officeObject('key')}<div>${bi(SLIP_COPY.password)}<strong>${escapeHtml(item.password)}</strong></div></div>
            <ol>
                ${SLIP_COPY.steps.map((step) => `<li>${bi(step)}</li>`).join('\n                ')}
            </ol>
            ${url ? `<p class="url"><b lang="el">${SLIP_COPY.orType.el}</b> <span lang="en">${SLIP_COPY.orType.en}</span> ${escapeHtml(url)}</p>` : ''}
        </div>
    </section>`;
    const pages = [];
    for (let i = 0; i < slips.length; i += 2) {
        const pair = slips.slice(i, i + 2);
        pages.push(`<div class="page">${pair.map(slip).join('<div class="cut">✂ κόψτε εδώ · cut here</div>')}</div>`);
    }
    const title = slips.length === 1 ? `Family login · ${escapeHtml(slips[0].studentName)}` : `Family logins · ${slips.length} slips`;
    return `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>${PRINT_FONT}${GREEK_FONT}
<style>
    ${PRINT_BASE_CSS}
    @page { size: A4 portrait; margin: 10mm; }
    .page { width: 190mm; margin: 0 auto; break-after: page; }
    .page:last-child { break-after: auto; }
    .slip { display: grid; grid-template-columns: 66mm minmax(0, 1fr); height: 131mm; border: 0.5mm solid #a9742f; border-radius: 7mm; break-inside: avoid; overflow: hidden; }
    .cut { height: 12mm; display: flex; align-items: center; gap: 3mm; color: #4b5278; font-size: 8.5pt; }
    .cut::before, .cut::after { content: ''; flex: 1; border-top: 0.4mm dashed #7c83a8; }
    .scan-side { position: relative; display: flex; flex-direction: column; align-items: center; padding: 6mm 6mm 5mm; border-right: 0.4mm dashed #b98a3c; background: linear-gradient(180deg, #bfe3fd, #e6f5ff 58%, #ffffff 76%); text-align: center; }
    .clouds { position: absolute; left: 0; top: 60mm; width: 100%; height: 16mm; }
    .scan-side > :not(.clouds) { position: relative; }
    .scan { font-size: 13pt; color: #232c86; }
    .scan-en { margin-bottom: 3mm; font-size: 9pt; font-weight: 600; color: #2d335f; }
    .frame { width: 54mm; }
    .private { display: flex; align-items: center; gap: 2mm; margin-top: auto; font-size: 8pt; line-height: 1.3; text-align: left; color: #2d335f; }
    .private .so-obj { font-size: 11mm; }
    .private strong { display: block; color: #7d142c; }
    .private span span { font-size: 7.5pt; }
    .paper { display: flex; flex-direction: column; min-width: 0; padding: 6mm 7mm 5mm; background: linear-gradient(180deg, #ffffff, #fffaf0); }
    header { display: flex; align-items: center; gap: 4mm; margin-bottom: 4mm; }
    .crest { width: 15mm; height: 15mm; flex: none; }
    header > div { min-width: 0; }
    .school { font-size: 8.5pt; font-weight: 700; color: #6a4310; }
    h1.name { margin: 0.4mm 0; font-size: 18pt; line-height: 1.12; color: #232c86; overflow-wrap: anywhere; }
    h1.name--sm { font-size: 15pt; }
    h1.name--xs { font-size: 12.5pt; }
    h1 small { font-size: 0.6em; }
    .kind { font-size: 9pt; color: #3c4268; }
    .bi { display: flex; flex-direction: column; }
    .bi .en { color: #4b5278; }
    .key { display: flex; align-items: center; gap: 3mm; margin-bottom: 2.4mm; padding: 1.6mm 4mm 1.8mm 2.5mm; border: 0.4mm solid #cfa95a; border-radius: 4mm; background: linear-gradient(180deg, #fffdf4, #fff3d0); }
    .key .so-obj { font-size: 11mm; }
    .key > div { min-width: 0; }
    .key .bi { flex-direction: row; align-items: baseline; gap: 2mm; font-size: 9pt; }
    .key .bi .el { font-weight: 700; }
    .key strong { display: block; font: 700 16pt/1.2 Consolas, ui-monospace, Menlo, monospace; color: #14183c; overflow-wrap: anywhere; }
    ol { margin-top: 1.5mm; padding-left: 6mm; }
    ol li { margin-bottom: 1.3mm; }
    ol li::marker { font: 600 12pt 'Fredoka', system-ui, sans-serif; color: #3f47c2; }
    ol .el { font-size: 9pt; font-weight: 600; line-height: 1.28; }
    ol .en { font-size: 7.8pt; line-height: 1.25; }
    .url { margin-top: auto; font-size: 8pt; color: #3c4268; overflow-wrap: anywhere; }
    @media screen { .page { width: 210mm; margin-bottom: 8mm; padding: 10mm; background: #ffffff; } }
</style></head><body>
${pages.join('\n')}
</body></html>`;
}

// ── Class QR sheet ─────────────────────────────────────────────────────────

export const QR_SHEET_PER_PAGE = 12; // 3 across, 4 down: each card about 64 × 66 mm, notebook sized

/** A name long enough to need a smaller size, so it still fits whole on its card. */
function nameSizeClass(name) {
    const length = String(name || '').length;
    if (length > 30) return ' name--xs';
    if (length > 22) return ' name--sm';
    return '';
}

/**
 * Every student of a class on A4 sheets of cut-out QR cards, for sticking in notebooks.
 * cards: [{ studentName, username, qrSvg }]. A student without a login still gets a card.
 */
export function buildClassQrSheetHtml({ schoolName = '', className = '', cards = [], logoUrl = LOGO_URL } = {}) {
    const card = (item) => `
        <div class="card">
            <p class="name${nameSizeClass(item.studentName)}"><span>${escapeHtml(item.studentName)}</span></p>
            <div class="qr">${item.qrSvg}</div>
            <p class="scan" lang="el">Σκανάρετε με την κάμερα του κινητού</p>
            <p class="scan-en" lang="en">Scan with your phone camera</p>
            ${item.username
                ? `<p class="user"><span lang="el">Όνομα χρήστη</span> <span class="en" lang="en">Username</span> <code>${escapeHtml(item.username)}</code></p>`
                : '<p class="user user--none"><span lang="el">Ζητήστε στοιχεία σύνδεσης από το σχολείο</span> <span class="en" lang="en">Ask the school for a login</span></p>'}
            <p class="foot">${escapeHtml(className || schoolName || 'The Great Class Quest')}</p>
        </div>`;
    const pages = [];
    for (let i = 0; i < cards.length; i += QR_SHEET_PER_PAGE) {
        const group = cards.slice(i, i + QR_SHEET_PER_PAGE);
        const pageNo = pages.length + 1;
        const total = Math.ceil(cards.length / QR_SHEET_PER_PAGE);
        pages.push(`
    <div class="page">
        <header class="sheet-head">
            <img class="crest" src="${escapeHtml(logoUrl)}" alt="">
            <div>
                <strong>${escapeHtml(className || 'Class')}</strong>
                <span>${escapeHtml(schoolName || 'The Great Class Quest')} · <span lang="el">Κωδικοί QR για τα τετράδια</span> · <span lang="en">Notebook QR codes</span></span>
            </div>
            <span class="tip">✂ <span lang="el">Κόψτε στις διακεκομμένες γραμμές</span><br><span lang="en">Cut along the dashed lines</span>${total > 1 ? `<br><b>${pageNo} / ${total}</b>` : ''}</span>
        </header>
        <div class="grid">${group.map(card).join('')}</div>
    </div>`);
    }
    return `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QR cards · ${escapeHtml(className || 'Class')}</title>${PRINT_FONT}${GREEK_FONT}
<style>
    ${PRINT_BASE_CSS}
    @page { size: A4 portrait; margin: 8mm; }
    .page { display: flex; flex-direction: column; width: 194mm; height: 280mm; margin: 0 auto; break-after: page; overflow: hidden; }
    .page:last-child { break-after: auto; }
    .sheet-head { display: flex; align-items: center; gap: 3mm; height: 13mm; padding: 0 1mm 2mm; }
    .sheet-head .crest { width: 11mm; height: 11mm; }
    .sheet-head strong { display: block; font: 600 14pt/1.2 'Fredoka', 'Comfortaa', system-ui, sans-serif; color: #232c86; }
    .sheet-head div span { font-size: 8pt; color: #3c4268; }
    .sheet-head .tip { margin-left: auto; text-align: right; font-size: 8pt; line-height: 1.3; color: #3c4268; }
    .grid { flex: none; display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 66.4mm; border-top: 0.35mm dashed #7c83a8; border-left: 0.35mm dashed #7c83a8; }
    .card { position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: center; padding: 2mm; text-align: center; overflow: hidden; border-right: 0.35mm dashed #7c83a8; border-bottom: 0.35mm dashed #7c83a8; }
    .card::before { content: ''; position: absolute; z-index: -1; inset: 2mm; border: 0.45mm solid #b98a3c; border-radius: 4.5mm; background: linear-gradient(180deg, #c9e7fd 0, #e9f6ff 10mm, #ffffff 10.1mm); }
    .name { display: grid; place-items: center; flex: none; width: 100%; height: 10.2mm; padding: 0.6mm 3mm 0; font: 700 12pt/1.1 'Comfortaa', 'Open Sans', system-ui, sans-serif; -webkit-text-stroke: 0.1mm currentColor; color: #1f2873; overflow-wrap: anywhere; }
    .name--sm { font-size: 10pt; }
    .name--xs { font-size: 8pt; }
    .qr { flex: none; width: 33mm; }
    .scan { margin-top: 0.4mm; font-size: 7.6pt; font-weight: 700; line-height: 1.2; }
    .scan-en { font-size: 6.8pt; line-height: 1.2; color: #3c4268; }
    .user { margin-top: 0.8mm; font-size: 6.8pt; line-height: 1.2; color: #3c4268; }
    .user code { display: block; max-width: 56mm; font: 700 10pt/1.15 Consolas, ui-monospace, Menlo, monospace; color: #14183c; overflow-wrap: anywhere; }
    .user--none span { display: block; }
    .foot { margin-top: 0.4mm; padding: 0 3mm; font-size: 6.6pt; line-height: 1.2; font-weight: 700; color: #6a4310; overflow-wrap: anywhere; }
    @media screen { .page { width: 210mm; height: 297mm; margin-bottom: 8mm; padding: 8mm; background: #ffffff; box-shadow: 0 10px 40px rgba(30, 40, 100, 0.2); } }
</style></head><body>
${pages.join('\n')}
</body></html>`;
}

/** Prints a page through a hidden frame, so no pop-up blocker gets in the way. */
export function printHtml(html) {
    return new Promise((resolve) => {
        const frame = document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
        document.body.appendChild(frame);
        const doc = frame.contentDocument;
        doc.open();
        doc.write(html);
        doc.close();
        const go = async () => {
            try {
                await Promise.race([doc.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]);
                await Promise.all([...doc.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))));
                frame.contentWindow.focus();
                frame.contentWindow.print();
            } finally {
                setTimeout(() => { frame.remove(); resolve(); }, 1000);
            }
        };
        if (doc.readyState === 'complete') void go();
        else frame.addEventListener('load', () => void go(), { once: true });
    });
}

export async function printFamilyPoster({ schoolName, lang = 'en' } = {}) {
    const url = getParentLoginUrl();
    const qrSvg = await renderQrSvg(url, { title: 'Family sign-in QR code' });
    await printHtml(buildFamilyPosterHtml({ schoolName, qrSvg, url, lang }));
}


const qrFor = (username, key = '') => renderQrSvg(getFamilyLoginUrl(username, undefined, undefined, { key }), { title: 'Family sign-in QR code' });

/** Prints one or many family slips: slips = [{ studentName, className, username, password }]. */
export async function printFamilySlips({ schoolName, slips = [] } = {}) {
    if (!slips.length) return;
    const url = getParentLoginUrl();
    // A slip already shows the password, so its QR signs the family straight in.
    const withQr = await Promise.all(slips.map(async (item) => ({ ...item, qrSvg: await qrFor(item.username, item.password) })));
    await printHtml(buildFamilySlipsHtml({ schoolName, slips: withQr, url }));
}

/** Prints a class's notebook QR cards: cards = [{ studentName, username }]. */
export async function printClassQrSheet({ schoolName, className, cards = [] } = {}) {
    if (!cards.length) return;
    const withQr = await Promise.all(cards.map(async (item) => ({ ...item, qrSvg: await qrFor(item.username) })));
    await printHtml(buildClassQrSheetHtml({ schoolName, className, cards: withQr }));
}
