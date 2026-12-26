/**
 * What diary text does once it is on the screen (markup: features/diaryPageText.mjs):
 *   - a page writes itself line by line the first time it is seen, then rests;
 *   - a lit word answers a press: its card opens, and a word of today is read aloud;
 *   - "Read together" lights one sentence at a time, at the teacher's own pace;
 *   - "Read more" opens the rest of an old, long page.
 * No loops: one observer, and nothing runs while a page rests.
 */
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';

const seen = new Set();
const LINE_MS = 420;
let observer = null;

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function wake(el) {
    observer?.unobserve(el);
    seen.add(el.dataset.dt);
    el.classList.remove('is-asleep');
    el.classList.add('is-awake');
    const lines = el.querySelectorAll('.dt-line').length;
    setTimeout(() => { el.classList.remove('is-awake'); el.classList.add('is-rested'); }, lines * LINE_MS + 1700);
}

/** Call after drawing: every [data-dt] inside root wakes when it is first seen, once per visit. */
export function wakeDiaryText(root) {
    if (!root) return;
    const lite = detectLowPowerTier();
    root.querySelectorAll('[data-dt]').forEach((el) => {
        if (el.classList.contains('is-asleep') || el.classList.contains('is-awake') || el.classList.contains('is-rested')) return;
        if (lite) el.classList.add('dt--lite');
        if (seen.has(el.dataset.dt) || calm() || typeof IntersectionObserver === 'undefined') { el.classList.add('is-rested'); return; }
        el.classList.add('is-asleep');
        observer ??= new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) wake(e.target); }), { threshold: 0.35 });
        observer.observe(el);
    });
}

let tipTimer = 0;
async function answer(word) {
    word.classList.remove('is-again');
    void word.offsetWidth; // start the small movement again
    word.classList.add('is-again');
    setTimeout(() => word.classList.remove('is-again'), 1100);
    if (word.dataset.dw === 'word' || word.classList.contains('lt-word')) {
        const { speakText } = await import('../features/tts.js');
        speakText(word.textContent.trim());
        return;
    }
    const { showQuestTip, hideQuestTip } = await import('./questTipsCard.js');
    if (!word.isConnected) return;
    showQuestTip(word);
    clearTimeout(tipTimer);
    tipTimer = setTimeout(hideQuestTip, 3200);
}

function openRest(text) {
    const rest = text.querySelector('.dt-rest');
    if (rest) rest.hidden = false;
    text.parentElement.querySelector('.dt-more')?.remove();
}

function stopReading(text, button) {
    text.classList.remove('is-reading');
    text.querySelector('.dt-line.is-now')?.classList.remove('is-now');
    button.querySelector('span').textContent = 'Read together';
}

function readOn(text, button) {
    openRest(text);
    const lines = [...text.querySelectorAll('.dt-line')];
    const at = lines.findIndex((l) => l.classList.contains('is-now'));
    const next = lines[at + 1];
    if (!next) { stopReading(text, button); return; }
    observer?.unobserve(text);
    seen.add(text.dataset.dt);
    text.classList.remove('is-asleep', 'is-awake');
    text.classList.add('is-rested', 'is-reading');
    lines[at]?.classList.remove('is-now');
    next.classList.add('is-now');
    next.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    button.querySelector('span').textContent = at + 2 < lines.length ? 'Next line' : 'Finish';
}

/** One listener for the whole diary; safe to call again. */
export function bindDiaryText(root) {
    if (!root || root.dataset.dtBound) return;
    root.dataset.dtBound = '1';
    root.addEventListener('click', (e) => {
        const word = e.target.closest('.dw[data-dw], .lt-word');
        if (word) { answer(word); return; }
        const more = e.target.closest('.dt-more');
        if (more) { openRest(more.closest('.diary-text-content').querySelector('[data-dt]')); return; }
        const read = e.target.closest('.dt-read');
        if (read) readOn(read.closest('.diary-text-content').querySelector('[data-dt]'), read);
    });
    root.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const text = root.querySelector('.is-reading');
            if (text) stopReading(text, text.parentElement.querySelector('.dt-read'));
            return;
        }
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const word = e.target.closest?.('.dw[data-dw]');
        if (word) { e.preventDefault(); answer(word); }
    });
}
