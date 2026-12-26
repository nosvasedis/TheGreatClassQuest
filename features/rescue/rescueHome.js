// features/rescue/rescueHome.js — The Great Rescue on Home, computer and phone: the sealed note (from a week before
// to some days after) and the keepsakes standing in the village. A win leaves its keepsake there until the school
// year ends; a loss leaves the same thing grey for a few weeks. Both open the Rescue, and only when pressed.
import '../../styles/rescue_home.css';
import * as state from '../../state.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { noteHtml } from '../homeNotes.mjs';
import { notify } from '../../ui/effects.js';
import { RESCUE_NAME, rescuesOfYear } from './rescueDates.mjs';
import { keepsakesOf } from './rescueCore.mjs';
import { keepsakesMarkup } from './keepsakes.mjs';
import { getRescueView, rescueNote, rescueOptions, subscribeRescue, canCloseNote, isNoteClosed, closeNote, openRescue } from './rescue.js';

const WAX = { news: 'berry', live: 'honey', won: 'gold', lost: 'night' };

/** What the note says now, as one short key: the note is only drawn again when this changes. */
export function rescueNoteKey() {
    const note = isNoteClosed() ? null : rescueNote();
    return note ? [note.tone, note.title, note.line, note.story ? 1 : 0, canCloseNote() ? 1 : 0].join('|') : '';
}

/** The sealed note, or ''. Once the week is over it has a ✕. */
export function rescueNoteHtml() {
    const key = rescueNoteKey();
    if (!key) return '';
    const note = rescueNote();
    const closable = canCloseNote();
    return `<span id="home-rescue-note" class="hk-note" data-sig="${esc(key)}">${noteHtml({
        tone: WAX[note.tone] || 'honey', emoji: getRescueView().rescue.season.emoji, title: note.title, line: note.line, tagName: 'button',
        extraClass: `${closable ? 'has-close' : ''}${note.story ? ' has-story' : ''}`,
        attrs: `data-home-rescue aria-label="${esc(`${RESCUE_NAME}. ${note.title}. ${note.line}`)}"`
    })}${closable ? '<button type="button" class="hk-note__close" data-home-rescue-close aria-label="Put this note away" title="Put away"><i class="fas fa-xmark" aria-hidden="true"></i></button>' : ''}</span>`;
}

/** What the year's Rescues left in the village. `view` is 'wide' (computer) or 'tall' (phone). Only in the school view: with a class chosen, its heroes stand on that meadow. */
export function keepsakesHtml(view = 'wide', now = new Date()) {
    const classes = (state.get('allSchoolClasses') || []).filter((c) => c?.id && c.status !== 'archived');
    return keepsakesMarkup(keepsakesOf({ rescues: rescuesOfYear(now, rescueOptions()), classes, now }), view);
}

let wired = false;
/** Presses on the note and the keepsakes, and a call whenever the note changes. Safe to call at every drawing. */
export function wireRescueHome(onChange) {
    if (wired) return;
    wired = true;
    document.addEventListener('click', (event) => {
        if (event.target.closest?.('[data-home-rescue-close]')) {
            closeNote();
            notify({ type: 'info', message: 'Put away. The Quest Calendar still opens it.' });
            return;
        }
        const press = event.target.closest?.('[data-home-rescue]');
        if (press) openRescue({ rescueId: press.dataset.homeRescue || '' });
    });
    subscribeRescue(() => onChange?.());
}
