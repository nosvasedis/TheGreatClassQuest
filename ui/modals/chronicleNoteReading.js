// ui/modals/chronicleNoteReading.js
// Under each Hero's Chronicle note: how the note was read ("Read as: very lively · worry"),
// with the teacher's say over it. Tap × on a chip for "not this"; "+ Add" opens a
// window over the book (Greek and English labels, grouped by domain) to add a theme the reader missed.
// The correction is saved on the note (readingFix, db/actions/log.js#setChronicleNoteReadingFix)
// and wins over the words and the AI reading everywhere: Oracle, Class Chronicle, AI briefs.
//
// The row speaks the advice language (features/adviceLanguage.mjs), and names the exact slip it heard.
//
// Lazy: imported by ui/modals/hero.js#renderHeroChronicleContent after the feed is drawn.
// Reading: features/classGreenhouseNotes.mjs (pure). Styles: styles/chronicle_reading.css.

import '../../styles/chronicle.css';
import * as state from '../../state.js';
import { popIn, popAway } from '../windowMotion.js';
import { readNote, noteTheme, NOTE_THEMES } from '../../features/classGreenhouseNotes.mjs';
import { facetText } from '../../features/chronicleFacets.mjs';
import { tr, labelOf } from '../../features/adviceLanguage.mjs';
import '../adviceLanguageSwitch.js';
import { NOTE_DOMAINS } from '../../features/noteLexicon.mjs';
import { hashText, tidyText } from '../../features/noteTextCore.mjs';
import { esc } from '../../features/scholarScrollCore.mjs';
import { growIcon, growMark } from '../growIcons.mjs';
import '../../styles/chronicle_reading.css';

const toneWord = (tone) => ({ worry: tr('worry', 'ανησυχία'), better: tr('getting better', 'βελτιώνεται'), strength: tr('strength', 'δυνατό σημείο'), context: tr('background', 'για προσοχή') }[tone] || tone);

function classmatesOf(student) {
    const all = state.get('allStudents') || [];
    return all.filter((s) => s.classId === student?.classId && s.id !== student?.id).map((s) => ({ id: s.id, name: s.name }));
}

function canEdit(note) {
    return note.source !== 'ember_oath' && note.authorRole !== 'office' && note.teacherId === state.get('currentUserId');
}

function chipHtml(t, editable, facets = []) {
    const theme = noteTheme(t.id);
    if (!theme) return '';
    const strong = t.tone === 'worry' && t.intensity >= 2;
    const src = t.source === 'ai' ? growIcon('orb') : t.source === 'teacher' ? growIcon('quill') : '';
    const title = `${theme.label} (${theme.labelEl || ''}) · ${toneWord(t.tone)}${strong ? (t.intensity >= 3 ? tr(', said very strongly', ', πολύ έντονα') : tr(', said strongly', ', έντονα')) : ''}${t.pattern === 'trait' ? tr(' · a pattern', ' · συχνά') : t.pattern === 'incident' ? tr(' · a one-off', ' · μία φορά') : ''}${t.source === 'ai' ? tr(' · read by the Oracle', ' · το διάβασε το Oracle') : t.source === 'teacher' ? tr(' · set by you', ' · δική σου επιλογή') : ''}`;
    const slip = facets.map((f) => facetText(f.id)?.label).filter(Boolean)[0];
    return `<span class="hc-read__chip hc-read__chip--${t.tone}${strong ? ' is-strong' : ''}" title="${esc(title)}">${src}${esc(labelOf(theme))}${slip ? `<small class="hc-read__slip">${esc(slip)}</small>` : ''}${editable ? `<button type="button" class="hc-read__x" data-read-remove="${t.id}" aria-label="${tr('Not', 'Όχι')} ${esc(labelOf(theme))}">${growMark('close')}</button>` : ''}</span>`;
}

function rowHtml(note, reading, editable) {
    const chips = reading.themes.map((t) => chipHtml(t, editable, reading.facets.filter((f) => f.theme === t.id))).join('');
    return `
        <span class="hc-read__label">${tr('Read as', 'Διαβάστηκε ως')}</span>
        ${chips || `<span class="hc-read__none">${tr('nothing named yet', 'τίποτα συγκεκριμένο ακόμη')}</span>`}
        ${editable ? `<button type="button" class="hc-read__add" data-read-add>${growMark('plus')}${tr('Add', 'Πρόσθεσε')}</button>` : ''}
        ${editable && note.readingFix ? `<button type="button" class="hc-read__reset" data-read-reset>${tr('Undo my changes', 'Αναίρεση αλλαγών')}</button>` : ''}`;
}

/** Draws the "Read as" row under every note in the Chronicle feed. */
export function paintNoteReadings(feed, studentId) {
    if (!feed) return;
    const student = (state.get('allStudents') || []).find((s) => s.id === studentId);
    const mates = classmatesOf(student);
    const notes = state.get('allHeroChronicleNotes') || [];
    feed.querySelectorAll('.hc-entry[data-note-id]').forEach((entry) => {
        const note = notes.find((n) => n.id === entry.dataset.noteId);
        if (!note || note.source === 'ember_oath') return;
        const reading = readNote({ ...note, text: note.noteText }, mates, { self: student });
        const body = entry.querySelector('.hc-entry__body');
        if (!body) return;
        let row = body.querySelector('.hc-read');
        if (!row) {
            row = document.createElement('div');
            row.className = 'hc-read';
            body.appendChild(row);
        }
        row.innerHTML = rowHtml(note, reading, canEdit(note));
    });
    bind(feed);
}

// ---------------------------------------------------------------- corrections

function currentFix(note) {
    const fix = note.readingFix || {};
    return { add: [...(fix.add || [])], remove: [...(fix.remove || [])] };
}

async function saveFix(note, fix) {
    const { setChronicleNoteReadingFix } = await import('../../db/actions/log.js');
    return setChronicleNoteReadingFix(note.id, { ...fix, h: hashText(tidyText(note.noteText || '').trim()) });
}

async function removeTheme(note, id) {
    const fix = currentFix(note);
    if (fix.add.some((a) => a.id === id)) fix.add = fix.add.filter((a) => a.id !== id);
    if (!fix.remove.includes(id)) fix.remove.push(id);
    await saveFix(note, fix);
}

async function addTheme(note, id, tone) {
    const fix = currentFix(note);
    fix.remove = fix.remove.filter((x) => x !== id);
    fix.add = [...fix.add.filter((a) => a.id !== id), { id, tone }];
    await saveFix(note, fix);
}

/** The "what is it about" window over the book: every theme in English and Greek, with a search. */
function pickerHtml(note) {
    const groups = NOTE_DOMAINS.map((d) => {
        const themes = NOTE_THEMES.filter((t) => t.domain === d.id);
        if (!themes.length) return '';
        return `<section class="hc-pick__group">
            <h4>${growIcon(d.icon)}${esc(d.label)} <small>${esc(d.labelEl)}</small></h4>
            <div>${themes.map((t) => `<button type="button" class="hc-pick__theme" data-pick="${t.id}" data-kind="${t.kind}" data-search="${esc(`${t.label} ${t.labelEl || ''}`.toLowerCase())}">${growIcon(t.icon)}<span>${esc(t.label)}<small>${esc(t.labelEl || '')}</small></span></button>`).join('')}</div>
        </section>`;
    }).join('');
    const tone = (id, label, on = false) => `<button type="button" class="hc-pick__tone hc-pick__tone--${id}${on ? ' is-on' : ''}" data-tone="${id}" role="radio" aria-checked="${on}">${label}</button>`;
    return `
        <div class="hc-pick" role="dialog" aria-modal="true" aria-labelledby="hc-pick-title">
            <header class="hc-pick__top">
                <div><h3 id="hc-pick-title" class="hc-page__title">What is this note about?</h3><p>“${esc(String(note.noteText || '').slice(0, 110))}${String(note.noteText || '').length > 110 ? '…' : ''}”</p></div>
                <button type="button" class="hc-close" data-pick-close aria-label="Close"><span aria-hidden="true">×</span></button>
            </header>
            <div class="hc-pick__how">
                <input type="search" class="dk-field hc-pick__search" placeholder="Search: lively, ζωηρός, spelling…" aria-label="Search themes">
                <div class="hc-pick__tones" role="radiogroup" aria-label="How it reads">${tone('worry', 'A worry', true)}${tone('better', 'Getting better')}${tone('strength', 'A strength')}</div>
            </div>
            <div class="hc-pick__list">${groups}<p class="hc-pick__none" hidden>Nothing by that name. Try another word.</p></div>
        </div>`;
}

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function openPicker(note, from) {
    const book = document.querySelector('#hero-chronicle-modal .hc-book');
    if (!book) return;
    book.querySelector('.hc-pick-layer')?.remove();
    const layer = document.createElement('div');
    layer.className = 'hc-pick-layer';
    layer.innerHTML = pickerHtml(note);
    book.appendChild(layer);
    popIn(layer);
    const close = () => { popAway(layer); if (from?.isConnected) from.focus({ preventScroll: true }); };
    const search = layer.querySelector('.hc-pick__search');
    search.focus({ preventScroll: true });
    search.addEventListener('input', () => {
        const q = plain(search.value.trim());
        layer.querySelectorAll('.hc-pick__theme').forEach((b) => { b.hidden = !!q && !plain(b.dataset.search).includes(q); });
        let any = false;
        layer.querySelectorAll('.hc-pick__group').forEach((g) => { g.hidden = !g.querySelector('.hc-pick__theme:not([hidden])'); any = any || !g.hidden; });
        layer.querySelector('.hc-pick__none').hidden = any;
    });
    layer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    layer.addEventListener('click', async (e) => {
        if (e.target === layer || e.target.closest('[data-pick-close]')) return close();
        const tone = e.target.closest('.hc-pick__tone');
        if (tone) {
            layer.querySelectorAll('.hc-pick__tone').forEach((b) => {
                b.classList.toggle('is-on', b === tone);
                b.setAttribute('aria-checked', String(b === tone));
            });
            return;
        }
        const pick = e.target.closest('[data-pick]');
        if (!pick) return;
        // Background themes are never a judgement; strengths are never a worry.
        const kind = pick.dataset.kind;
        const chosen = layer.querySelector('.hc-pick__tone.is-on')?.dataset.tone || 'worry';
        close();
        const fresh = (state.get('allHeroChronicleNotes') || []).find((n) => n.id === note.id) || note;
        await addTheme(fresh, pick.dataset.pick, kind === 'context' ? 'context' : kind === 'strength' ? 'strength' : chosen);
    });
}

function bind(feed) {
    if (feed.dataset.readBound) return;
    feed.dataset.readBound = '1';
    feed.addEventListener('click', async (e) => {
        const entry = e.target.closest('.hc-entry[data-note-id]');
        const note = entry && (state.get('allHeroChronicleNotes') || []).find((n) => n.id === entry.dataset.noteId);
        const removeBtn = e.target.closest('[data-read-remove]');
        if (removeBtn && note && canEdit(note)) {
            removeBtn.disabled = true;
            await removeTheme(note, removeBtn.dataset.readRemove);
            return;
        }
        if (e.target.closest('[data-read-reset]') && note && canEdit(note)) {
            const { setChronicleNoteReadingFix } = await import('../../db/actions/log.js');
            await setChronicleNoteReadingFix(note.id, null);
            return;
        }
        const add = e.target.closest('[data-read-add]');
        if (add && note && canEdit(note)) openPicker(note, add);
    });
}
