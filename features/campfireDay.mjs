/**
 * What the class did today, as the app saw it: the Campfire's evidence. Pure; tests/campfire-day.test.mjs.
 * Only things recorded today count. No child is named and nothing is ranked. Homework set today, marks
 * and coursebook lessons never appear: the app does not know what the lesson was about, and says so by silence.
 */
import { trainingGameOfAwardLog } from './trainingGroundsCore.mjs';
import { leagueWordTopics } from './leagueTopics/index.mjs';

const VIRTUES = {
    teamwork: ['Teamwork', '🤝', 'We worked as a team'],
    creativity: ['Creativity', '🎨', 'We had new ideas'],
    respect: ['Respect', '💛', 'We listened and were kind'],
    focus: ['Focus', '🎯', 'We worked with focus']
};
/** Which power a lamp of the day tells of ('' for the others); works on evenings saved earlier too. */
export const powerOfMoment = (moment) => Object.keys(VIRTUES).find((id) => VIRTUES[id][2] === moment?.text) || '';
const GAMES = {
    showdown: ['⚔️', 'We played in the Showdown Arena'],
    quiet_dragon: ['🐉', 'We let the Quiet Dragon sleep'],
    wheel_fortune: ['🎡', 'We spun the Fortune’s Wheel'],
    wheel_curse: ['🎡', 'We spun the Fortune’s Wheel']
};
/** The order the evening tells the day in, and the order a question is looked for. */
export const MOMENT_ORDER = ['trial', 'quiz', 'story', 'game', 'quest', 'bounty', 'virtue', 'kind'];
const MAX_MOMENTS = 5;

/**
 * @param {{ awards?: Array<{ reason?: string, stars?: number, trainingMilestone?: string }>,
 *           learned?: { items?: Array<{ source: string, label: string }> },
 *           quizPlayed?: boolean, storyWord?: string, bounties?: number }} input  today's records of one class
 * @returns {{ moments: Array<{ kind: string, icon: string, text: string }>, kinds: string[] }}
 *   kinds: what a question may be about, most telling first (virtues by name)
 */
export function readCampfireDay({ awards = [], learned = {}, quizPlayed = false, storyWord = '', bounties = 0 } = {}) {
    const found = new Map();
    const add = (kind, key, icon, text) => { if (!found.has(key)) found.set(key, { kind, icon, text }); };
    const items = Array.isArray(learned?.items) ? learned.items : [];
    const has = (source) => items.some((i) => i?.source === source);

    items.filter((i) => i?.source === 'trial').forEach((i) => {
        const dictation = /^dictation/i.test(i.label || '');
        add('trial', dictation ? 'dictation' : 'test', '📜', dictation ? 'We wrote a dictation' : 'We wrote a test');
    });
    if (quizPlayed || has('quiz')) add('quiz', 'quiz', '🏆', 'We played the Quiz of the Week');
    const word = String(storyWord || items.find((i) => /^Word of the Day: /.test(i?.label || ''))?.label?.slice(17) || '').trim().slice(0, 28);
    if (word || has('story')) add('story', 'story', '📖', word ? `Our story met the word “${word}”` : 'Our story grew');

    const virtues = new Map();
    for (const row of Array.isArray(awards) ? awards : []) {
        if (row?.reason === 'correction') continue;
        const game = trainingGameOfAwardLog(row);
        if (game) add('game', 'game:' + (game.key || game.id || game.name), '🎲', `We played ${game.name || game.title || 'a Training Grounds game'}`);
        else if (GAMES[row?.reason]) add('game', 'game:' + GAMES[row.reason][1], ...GAMES[row.reason]);
        else if (row?.reason === 'quiz_of_the_week') add('quiz', 'quiz', '🏆', 'We played the Quiz of the Week');
        else if (['peer_boon', 'teacher_boon'].includes(row?.reason)) add('kind', 'kind', '🎁', 'Somebody gave a gift');
        else if (VIRTUES[String(row?.reason || '').toLowerCase()] && Number(row.stars) > 0) {
            const id = row.reason.toLowerCase();
            virtues.set(id, (virtues.get(id) || 0) + 1);
        }
    }
    items.filter((i) => i?.source === 'quest').slice(0, 1).forEach((i) => add('quest', 'quest', '🗺️', `Our quest: ${String(i.label).split(':')[0].trim().slice(0, 40)}`));
    if (Number(bounties) > 0) add('bounty', 'bounty', '🎯', 'We completed a bounty');
    const topVirtues = [...virtues.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => VIRTUES[id]);
    topVirtues.slice(0, 2).forEach(([name, icon, text]) => add('virtue', name, icon, text));

    const moments = [...found.values()].sort((a, b) => MOMENT_ORDER.indexOf(a.kind) - MOMENT_ORDER.indexOf(b.kind)).slice(0, MAX_MOMENTS);
    const kinds = [...new Set(moments.map((m) => m.kind))].filter((k) => !['virtue', 'kind', 'bounty'].includes(k));
    return { moments, kinds: [...kinds, 'words', ...topVirtues.map(([name]) => name)] };
}

/**
 * The words for the fire. Words met today first, then words met in the last two weeks; when that is
 * fewer than three, a word topic of the class's league, a different one each evening. `from` lets the
 * screen say which it is, so league words are never called "today's words".
 * @param {{ met?: Array<{ w: string, date?: string }>, league?: string, date: string, since?: string }} input
 * @returns {{ words: Array<{ w, gr?, example?, pos? }>, from: 'today'|'met'|'league', topic: string }}
 */
export function campfireWords({ met = [], league = '', date = '', since = '' } = {}) {
    const today = met.filter((w) => w.date === date);
    const recent = met.filter((w) => w.date && w.date !== date && (!since || w.date >= since));
    if (today.length >= 3) return { words: today, from: 'today', topic: '' };
    if (today.length + recent.length >= 3) return { words: [...today, ...recent], from: 'met', topic: '' };
    const topics = leagueWordTopics(league);
    const night = Math.floor(Date.parse(date + 'T12:00:00Z') / 864e5) || 0;
    const topic = topics[night % topics.length];
    return { words: [...today, ...recent, ...topic.words], from: 'league', topic: topic.label };
}
