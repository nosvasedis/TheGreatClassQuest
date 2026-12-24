/**
 * What a class can look back on after a Training Grounds win, in the same shape for all four games.
 * Projector Mode shows it as a card. Pure; covered by tests/training-grounds-equal.test.mjs.
 */

import { TRAINING_GAME_KEYS, trainingProgress } from '../trainingGroundsCore.mjs';

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One question about a win: { before, gap, after, answer, answerLabel, lead, picture }, or null. */
export function recallQuestion(gameKey, win) {
    if (!win) return null;
    const word = win.word.trim();
    if (gameKey === 'story') {
        const hit = word && new RegExp(`(^|[^\\p{L}])(${escapeRe(word)})(?![\\p{L}])`, 'iu').exec(win.note);
        if (!hit) return null;
        const at = hit.index + hit[1].length;
        return { lead: 'Our story', before: win.note.slice(0, at), gap: true, after: win.note.slice(at + word.length), answerLabel: 'Missing word', answer: word };
    }
    if (!word) return null;
    if (gameKey === 'hoard') {
        if (!win.emoji) return null;
        return { lead: 'From our hoard', picture: win.emoji, before: 'What is this treasure called in English?', answerLabel: 'It is', answer: word.split(',')[0].trim() };
    }
    if (gameKey === 'map') {
        return win.ask ? { lead: 'From our map', before: win.ask, answerLabel: 'We found', answer: `${win.emoji} ${word}`.trim() } : null;
    }
    return { lead: 'Our council asked', before: word, answerLabel: '', answer: '' };
}

/** The newest win of every game that has one, ready to show. */
export function latestWins({ games = null, story = null } = {}) {
    return TRAINING_GAME_KEYS.map((key) => {
        const { game, wins } = trainingProgress(key, { games, story });
        return wins[0]?.note ? { game, win: wins[0] } : null;
    }).filter(Boolean);
}
