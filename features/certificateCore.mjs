// features/certificateCore.mjs — pure model + markup for the Hero Certificate.
// No DOM, no state, no Firebase: reports.js gathers the records and passes them in,
// so the maths (which month counts, which virtue leads, which honours print) is testable.

import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';
import { gameForReason } from './trainingGroundsCore.mjs';
import { getLegendQuest, readLegendRecord } from './legendQuestCore.mjs';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { honourIconHtml } from '../ui/honourIcons.mjs';
import { escapeHtml } from '../utils/html.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Reasons that are bookkeeping, not a virtue a child showed. */
const NON_VIRTUE_REASONS = new Set([
    'correction', 'wheel_fortune', 'wheel_curse', 'marked_present', 'pathfinder_map', 'welcome_back_gold',
]);

export const VIRTUE_META = Object.freeze({
    respect: { label: 'Respect', emoji: '🤝' },
    teamwork: { label: 'Teamwork', emoji: '🧩' },
    focus: { label: 'Focus', emoji: '🎯' },
    creativity: { label: 'Creativity', emoji: '🎨' },
    scholar_s_bonus: { label: 'Scholarship', emoji: '📜' },
    welcome_back: { label: 'Coming Back Strong', emoji: '👟' },
    peer_boon: { label: 'Generosity', emoji: '💝' },
    teacher_boon: { label: "Teacher's Boon", emoji: '🎁' },
    excellence: { label: 'Excellence', emoji: '🌟' },
    quiet_dragon: { label: 'Quiet Focus', emoji: '🌙' },
    quiz_of_the_week: { label: 'Quiz Mastery', emoji: '🧠' },
    showdown: { label: 'Team Spirit', emoji: '⚡' },
    ember_oath: { label: 'Promise Kept', emoji: '🔥' },
    special_quest: { label: 'Special Quest', emoji: '🗺️' },
});

/** A star from any of the four Training Grounds games is a star of that game's skill. */
function skillOf(reason) {
    return gameForReason(reason)?.skill || reason;
}

export function virtueMeta(reason) {
    const key = skillOf(String(reason || '').toLowerCase());
    if (VIRTUE_META[key]) return { key, ...VIRTUE_META[key] };
    const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Excellence';
    return { key, label, emoji: '⭐' };
}

/** Age band for a league's ageCategory. Unknown bands fall back to the teen certificate, as leagues do. */
export function certificateBand(ageCategory) {
    return ['early', 'junior', 'mid', 'senior'].includes(ageCategory) ? ageCategory : 'senior';
}

/**
 * "YYYY-MM" from any date the app stores: DD-MM-YYYY (award logs), YYYY-MM-DD, DD/MM/YYYY,
 * a Firestore Timestamp ({ seconds } / toDate()) or a Date. '' when unreadable.
 */
export function toMonthKey(value) {
    if (!value) return '';
    if (typeof value === 'string') {
        const s = value.trim();
        let m = /^(\d{4})-(\d{2})-\d{2}/.exec(s);
        if (m) return `${m[1]}-${m[2]}`;
        m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
        if (m) return `${m[3]}-${m[2].padStart(2, '0')}`;
        return '';
    }
    const d = typeof value.toDate === 'function' ? value.toDate()
        : (typeof value.seconds === 'number' ? new Date(value.seconds * 1000) : (value instanceof Date ? value : null));
    if (!d || Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthKeyOf(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(date) {
    return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Stars for the certificate's period. Monthly uses the score doc only when it was reset this
 * month; a stale doc (no award yet since the month turned) would print last month's total.
 */
export function scopeStars({ scope, scoreData, scopedLogs, now, month = now, archivedStars = null }) {
    if (scope !== 'monthly') return Math.max(0, Number(scoreData?.totalStars) || 0);
    const monthStart = `${monthKeyOf(month)}-01`;
    const past = monthKeyOf(month) !== monthKeyOf(now);
    // A finished month was saved when the hero's next one began.
    if (past && archivedStars !== null && Number.isFinite(Number(archivedStars))) return Math.max(0, Number(archivedStars));
    const fresh = (!past && !scoreData?.lastMonthlyResetDate) || scoreData.lastMonthlyResetDate === monthStart;
    if (fresh && Number.isFinite(Number(scoreData?.monthlyStars))) return Math.max(0, Number(scoreData.monthlyStars));
    const fromLogs = scopedLogs.reduce((sum, log) => sum + getAwardLogMonthlyStarCredit(log), 0);
    return Math.max(0, Math.round(fromLogs * 10) / 10);
}

/** The virtue with the most stars (not the most log rows) in the period. */
export function leadingVirtue({ scopedLogs, starsByReason = null }) {
    const totals = new Map();
    if (starsByReason && typeof starsByReason === 'object') {
        for (const [reason, stars] of Object.entries(starsByReason)) {
            const n = Number(stars);
            if (!NON_VIRTUE_REASONS.has(reason) && n > 0) totals.set(skillOf(reason), (totals.get(skillOf(reason)) || 0) + n);
        }
    }
    if (!totals.size) {
        for (const log of scopedLogs) {
            const reason = String(log?.reason || '');
            const n = Number(log?.stars);
            if (!reason || NON_VIRTUE_REASONS.has(reason) || !(n > 0)) continue;
            totals.set(skillOf(reason), (totals.get(skillOf(reason)) || 0) + n);
        }
    }
    const best = [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    if (!best) return null;
    return { ...virtueMeta(best[0]), stars: Math.round(best[1] * 10) / 10 };
}

function hexToRgb(hex) {
    const raw = String(hex || '').replace('#', '');
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    const n = Number.parseInt(full, 16);
    if (Number.isNaN(n) || full.length !== 6) return [100, 100, 100];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

const BAND_PALETTES = {
    early: { primary: '#db2777', secondary: '#f59e0b' },
    junior: { primary: '#0d9488', secondary: '#22c55e' },
    mid: { primary: '#4f46e5', secondary: '#0ea5e9' },
    senior: { primary: '#1e3a8a', secondary: '#64748b' },
};

/** Colours for the whole certificate: the student's guild when sorted, the age band otherwise. */
export function certificatePalette(guild, band) {
    const base = guild?.primary ? { primary: guild.primary, secondary: guild.secondary || guild.primary } : BAND_PALETTES[band] || BAND_PALETTES.senior;
    return {
        primary: base.primary,
        secondary: base.secondary,
        ink: mixHex(base.primary, '#1c1917', 0.55),
        wash: mixHex(base.primary, '#fffaf0', 0.9),
        gold: '#b8862f',
        goldLight: '#e9c46a',
        paper: '#fdf8ec',
        paperEdge: '#efe2c4',
        text: '#3b2f25',
    };
}

/** A certificate is praise: only a mark from here up is printed or told to the Oracle (Nasos, 2026-12-25). */
export const GOOD_TRIAL_PERCENT = 70;

const TITLES = {
    early: { monthly: 'Little Hero of the Month', alltime: 'Little Legend of the Year' },
    junior: { monthly: 'Hero of the Quest', alltime: 'Ultimate Quest Hero' },
    mid: { monthly: 'Certificate of Valour', alltime: 'Master of the Great Quest' },
    senior: { monthly: 'Certificate of Achievement', alltime: "Legend's Grand Achievement" },
};

const PRESENTED = {
    early: 'This shiny award goes to',
    junior: 'Proudly presented to',
    mid: 'Proudly presented to',
    senior: 'Awarded with distinction to',
};

/**
 * Everything the certificate prints, from raw records.
 *
 * @param {object} input
 * @param {'monthly'|'alltime'} input.scope
 * @param {Date} input.now                  the day of issue
 * @param {Date} [input.month]              any day of the month a monthly certificate is for (default: now)
 * @param {number|null} [input.archivedStars] the saved stars of that month, once it is over
 * @param {string} [input.yearStart]        "YYYY-MM-DD", first day of the school year
 * @param {object} input.student            { id, name, avatar, heroClass, guildId }
 * @param {object} input.studentClass       { name, logo, questLevel }
 * @param {object|null} input.scoreData     students_scores doc
 * @param {string} input.ageCategory        league ageCategory
 * @param {object[]} input.awardLogs        award_log rows (any student; filtered here)
 * @param {object[]} input.writtenScores    written_scores rows
 * @param {object[]} input.oaths            ember_oaths rows
 * @param {number} [input.prodigyWins]      Prodigy of the Month crowns this school year
 * @param {object|null} [input.guild]       GUILDS entry
 * @param {object|null} [input.heroDef]     HERO_CLASSES entry
 * @param {object|null} [input.heroTree]    HERO_SKILL_TREE entry for the class
 * @param {object} [input.familiarTypes]    FAMILIAR_TYPES
 * @param {(s:object)=>number|null} [input.scorePercent]
 * @param {(s:object)=>string} [input.scoreLabel]
 * @param {string} [input.teacherName]
 * @param {string} [input.schoolName]
 * @param {string} [input.schoolYearLabel]  e.g. "2026–27"
 */
export function buildCertificateModel(input) {
    const {
        scope: rawScope, now = new Date(), student, studentClass, scoreData = null, ageCategory,
        awardLogs = [], writtenScores = [], oaths = [], prodigyWins = 0,
        guild = null, heroDef = null, heroTree = null, familiarTypes = {},
        scorePercent = defaultScorePercent, scoreLabel = defaultScoreLabel,
        teacherName = '', schoolName = '', schoolYearLabel = '',
        month = now, archivedStars = null, yearStart = '',
    } = input;
    const scope = rawScope === 'alltime' ? 'alltime' : 'monthly';
    const band = certificateBand(ageCategory);
    const monthKey = monthKeyOf(month);
    const inScope = (value) => scope !== 'monthly' || toMonthKey(value) === monthKey;

    const studentLogs = awardLogs.filter((log) => log && log.studentId === student.id);
    const scopedLogs = studentLogs.filter((log) => inScope(log.date));
    const stars = scopeStars({ scope, scoreData, scopedLogs, now, month, archivedStars });
    const totalStars = Math.max(0, Number(scoreData?.totalStars) || 0);
    const virtue = leadingVirtue({ scopedLogs, starsByReason: scope === 'alltime' ? scoreData?.starsByReason : null });

    // Hero path
    let hero = null;
    const heroClass = student.heroClass || '';
    if (heroClass && heroDef) {
        const maxLevel = heroTree?.levels?.length || 0;
        const rawLevel = Math.max(0, Number(scoreData?.heroLevel) || 0);
        const level = maxLevel ? Math.min(rawLevel, maxLevel) : rawLevel;
        const titles = heroTree?.titles || [];
        const skills = (scoreData?.heroSkills || []).map((id) => {
            for (const lvl of heroTree?.levels || []) {
                const branch = (lvl.branches || []).find((b) => b.id === id);
                if (branch) return { name: branch.name, icon: branch.icon || '✦' };
            }
            return null;
        }).filter(Boolean);
        const legendRecord = readLegendRecord(heroClass, scoreData?.legendQuest);
        const legendDef = getLegendQuest(heroClass);
        const legendInScope = legendRecord.completedAt && legendDef
            && (scope !== 'monthly' || toMonthKey(legendRecord.completedAt) === monthKey);
        hero = {
            className: heroClass,
            legend: legendInScope ? { name: legendDef.legend, quest: legendDef.quest, completedAt: legendRecord.completedAt } : null,
            icon: heroClass, // its emblem (honourIconHtml)
            level,
            maxLevel,
            title: level > 0 ? (titles[level - 1] || heroClass) : `Apprentice ${heroClass}`,
            accent: heroDef.theme?.accent || heroTree?.auraColor || null,
            skills,
        };
    }

    // Familiar companion (hatched only; an egg is a promise, not yet a companion)
    let familiar = null;
    const fam = scoreData?.familiar;
    if (fam && fam.typeId) {
        const type = familiarTypes[fam.typeId] || null;
        const typeName = type?.name || fam.typeId.charAt(0).toUpperCase() + fam.typeId.slice(1);
        if (fam.state === 'egg') {
            familiar = { name: typeName, stage: 'Egg', hatched: false, typeName };
        } else {
            const level = Math.max(1, Number(fam.level) || 1);
            familiar = { name: fam.name || typeName, stage: type?.levelNames?.[level - 1] || `Level ${level}`, hatched: true, typeName, level };
        }
    }

    // Ember Oaths kept in the period
    const keptOaths = oaths.filter((o) => o && o.studentId === student.id && o.status === 'kept' && inScope(o.keptAt || o.updatedAt || o.dueDate))
        .sort((a, b) => toMonthKey(a.keptAt || a.updatedAt || a.dueDate).localeCompare(toMonthKey(b.keptAt || b.updatedAt || b.dueDate)));
    const oath = keptOaths.length ? {
        count: keptOaths.length,
        text: String(keptOaths[keptOaths.length - 1].text || '').trim(),
    } : null;

    // Trophy Room treasures gathered in the period (usable relics included; they are still loot)
    const inventory = Array.isArray(scoreData?.inventory) ? scoreData.inventory.filter((i) => i && i.name) : [];
    const treasures = scope === 'monthly' ? inventory.filter((i) => toMonthKey(i.acquiredAt) === monthKey).length
        : inventory.filter((i) => !yearStart || !toMonthKey(i.acquiredAt) || toMonthKey(i.acquiredAt) >= String(yearStart).slice(0, 7)).length;

    // Best trial in the period
    const trials = writtenScores.filter((s) => s && s.studentId === student.id && inScope(s.date || s.createdAt));
    const bestTrial = [...trials]
        .map((s) => ({ s, p: scorePercent(s) }))
        .filter((x) => Number.isFinite(x.p) && x.p >= GOOD_TRIAL_PERCENT)
        .sort((a, b) => b.p - a.p)[0];
    const topTrial = bestTrial ? { label: scoreLabel(bestTrial.s) || `${Math.round(bestTrial.p)}%`, title: bestTrial.s.title || '', percent: bestTrial.p } : null;
    const trialNotes = trials.filter((s) => scorePercent(s) >= GOOD_TRIAL_PERCENT)
        .map((s) => String(s.note || '').trim()).filter(Boolean).slice(0, 3);

    const crowns = Math.max(0, Number(prodigyWins) || 0);
    const palette = certificatePalette(guild, band);
    const periodLabel = scope === 'monthly' ? monthLabel(month) : (schoolYearLabel ? `School Year ${schoolYearLabel}` : `${now.getFullYear()}`);

    const honours = [];
    if (stars > 0) honours.push({ key: 'stars', icon: '⭐', value: formatNumber(stars), label: scope === 'monthly' ? `Stars in ${MONTHS[month.getMonth()]}` : 'Stars this year' });
    if (virtue) honours.push({ key: 'virtue', icon: virtue.emoji, power: virtue.key, value: virtue.label, label: 'Shining virtue' });
    if (hero) honours.push({ key: 'hero', icon: hero.icon, value: hero.level > 0 ? `Level ${hero.level}` : 'Path begun', label: `${hero.className} path` });
    if (crowns > 0) honours.push({ key: 'prodigy', icon: '👑', value: crowns === 1 ? 'Crowned once' : `Crowned ×${crowns}`, label: 'Prodigy of the Month' });
    if (oath) honours.push({ key: 'oath', icon: '🔥', value: oath.count === 1 ? 'Oath kept' : `${oath.count} oaths kept`, label: 'Ember Oath' });
    if (topTrial) honours.push({ key: 'trial', icon: '📜', value: topTrial.label, label: 'Best trial' });
    if (familiar?.hatched) honours.push({ key: 'familiar', icon: familiarSigil(fam?.typeId), value: familiar.name, label: familiar.stage });
    if (treasures > 0) honours.push({ key: 'treasures', icon: '💎', value: String(treasures), label: treasures === 1 ? 'Treasure won' : 'Treasures won' });

    return {
        scope,
        month: scope === 'monthly' ? month.getMonth() : now.getMonth(),
        monthKey: scope === 'monthly' ? monthKey : '',
        thisMonth: monthKey === monthKeyOf(now),
        studentId: student.id,
        band,
        palette,
        title: TITLES[band][scope],
        presentedTo: PRESENTED[band],
        eyebrow: scope === 'monthly' ? 'Monthly Quest' : "Legend's Journey",
        periodLabel,
        name: String(student.name || '').trim(),
        avatar: student.avatar || '',
        initial: String(student.name || '?').trim().charAt(0).toUpperCase() || '?',
        className: studentClass?.name || '',
        classLogo: studentClass?.logo || '🏰',
        league: studentClass?.questLevel || '',
        guild: guild ? { id: guild.id, name: guild.name, emoji: guild.emoji || '🛡️', motto: guild.motto || '', traits: guild.traits || [] } : null,
        hero,
        familiar,
        oath,
        virtue,
        topTrial,
        trialNotes,
        treasures,
        prodigyWins: crowns,
        stars,
        totalStars,
        honours: honours.slice(0, 6),
        allHonours: honours,
        teacherName: String(teacherName || '').trim(),
        schoolName: String(schoolName || '').trim(),
        dateLabel: `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
    };
}

function familiarSigil(typeId) {
    return { emberfang: '🐉', frostpaw: '🦊', thornback: '🐸', veilshade: '🦇', sparkling: '✨' }[typeId] || '🐾';
}

function formatNumber(n) {
    const v = Number(n) || 0;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

// A "?" (unmarkable) trial has no score: it never counts as a percent.
function defaultScorePercent(s) {
    if (s?.unmarkable === true) return null;
    if (s?.normalizedPercent != null && s.normalizedPercent !== '' && Number.isFinite(Number(s.normalizedPercent))) return Number(s.normalizedPercent);
    const max = Number(s?.maxScore), val = Number(s?.scoreNumeric);
    return max > 0 && Number.isFinite(val) ? (val / max) * 100 : null;
}

function defaultScoreLabel(s) {
    if (s?.unmarkable === true) return '?';
    if (s?.scoreQualitative) return String(s.scoreQualitative);
    const max = Number(s?.maxScore);
    return max > 0 && Number.isFinite(Number(s?.scoreNumeric)) ? `${s.scoreNumeric}/${max}` : '';
}

// ─── AI prompt ───────────────────────────────────────────────────────────────

const VOICE = {
    early: 'a very young child (ages 5-7). Use tiny words, one idea per sentence, warm and magical. Write 1-2 very short sentences (under 30 words in total).',
    junior: 'a young child (ages 7-9). Use very simple English, short sentences and a cheerful, magical tone. Write 2 short sentences (under 40 words in total).',
    mid: 'a pre-teen (ages 9-12). Use positive language that sounds cool and adventurous, never babyish. Write 2 brief sentences (under 45 words in total).',
    senior: 'a teenager (ages 12+). Use clear, sincere, inspiring language, never childish. Write 2 brief, powerful sentences (under 50 words in total).',
};

/** System + user prompt for the citation, built only from facts the certificate also prints. */
export function buildCertificatePrompt(model) {
    const firstName = model.name.split(/\s+/)[0] || model.name;
    const period = model.scope === 'monthly' ? `${model.thisMonth ? 'this month' : 'last month, now over'} (${model.periodLabel})` : `the whole school year${model.periodLabel ? ` (${model.periodLabel})` : ''}`;
    const system = `You write the citation on a fantasy-themed classroom achievement certificate in a world called "The Great Class Quest". The reader is ${VOICE[model.band]}
Speak directly to the student ("you"). Mention one or two of the real deeds you are given, and never invent achievements, numbers, grades or names. This page is praise that goes home: never mention a weakness, a low mark or anything still to improve, even if a teacher note does.
Plain text only: no markdown, no quotation marks around the text, no emoji, no greeting and no sign-off.`;

    const facts = [
        `Student: ${firstName} (full name ${model.name}).`,
        `Class: "${model.className}"${model.league ? ` in the ${model.league} league` : ''}.`,
        `Period: ${period}.`,
        `Stars earned in this period: ${model.stars}${model.scope === 'monthly' && model.totalStars ? ` (${model.totalStars} on their whole journey)` : ''}.`,
    ];
    if (model.virtue) facts.push(`Strongest virtue: ${model.virtue.label}.`);
    if (model.guild) facts.push(`Guild: ${model.guild.name}, motto "${model.guild.motto}", known for ${model.guild.traits.join(', ') || 'courage'}.`);
    if (model.hero) {
        facts.push(`Hero path: ${model.hero.className}${model.hero.level > 0 ? `, level ${model.hero.level}, title "${model.hero.title}"` : ', just beginning'}.`);
        if (model.hero.skills.length) facts.push(`Skills learned: ${model.hero.skills.map((s) => s.name).join(', ')}.`);
        if (model.hero.legend) facts.push(`Fulfilled the Legend Quest "${model.hero.legend.quest}" and became a ${model.hero.legend.name}.`);
    }
    if (model.familiar?.hatched) facts.push(`Companion creature: ${model.familiar.name}, a ${model.familiar.stage}.`);
    if (model.oath) facts.push(model.oath.text ? `Kept an Ember Oath (a personal promise): "${model.oath.text}".` : 'Kept a personal Ember Oath (keep its contents private).');
    if (model.prodigyWins > 0) facts.push(`Crowned Prodigy of the Month ${model.prodigyWins === 1 ? 'once' : `${model.prodigyWins} times`} this school year.`);
    if (model.topTrial) facts.push(`Best trial result: ${model.topTrial.label}${model.topTrial.title ? ` in "${model.topTrial.title}"` : ''}.`);
    if (model.trialNotes.length) facts.push(`Teacher notes: ${model.trialNotes.map((n) => `"${n}"`).join('; ')}.`);

    const user = `Write the certificate citation using these facts:\n${facts.map((f) => `- ${f}`).join('\n')}\nMake it feel like a proud moment from their adventure.`;
    return { system, user };
}

/**
 * A plain citation from the same facts, for a teacher who writes the words without the Oracle:
 * something true to start from, never a blank page.
 */
export function suggestCitation(model) {
    const young = model.band === 'early' || model.band === 'junior';
    const when = model.scope === 'monthly' ? `In ${MONTHS[model.month]}` : 'This year';
    const virtue = model.virtue && ['respect', 'teamwork', 'focus', 'creativity'].includes(model.virtue.key) ? model.virtue.label.toLowerCase() : '';
    const stars = model.stars > 0 ? `${formatNumber(model.stars)} ${model.stars === 1 ? 'star' : 'stars'}` : '';
    const lines = [];
    if (stars && virtue) lines.push(young ? `${when} you earned ${stars} and showed us wonderful ${virtue}.` : `${when} you earned ${stars}, and your ${virtue} stood out in every lesson.`);
    else if (stars) lines.push(`${when} you earned ${stars} with your own hard work.`);
    else lines.push(`${when} you were a true part of our quest.`);
    if (model.oath) lines.push(young ? 'You made a promise and you kept it!' : 'You made a promise and you kept it.');
    else if (model.topTrial) lines.push(young ? 'You did great work in your trials too!' : 'Your trial work showed how carefully you prepare.');
    lines.push(young ? 'We are so proud of you!' : 'Your class is stronger because you are in it.');
    return lines.join(' ');
}

/** Clean a model reply into one printable paragraph. */
export function cleanCitation(text, maxLength = 320) {
    let t = String(text || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/[*_#>`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    t = t.replace(/^["“'‘]+|["”'’]+$/g, '').trim();
    if (t.length > maxLength) {
        const cut = t.slice(0, maxLength);
        const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
        t = end > maxLength * 0.5 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
    }
    return t;
}

// ─── Markup ──────────────────────────────────────────────────────────────────

export { escapeHtml };

const MEDAL = (c, main, light) => `<svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true"><path d="M60 5l8.500 6.500 10.500-2.500 6 9 10.800 1 2.400 10.500 9.500 5-1.200 10.800 7.500 7.700-4.500 9.800 4.500 9.900-7.500 7.700 1.200 10.800-9.500 5-2.400 10.500-10.800 1-6 9-10.500-2.500L60 115l-8.500-6.500-10.500 2.500-6-9-10.800-1-2.400-10.500-9.500-5 1.200-10.800-7.500-7.700 4.500-9.900-4.500-9.800 7.500-7.700-1.200-10.800 9.500-5 2.400-10.500 10.800-1 6-9 10.500 2.500Z" fill="${mixHex(main, '#000000', 0.28)}"/><circle cx="60" cy="58.500" r="49" fill="${main}"/><path d="M60 9.500a49 49 0 0 0-49 49c0 6 1 11 3 16 6-30 34-48 72-56-7-6-16-9-26-9Z" fill="${light}" opacity=".55"/><circle cx="60" cy="60" r="38.500" fill="${mixHex(main, '#000000', 0.3)}"/><circle cx="60" cy="61.500" r="37.500" fill="${mixHex(main, '#ffffff', 0.1)}"/><circle cx="60" cy="60" r="38.500" fill="none" stroke="${c.goldLight}" stroke-width="2.200"/></svg>`;

const TAILS = (c) => `<svg viewBox="0 0 120 70" width="100%" height="100%" aria-hidden="true"><path d="M28 0h28l-8 68-15-13-16 9Z" fill="${c.primary}"/><path d="M28 0h12L26 60l-9 4Z" fill="#fff" opacity=".18"/><path d="M64 0h28l11 64-16-9-15 13Z" fill="${mixHex(c.primary, '#000000', 0.18)}"/></svg>`;

/** A silk banner on a gilt rod; the picture and the words lie on top of it. */
const SILK = (main, dark, light) => `<svg viewBox="0 0 150 210" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true"><path d="M12 9h126v170l-31.500 25L75 184l-31.500 20L12 179Z" fill="${dark}"/><path d="M12 6h126v170l-31.500 25L75 181l-31.500 20L12 176Z" fill="${main}"/><path d="M12 6h24v188.500L12 176Z" fill="${light}" opacity=".3"/><path d="M62 6h16l-3 175-16 10Z" fill="${light}" opacity=".16"/><path d="M116 6h22v170l-22 18Z" fill="#000" opacity=".16"/><path d="M12 170.500l31.500 25L75 175.500l31.500 20 31.500-25v5.500l-31.500 25L75 181l-31.500 20L12 176Z" fill="#e9b949"/><rect x="3" y="0" width="144" height="11" rx="5.500" fill="#a86f16"/><rect x="3" y="0" width="144" height="6" rx="3" fill="#ffe9a8"/><circle cx="5.500" cy="5.500" r="5.500" fill="#e9b949"/><circle cx="144.500" cy="5.500" r="5.500" fill="#e9b949"/></svg>`;

const FLOURISH = (c) => `<svg viewBox="0 0 420 20" width="420" height="20" aria-hidden="true"><path d="M8 10.500C80 7 130 9 188 10.500 130 12 80 14 8 10.500ZM412 10.500C340 7 290 9 232 10.500 290 12 340 14 412 10.500Z" fill="${c.gold}"/><path d="M210 1l3 6.500 7 .800-5.200 4.700 1.500 7-6.300-3.500-6.300 3.500 1.500-7-5.200-4.700 7-.800Z" fill="${c.gold}"/><path d="M210 1v15.500L203.700 20l1.500-7-5.200-4.700 7-.800Z" fill="${c.goldLight}"/></svg>`;

/** Which painted village stands at the head of the page: the month it honours, or June for a whole year. */
export function certificateScene(model) {
    return { month: model.scope === 'monthly' ? model.month : 5, light: 'day' };
}

/**
 * Inner markup of #certificate-template. Element ids are kept stable (cert-title, cert-student-name,
 * cert-text, cert-avatar, cert-guild-emblem, cert-teacher-name, cert-date, …) so
 * callers and the guidebook capture can still find them. `assets` carries resolved image URLs and,
 * as ready markup, the hero's own drawn companion (`familiarSvg`).
 */
export function renderCertificateInner(model, { citation = '', placeholder = '', assets = {} } = {}) {
    const c = model.palette;
    const e = escapeHtml;
    const hero = model.hero;
    const guild = model.guild;
    const citationHtml = citation
        ? e(citation)
        : `<span class="gcq-cert__placeholder">${e(placeholder || 'The words of praise go here.')}</span>`;

    const avatar = model.avatar
        ? `<img id="cert-avatar" data-cert-stamp="circle" src="${e(assets.avatar || model.avatar)}" alt="" loading="eager" decoding="sync" class="gcq-cert__avatar-img">`
        : `<img id="cert-avatar" src="" alt="" style="display:none"><span class="gcq-cert__avatar-initial">${e(model.initial)}</span>`;

    const emblem = guild && assets.guildEmblem
        ? `<img id="cert-guild-emblem" data-cert-stamp="contain" src="${e(assets.guildEmblem)}" alt="" loading="eager" decoding="sync" class="gcq-cert__emblem-img">`
        : `<img id="cert-guild-emblem" src="" alt="" style="display:none">${honourIconHtml(guild?.emoji || model.classLogo, 'gcq-cert__banner-icon')}`;

    const pillIds = { stars: 'cert-stars-pill', virtue: 'cert-virtue-pill', hero: 'cert-hero-pill' };
    const honours = model.honours.map((h) => `
        <div class="gcq-cert__honour"${pillIds[h.key] ? ` id="${pillIds[h.key]}"` : ''}>
            <span class="gcq-cert__honour-icon">${honourPicture(h, assets)}</span>
            <span class="gcq-cert__honour-text"><b class="gcq-cert__honour-value">${e(h.value)}</b><span class="gcq-cert__honour-label">${e(h.label)}</span></span>
        </div>`).join('');

    const lines = [];
    if (hero?.legend) lines.push(`<p id="cert-legend" class="gcq-cert__legend">${honourIconHtml('👑')}<span><b>${e(hero.legend.name)}</b>, who fulfilled the Legend Quest ${e(hero.legend.quest)}</span></p>`);
    if (hero?.skills?.length) lines.push(`<p class="gcq-cert__skills">Skills mastered: <b>${hero.skills.map((s) => e(s.name)).join(', ')}</b></p>`);

    const place = [model.className, model.league ? `${model.league} League` : ''].filter(Boolean);
    const heroColour = hero?.accent && /^#[0-9a-f]{6}$/i.test(hero.accent) ? mixHex(hero.accent, '#1c1917', 0.28) : '#33529b';
    const scene = assets.scene ? `<img class="gcq-cert__village" src="${e(assets.scene)}" alt="" loading="eager" decoding="sync">` : '';

    return `
        <div class="gcq-cert__gilt"><div class="gcq-cert__band"><div class="gcq-cert__bead"><div class="gcq-cert__paper">
            <header class="gcq-cert__sky">
                ${scene}
                <div class="gcq-cert__glow"></div>
                <h1 id="cert-title" class="gcq-cert__title">${e(model.title)}</h1>
            </header>
            <div class="gcq-cert__rail"></div>

            <div class="gcq-cert__banner gcq-cert__banner--guild" id="cert-guild-pill">
                ${SILK(c.primary, mixHex(c.primary, '#000000', 0.4), mixHex(c.primary, '#ffffff', 0.6))}
                <div class="gcq-cert__banner-in">${emblem}<b>${e(guild ? guild.name : model.className)}</b><span>${e(guild ? (guild.motto || 'Guild of the Quest') : 'Class of the Quest')}</span></div>
            </div>
            <div class="gcq-cert__banner gcq-cert__banner--hero">
                ${SILK(heroColour, mixHex(heroColour, '#000000', 0.4), mixHex(heroColour, '#ffffff', 0.6))}
                <div class="gcq-cert__banner-in">${honourIconHtml(hero ? hero.icon : '⭐', 'gcq-cert__banner-icon')}<b>${e(hero ? hero.title : 'Rising Hero')}</b><span>${e(hero ? `${hero.className}${hero.level > 0 ? `, level ${hero.level}` : ''}` : (model.league ? `${model.league} League` : 'Hero of the Quest'))}</span></div>
            </div>
            ${assets.familiarSvg ? `<div class="gcq-cert__familiar">${assets.familiarSvg}</div>` : ''}
            <div class="gcq-cert__portrait"><div class="gcq-cert__portrait-in">${avatar}</div></div>
            <p class="gcq-cert__period">${e(model.periodLabel)}</p>

            <section class="gcq-cert__main">
                <p class="gcq-cert__presented">${e(model.presentedTo)}</p>
                <p id="cert-student-name" class="gcq-cert__name">${e(model.name)}</p>
                <div class="gcq-cert__flourish">${FLOURISH(c)}</div>
                <div class="gcq-cert__words"><div id="cert-text" class="gcq-cert__citation">${citationHtml}</div></div>
            </section>

            <div id="cert-badges" class="gcq-cert__honours">${honours}</div>
            <div id="cert-flair-row" class="gcq-cert__lines">${lines.join('')}</div>

            <footer class="gcq-cert__foot">
                <div class="gcq-cert__sign">
                    <p id="cert-teacher-name" class="gcq-cert__sign-name">${e(model.teacherName)}</p>
                    <p class="gcq-cert__sign-label">Quest Master</p>
                </div>
                <div class="gcq-cert__seal">
                    <div class="gcq-cert__seal-tails">${TAILS(c)}</div>
                    <div class="gcq-cert__seal-wax">${MEDAL(c, '#d99a2b', '#fff0bd')}<span class="gcq-cert__seal-mark">${honourIconHtml(model.scope === 'monthly' ? '⭐' : '🏆')}</span></div>
                </div>
                <div class="gcq-cert__sign">
                    <p id="cert-date" class="gcq-cert__sign-name">${e(model.dateLabel)}</p>
                    <p class="gcq-cert__sign-label">Date of issue</p>
                </div>
            </footer>
            <p id="cert-meta" class="gcq-cert__meta">${honourIconHtml(model.classLogo, 'gcq-cert__logo')}<span id="cert-class-name">${e(place.join(' · '))}</span>${model.schoolName ? `<span data-school-name>${e(model.schoolName)}</span>` : ''}</p>
        </div></div></div></div>`;
}

/** The picture of one honour: a power's own icon, the hero's own companion, or the logo pack's drawing. */
export function honourPicture(h, assets = {}) {
    if (h.key === 'familiar' && assets.familiarSvg) return assets.familiarSvg;
    return powerIconHtml(h.power) || honourIconHtml(h.icon);
}

/** CSS custom properties that theme the certificate root. */
export function certificateStyleVars(model) {
    const c = model.palette;
    return `--cert-primary:${c.primary};--cert-secondary:${c.secondary};--cert-ink:${c.ink};--cert-wash:${c.wash};--cert-gold:${c.gold};--cert-gold-light:${c.goldLight};--cert-paper:${c.paper};--cert-paper-edge:${c.paperEdge};--cert-text:${c.text};`;
}

export const CERTIFICATE_WIDTH = 1123;
export const CERTIFICATE_HEIGHT = 794;
