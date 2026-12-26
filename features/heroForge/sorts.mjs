// features/heroForge/sorts.mjs: how the Hero Maker is sorted, so that a child never faces a wall of cards. Pure data.
// GROUPS: tabs that belong together share one tab, and the shelf asks which of them. SORTS: a long list has a few plain
// kinds. Everything that is not for sale has its place here (tests/living-hero-slate.test.mjs); what a child bought in the
// Mystic Market has a kind of its own.
import { PRESET_GROUPS, PRESETS } from '../../functions/livingHero/catalogue.mjs';
import { HOLDER_IDS } from '../../functions/livingHero/treasures.mjs';

export const GROUPS = [
    { name: 'Ears and tail', icon: 'trait', tabs: ['trait', 'mane', 'tail'] }, { name: 'Eyes', icon: 'eyes', tabs: ['eyes', 'led', 'iris', 'lash', 'brow'] },
    { name: 'Wings and capes', icon: 'wings', tabs: ['wings', 'back'] }, { name: 'Treasures', icon: 'treasures', tabs: ['relic', ...HOLDER_IDS] }
];
export const groupOf = (tab) => GROUPS.find((g) => g.tabs.includes(tab)) || null;

const SKY = ['Sky', 'star sun moon planet comet bolt snowflake']; const NATURE = ['Nature', 'daisy leaf clover berry butterfly paw shell'];
const LISTS = {
    kind: [['People', 'human elf goblin'], ['Animals', 'fox cat dog panda lion bunny horse hedgehog otter squirrel owl penguin dolphin bug'], ['Amazing creatures', 'yeti unicorn dino dragon phoenix griffin alien ghost robot']],
    tail: [['Animals', 'fox cat dog bun lion squirrel otter horse'], ['Amazing', 'dragon dino phoenix twin ringed peacock flame crystal leaf comet plug']],
    hair: [['Short', 'tousled parted quiff spikes mohawk bob pixie swoop side_shave'], ['Long', 'long wavy ponytail pigtails bubble_pony half_bun moon_fringe victory scarf'], ['Curls', 'curls coils afro puffs locs pineapple twists ringlets'], ['Buns and braids', 'braids bun space_buns crown_braid topknot cornrows box_braids side_braid']],
    mood: [['Happy', 'happy excited laughing kind cheeky silly'], ['Strong', 'brave proud curious grumpy'], ['Quiet', 'calm thoughtful shy sleepy surprised touched']],
    mouth: [['Smiles', 'smile small smirk grin beam laugh'], ['Funny', 'gap cat tongue fang whistle'], ['Quiet', 'line pout wobble wow']],
    relic: [['Magic things', 'leg_hourglass leg_mirror leg_clarity leg_luck leg_catalyst leg_protagonist leg_quill leg_pathfinder'], ['Prizes and gifts', 'leg_gilded leg_bulwark leg_glory_banner leg_glory_chalice leg_glory_crown leg_banner leg_aurum leg_aurum_silver leg_kindness leg_compassion']],
    cheek: [['Soft', 'rosy freckles heart note stripes warrior'], SKY, NATURE], charm: [SKY, ['Nature and hearts', `${NATURE[1]} heart note`]],
    outfit: [['Everyday', 'casual dungarees hoodie parka tunic'], ['Fairy tale', 'robe witch petals gown doublet ranger toga seashell starcoat frostgown leafcloak'], ['Brave', 'armour viking ninja pirate suit samurai musketeer gi'], ['Dream jobs', 'space explorer trench lab chef football rocker tutu ringmaster sailor']],
    hat: [['Everyday', 'bow beret cap beanie headphones party santa sunhat nightcap earmuffs'], ['Fairy tale', 'wizard witch gnome crown tiara flowers laurel halo ranger pumpkin acorn lantern_horn snowcrown'], ['Brave', 'helm horned pirate kabuto plume spartan'], ['Dream jobs', 'safari deerstalker sailor toque scholar bubble tophat']],
    prop: [['Magic', 'staff wand potion crystal book lantern snowglobe sceptre quill flask broom'], ['Brave', 'sword shield hammer trident torch rapier'], ['Music and sport', 'guitar microphone drum ball_foot ball_basket trophy'], ['Tools', 'compass telescope magnifier paintbrush spoon'], ['Treats and gifts', 'flower apple cookie gift balloon fan lollipop']],
    wings: [['Fairy', 'fairy butterfly swallowtail starmoth dewglass petal'], ['Bird', 'feathers seraph raven firebird'], ['Dragon', 'dragon nightsail fire ice gears']],
    magic: [['Sky', 'stars planets comets rainbow snow bolts moons'], ['Nature', 'fireflies butterflies petals leaves feathers bubbles embers clovers'], ['Fun', 'hearts notes letters gems']],
    power: [['Light and fire', 'starburst fire rainbow sparks phoenix roar thunder'], ['Gentle and funny', 'vanish blizzard splash hearts bloom leafwhirl song butterflies confetti']],
    scene: [['Outdoors', 'meadow dawn night snow forest beach autumn'], ['Wonders', 'sea fire castle space candy rainbow crystal hall']]
};
export const SORTS = { ready: PRESET_GROUPS.map(([id, name]) => ({ id, name, has: new Set(PRESETS.filter((p) => p.group === id).map((p) => p.id)) })), ...Object.fromEntries(Object.entries(LISTS).map(([tab, list]) => [tab, list.map(([name, has], i) => ({ id: `${tab}-${i}`, name, has: new Set(has.split(' ')) }))])) };
export const MARKET = { id: 'market', name: 'Mystic Market' };
/** Where a card belongs: the id of its kind, or '' for what is on every page ("Nothing", a thing of the class). */
export const sortOf = (tab, x) => (x.none || !x.id || x.id === 'class' || x.id === 'none' ? '' : x.sold ? MARKET.id : SORTS[tab]?.find((s) => s.has.has(x.id))?.id || '');
