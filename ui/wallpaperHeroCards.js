// /ui/wallpaperHeroCards.js — Projector Mode (The Director): cards for the class's Living Heroes.
// Every hero the children made can step onto the wall: say hello, hide in the shadows for a guessing
// game, be described in English, show their great moment, or stand together for the class picture.
// Only children who have a Living Hero are asked; with none, the Director deals something else.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { hasLivingHero } from '../features/heroForge/heroFacts.mjs';
import { escapeCardText as esc } from './wallpaperDeck.mjs';

export const HERO_CARD_TYPES = Object.freeze(['hero_hello', 'hero_shadow', 'hero_describe', 'hero_power', 'hero_line_up']);
export const getHeroCardDeck = (classId) => (classId ? [...HERO_CARD_TYPES] : []);

const firstName = (student) => String(student?.name || 'Hero').trim().split(/\s+/)[0];
const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const any = (list) => list[Math.floor(Math.random() * list.length)];

/** The heroes of a class who are here today and have a figure. */
function heroesHere(classId) {
    const today = utils.getTodayDateString();
    const away = new Set((state.get('allAttendanceRecords') || []).filter((r) => r.classId === classId && r.date === today).map((r) => r.studentId));
    return (state.get('allStudents') || []).filter((s) => s.classId === classId && !away.has(s.id) && hasLivingHero(s));
}

/** Each hero has a turn before anyone comes back. */
const seen = [];
function nextHero(classId) {
    const heroes = heroesHere(classId);
    if (!heroes.length) return null;
    const hero = shuffled(heroes).sort((a, b) => seen.indexOf(a.id) - seen.indexOf(b.id))[0];
    if (seen.includes(hero.id)) seen.splice(seen.indexOf(hero.id), 1);
    seen.push(hero.id);
    return hero;
}

const recipeAndNames = async (id) => {
    const [{ heroNow }, names] = await Promise.all([import('../features/heroForge/heroClothes.js'), import('../features/heroArt/catalogue.mjs')]);
    return [heroNow(id), names];
};
const aOrAn = (word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const youngOf = (questLevel) => (questLevel ? utils.getAgeTierForLeague(questLevel) : 'mid') === 'junior';

const HELLOS = {
    young: ['What is your favourite colour?', 'What is your favourite animal?', 'Do you like pizza?', 'Can you swim?', 'What do you like to play?'],
    older: ['What made you smile this week?', 'Where would you travel with one wish?', 'What are you good at?', 'What is the best thing you have eaten this month?', 'Which superpower would you choose, and why?']
};

function helloCard(classId, questLevel) {
    const hero = nextHero(classId);
    if (!hero) return null;
    return {
        title: `Hello, ${firstName(hero)}!`,
        cast: [{ id: hero.id }],
        html: `<p class="sc-sub">Let’s all ask ${esc(firstName(hero))}:</p>
            <p class="sc-big sc-big--sm">“${esc(any(HELLOS[youngOf(questLevel) ? 'young' : 'older']))}”</p>`
    };
}

function shadowCard(classId) {
    if (heroesHere(classId).length < 3) return null;
    const hero = nextHero(classId);
    return {
        title: 'Who is hiding here?',
        cast: [{ id: hero.id }],
        shadow: true,
        html: `<p class="sc-big sc-big--sm">Look at the shape. Whose hero is it?</p>
            <p class="sc-sub">“I think it’s… because…”</p>
            <div class="wallpaper-card-answer-blur sc-reveal"><p class="sc-answer">It’s ${esc(firstName(hero))}!</p></div>`,
        timedBlurAnswer: true
    };
}

async function describeCard(classId, questLevel) {
    const hero = nextHero(classId);
    if (!hero) return null;
    const [look, { KINDS, HATS, PROPS }] = await recipeAndNames(hero.id);
    if (!look) return null;
    const hat = HATS[look.hat]?.name.toLowerCase();
    const prop = PROPS[look.prop]?.name.toLowerCase();
    const kind = KINDS[look.kind]?.name.toLowerCase();
    const asks = ['What colours can you see?', kind === 'human' ? 'How does the hero feel?' : 'What is this hero?', prop ? 'What is the hero holding?' : 'What is the hero wearing?'];
    const model = [kind && kind !== 'human' ? `This is ${aOrAn(kind)}.` : '', hat ? `The hero has got ${aOrAn(hat)}.` : '', prop ? `The hero is holding ${aOrAn(prop)}.` : ''].filter(Boolean).slice(0, 2).join(' ');
    return {
        title: `Describe ${firstName(hero)}’s hero`,
        cast: [{ id: hero.id }],
        html: `<ul class="sc-lines">${asks.map((ask) => `<li>${ask}</li>`).join('')}</ul>
            ${model ? `<div class="wallpaper-card-answer-blur sc-reveal"><small>${youngOf(questLevel) ? 'We can say' : 'For example'}</small><p class="sc-answer sc-answer--sm">${esc(model)}</p></div>` : ''}`,
        timedBlurAnswer: Boolean(model)
    };
}

async function powerCard(classId) {
    const hero = nextHero(classId);
    if (!hero) return null;
    const [look, { POWERS }] = await recipeAndNames(hero.id);
    const power = POWERS[look?.power];
    if (!power) return null;
    return {
        title: `${firstName(hero)}’s great moment`,
        cast: [{ id: hero.id }],
        html: `<p class="sc-big">${esc(power.name)}!</p>
            <p class="sc-text">If you had a power for one day, what would you do?</p>
            <p class="sc-sub">“I would…”</p>`
    };
}

function lineUpCard(classId) {
    const heroes = shuffled(heroesHere(classId));
    if (heroes.length < 3) return null;
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
    const shown = heroes.slice(0, 8);
    return {
        title: 'Heroes, together!',
        cast: shown.map((s) => ({ id: s.id })),
        html: `<p class="sc-big">${esc(cls?.name || 'Our class')}</p>
            <p class="sc-text">${shown.map((s) => `<span class="sc-name">${esc(firstName(s))}</span>`).join(' ')}</p>`
    };
}

/** Builds one card of the Living Heroes (may be async), or null. */
export async function hydrateHeroCard(type, classId, questLevel) {
    if (!classId) return null;
    switch (type) {
        case 'hero_hello': return helloCard(classId, questLevel);
        case 'hero_shadow': return shadowCard(classId);
        case 'hero_describe': return describeCard(classId, questLevel);
        case 'hero_power': return powerCard(classId);
        case 'hero_line_up': return lineUpCard(classId);
        default: return null;
    }
}
