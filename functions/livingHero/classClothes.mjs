// functions/livingHero/classClothes.mjs: a hero with a Hero Class wears the clothes of that class, and every level
// makes them grander: bronze first, then silver, then gold. The child's own clothes stay in the recipe underneath, so
// nothing is lost if the class goes. Face, hair, coat, world, magic and voice are always the child's. Pure; the
// browser and the server read the same table.

const METAL = ['#cd8f55', '#cd8f55', '#d5deec', '#d5deec', '#ffd055', '#ffd055'];
/** first: the clothes of a beginner; then: from step 2. tool: in the hand from step 1. cape: step 3 and 4; great: step 5. */
const CLASS = {
    guardian: { name: 'Guardian', levels: 5, a: '#2f9e57', b: '#1f5f43', first: 'ranger', then: 'armour', tool: 'shield', cape: 'cape', great: 'royal_cape', aura: 'leaves' },
    sage: { name: 'Sage', levels: 5, a: '#8a45dc', b: '#4b2f9e', first: 'robe', then: 'starcoat', tool: 'staff', cape: 'cape', great: 'starmoth', aura: 'moon' },
    paladin: { name: 'Paladin', levels: 5, a: '#3568dc', b: '#eef3ff', first: 'tunic', then: 'armour', tool: 'sword', cape: 'cape', great: 'seraph', aura: 'sun' },
    artificer: { name: 'Artificer', levels: 5, a: '#d9822b', b: '#5a4338', first: 'dungarees', then: 'trench', tool: 'hammer', cape: 'backpack', great: 'gears', aura: 'spell' },
    scholar: { name: 'Scholar', levels: 3, a: '#1593b5', b: '#1d4f7a', first: 'doublet', then: 'robe', tool: 'book', cape: 'cape', great: 'feathers', aura: 'stars' },
    vanguard: { name: 'Vanguard', levels: 5, a: '#149a8b', b: '#c8433c', first: 'gi', then: 'samurai', tool: 'rapier', cape: 'cape', great: 'firebird', aura: 'flame' },
    nomad: { name: 'Nomad', levels: 3, a: '#7a4be0', b: '#d9a45c', first: 'explorer', then: 'leafcloak', tool: 'compass', cape: 'backpack', great: 'swallowtail', aura: 'galaxy' },
    patron: { name: 'Patron', levels: 3, a: '#e0315f', b: '#ffd3de', first: 'toga', then: 'doublet', tool: 'sceptre', cape: 'royal_cape', great: 'petal', aura: 'hearts' }
};
export const CALLINGS = Object.keys(CLASS);
const byName = Object.fromEntries(CALLINGS.map((id) => [CLASS[id].name, id])); byName.Weaver = 'vanguard';
/** The class of a student as the recipe writes it; '' while there is none. */
export const callingOf = (heroClass) => byName[String(heroClass || '').trim()] || '';
export const callingName = (id) => CLASS[id]?.name || '';
export const callingLevels = (id) => CLASS[id]?.levels || 0;
export const callingColour = (id) => CLASS[id]?.a || '#7c3aed';
/** Six steps of clothes, 0 to 5. A class with three levels takes bigger strides and ends just as grand. */
export function stepOf(id, level) { const max = callingLevels(id); const n = Math.max(0, Math.min(max, Math.floor(Number(level) || 0))); return max === 3 ? [0, 1, 3, 5][n] : n; }
/** What a class gives at a step. */
export function classClothes(id, step) {
    const c = CLASS[id]; if (!c) return null; const metal = METAL[step]; const wear = [c.a, c.b, metal];
    return {
        outfit: step >= 2 ? c.then : c.first, wear, charm: step === 0 ? id : '', charmWear: [c.a, c.b, metal], regalia: step ? `${id}_${step >= 4 ? 3 : step >= 2 ? 2 : 1}` : '', crest: step >= 4 ? id : '',
        prop: step >= 1 ? c.tool : '', propWear: [c.a, metal, c.b], back: step >= 5 ? c.great : step >= 3 ? c.cape : '', backWear: step >= 5 ? [c.a, metal, c.b] : [c.a, c.b, metal], aura: step >= 5 ? c.aura : ''
    };
}
/** Does the hero wear the clothes of their class? A child may also choose clothes of their own (`dress: 'own'`). */
export const inClassClothes = (hero) => Boolean(hero.calling && hero.dress !== 'own');
/** The step of the class clothes the hero wears: the newest, or an earlier one the child likes better. */
export const wornStep = (hero) => (Number.isInteger(hero.dress) ? hero.dress : hero.step || 0);
/** What the class gives this hero now; null in clothes of their own. */
export const classGives = (hero) => (inClassClothes(hero) ? classClothes(hero.calling, wornStep(hero)) : null);
/** The hero as they are seen: in the clothes of their class if they have one. `mine` lists what the child wears of their own instead. */
export function dressed(hero) {
    const c = classGives(hero); if (!c) return hero; const mine = hero.mine || []; const out = { ...hero, wear: c.wear, regalia: c.regalia, regaliaWear: c.wear };
    if (hero.outfit !== 'seashell') { out.outfit = c.outfit; delete out.pattern; delete out.patternColour; delete out.bare; }
    if (c.charm) { out.charm = c.charm; out.charmWear = c.charmWear; } else { delete out.charm; delete out.mantle; }
    for (const key of ['prop', 'back']) if (c[key] && !mine.includes(key)) { out[key] = c[key]; out[`${key}Wear`] = c[`${key}Wear`]; }
    if (c.crest && !mine.includes('hat')) { delete out.hat; out.crest = c.crest; } if (c.aura && hero.aura === 'none' && !mine.includes('aura')) out.aura = c.aura; return out;
}
const HOUSES = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
/**
 * The recipe with the guild, class and level the school's records give the student now. These never come from a child's
 * choices: a guild's cloth, sign and hall are worn only by its own members, a class medal only by that class.
 * The same object comes back when nothing changed.
 */
export function withStanding(hero, { heroClass = '', heroLevel = 0, guildId = '' } = {}) {
    if (!hero) return hero; const next = { ...hero }; const calling = callingOf(heroClass); const step = stepOf(calling, heroLevel); const house = HOUSES.includes(guildId) ? guildId : '';
    if (calling) { next.calling = calling; if (step) next.step = step; else delete next.step;
        // A new level is worn at once; clothes of the child's own stay on.
        if (Number.isInteger(next.dress) && (step !== (hero.step || 0) || calling !== hero.calling || next.dress >= step)) delete next.dress;
    } else { delete next.calling; delete next.step; delete next.mine; delete next.dress; }
    if (house) next.house = house; else { delete next.house; delete next.badge; }
    if (next.mantle && next.mantle !== house) { delete next.mantle; delete next.mantleWear; if (house) next.mantle = house; }
    if ((HOUSES.includes(next.charm) && next.charm !== house) || (CALLINGS.includes(next.charm) && next.charm !== calling)) { delete next.charm; delete next.charmWear; }
    if (next.scene === 'hall' && !house) next.scene = 'castle';
    const keys = new Set([...Object.keys(hero), ...Object.keys(next)]); return [...keys].every((k) => hero[k] === next[k]) ? hero : next;
}
