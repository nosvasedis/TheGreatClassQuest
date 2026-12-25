// /ui/modals/ai.js
import { escapeHtml } from '../../utils/html.mjs';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { showAnimatedModal } from './base.js';
import { showToast } from '../effects.js';
import { callGeminiApi } from '../../api.js';
import { requireEliteAI } from '../../utils/upgradePrompt.js';

// --- AI & REPORTING MODALS ---

export function openAwardNoteModal(logId) {
    const log = state.get('allAwardLogs').find(l => l.id === logId);
    if (!log) return;
    document.getElementById('award-note-log-id-input').value = logId;
    document.getElementById('award-note-textarea').value = log.note || '';
    showAnimatedModal('award-note-modal');
}

export function openNoteModal(logId) {
    const log = state.get('allAdventureLogs').find(l => l.id === logId);
    if (!log) return;
    document.getElementById('note-log-id-input').value = logId;
    document.getElementById('note-textarea').value = log.note || '';
    const pageEl = document.getElementById('note-modal-page');
    if (pageEl) {
        const dateObj = utils.parseFlexibleDate(log.date);
        const dateLabel = dateObj && !isNaN(dateObj.getTime())
            ? dateObj.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
            : (log.date || '');
        pageEl.textContent = [dateLabel, log.title].filter(Boolean).join(' · ');
    }
    showAnimatedModal('note-modal');
}

export async function handleGenerateClassName() {
    if (!requireEliteAI({ feature: 'Class name suggestions' })) return;
    const level = document.getElementById('class-level').value;
    const output = document.getElementById('class-name-suggestions');
    const btn = document.getElementById('generate-class-name-btn');

    if (!level) {
        showToast('Please select a Quest Level first.', 'error');
        return;
    }

    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.textContent = 'Thinking…';

    // Get age context using utils
    const ageGroup = utils.getAgeGroupForLeague(level);

    const systemPrompt = "You are a creative assistant helping a teacher name their class team. Generate 3 short, catchy, fantasy/adventure themed class names suitable for children aged " + ageGroup + ". Do not use numbers. Return only the names separated by commas (e.g. 'Star Seekers, Dragon Riders, Time Travelers').";
    const userPrompt = `Generate names for a class in the "${level}" league.`;

    try {
        const result = await callGeminiApi(systemPrompt, userPrompt);
        const names = result.split(',').map(n => n.trim()).filter(Boolean);

        output.innerHTML = names.map((name, i) =>
            `<button type="button" class="suggestion-btn dk-pick" style="--i:${i}">${escapeHtml(name)}</button>`
        ).join('');

    } catch (error) {
        console.error(error);
        showToast('The naming spell failed. Try again!', 'error');
    } finally {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        btn.textContent = 'Ideas';
    }
}
