// features/homeHouse/houseFacts.js: what the children of a class can talk about today, gathered from the app's own
// records. Never marks, never why somebody is away, never a teacher's note. The words: classTalk.mjs.
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { gatherClassHome } from '../homeFacts.js';
import { sealPresses } from '../homeChronicleContext.js';
import { describeQuestRoad } from '../homeQuestRoadCard.mjs';
import { isGrowthClass } from '../portalStoryCore.mjs';
import { getAwardLogMonthlyStarCredit, getAwardReasonLabel } from '../awardLogReasonMeta.js';
import { VIRTUES } from '../questRanksCore.mjs';
import { getGuildById } from '../guilds.js';
import { getSkyScene } from '../skyWeatherStage.js';
import { teacherPortraitOf } from '../teacherHero/teacherFace.mjs';

const POWERS = new Set(VIRTUES.map((v) => v.id)); const first = (name) => String(name || '').trim().split(/\s+/)[0] || 'Hero';
const daysTo = (stamp, now) => { const m = /(\d{2})-(\d{2})$/.exec(String(stamp || '')); if (!m) return -1; const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12); let at = new Date(now.getFullYear(), m[1] - 1, m[2], 12); if (at < start) at = new Date(now.getFullYear() + 1, m[1] - 1, m[2], 12); return Math.round((at - start) / 86400000); };
const daysUntil = (day, now) => { const at = day?.toDate ? day.toDate() : new Date(day); return Number.isNaN(at.getTime()) ? null : Math.round((Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000); };
const plain = (text) => String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** The teacher's own figure, when this is their class and they have made one: it looks in on the children. */
function figureOf(cls) {
    const own = state.get('teacherHero'); const mine = own?.look && cls.createdBy?.uid && cls.createdBy.uid === state.get('currentUserId'); return mine ? { gm: true, look: own.look } : null;
}

export function gatherHouseFacts(classId, now = new Date()) {
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === classId); if (!cls) return null;
    const home = gatherClassHome(cls, { now }); const today = utils.getTodayDateString(); const gentle = isGrowthClass(cls); const scores = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s]));
    const logs = (state.get('allAwardLogs') || []).filter((l) => l.classId === classId && l.date === today); const page = home.log; const crowned = page?.date === today ? page.heroStudentId || home.students.find((s) => s.name === page.hero)?.id : ''; const month = now.toISOString().slice(0, 7);
    const seals = new Map(); sealPresses(home.students, [...scores.values()]).filter((p) => now - p.at < 8 * 86400000).sort((a, b) => a.at - b.at).forEach((p) => seals.set(p.studentId, p.seal.name || p.seal.title || ''));
    const most = Math.max(0, ...home.heroes.map((h) => Number(h.monthlyStars) || 0));
    const kids = home.heroes.map((h) => {
        const s = home.students.find((o) => o.id === h.id); const score = scores.get(h.id) || {}; const own = logs.filter((l) => l.studentId === h.id); const pet = score.familiar;
        return {
            id: h.id, name: h.name, first: first(h.name), avatar: h.avatar || '', away: home.absentIds.has(h.id), stars: Number(h.monthlyStars) || 0, gentle, lead: !gentle && most > 0 && Number(h.monthlyStars) === most, hero: Boolean(crowned) && crowned === h.id,
            starsToday: own.reduce((sum, l) => sum + getAwardLogMonthlyStarCredit(l), 0), reason: own.map((l) => l.reason).filter((r) => POWERS.has(r)).map((r) => getAwardReasonLabel(r))[0] || '',
            level: Number(score.heroLevel) || 0, calling: s?.heroClass || '', levelUp: Boolean(h.pendingSkillChoice), gold: Math.floor(Number(score.gold) || 0), guild: s?.guildId || '',
            pet: pet?.state === 'alive' ? String(pet.name || '').trim() : '', egg: pet?.state === 'egg', birthday: daysTo(s?.birthday, now), seal: seals.get(h.id) || '', boon: cls.teacherBoons?.[month]?.studentId === h.id
        };
    });
    const road = describeQuestRoad(home.road); const scene = getSkyScene() || {}; const tone = scene.tone || ''; const story = state.get('currentStoryData')?.[classId];
    const guilds = [...new Set(kids.filter((k) => !k.away).map((k) => k.guild))].map((g) => getGuildById(g)?.name).filter(Boolean); const bounty = (state.get('allQuestBounties') || []).find((b) => b.classId === classId && b.status === 'active');
    return {
        id: classId, name: cls.name, logo: cls.logo || '📚', teacher: cls.createdBy?.name || '', portrait: teacherPortraitOf(cls), figure: figureOf(cls), gentle, hour: now.getHours(), night: ['twilight', 'night'].includes(scene.light), sky: { rain: 'rain', storm: 'storm', ice: 'snow', snow: 'snow', fog: 'fog', fair: scene.condition === 'clear' ? 'clear' : '' }[tone] || '',
        lesson: home.lessons[0]?.status === 'past' ? 'past' : home.lessons[0]?.next ? 'soon' : home.lessons[0]?.status || '', starsToday: Math.round(kids.reduce((n, k) => n + k.starsToday, 0)), kids,
        homework: plain(home.homework?.text), test: (() => { const at = home.test && (home.test.startAt || home.test.scheduledDate); const n = at ? daysUntil(at, now) : null; return n !== null && n >= 0 && n < 9 ? { inDays: n } : null; })(),
        diary: page?.title ? { title: plain(page.title) } : null, road: { through: Boolean(home.road.portal?.completed), next: road.next ? road.next.label.replace(/^The /, 'the ') : road.done ? '' : 'the Crystal Portal', left: road.toGo },
        soon: home.soon.filter((s) => s.inDays >= 0 && s.inDays < 15 && !/^(🎂|🎈|📜)$/.test(s.icon)).map((s) => ({ title: plain(s.title), inDays: s.inDays })), bounty: plain(bounty?.title), word: plain(story?.currentWord), quiz: Boolean(document.querySelector(`#weather-card-footer[data-quiz-class="${CSS.escape(classId)}"] > *`)), guilds
    };
}
