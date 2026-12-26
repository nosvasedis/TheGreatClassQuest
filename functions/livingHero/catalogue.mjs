// functions/livingHero/catalogue.mjs: everything a Living Hero can be made of, and the 46 ready heroes.
// Pure data, shared by the Forge, the painter, the tests and the workshop (tools/hero-forge). A saved hero
// stores these ids, so never rename or reuse one; retire it by leaving it here with `retired: true`.

/**
 * What each kind of hero is built from. ears: behind the head; crest: in front of it; tail; how it speaks and looks.
 * wings: a kind that is born with wings; they belong to its body, not to its clothes ('none': its arms are its wings).
 * wingTint: which colour of the coat each part of its own wings takes.
 */
import { CALLINGS, callingColour, callingName, classClothes } from './classClothes.mjs';

export const KINDS = {
    human: { name: 'Human', head: 'human_round', group: 'people', mouth: 'human', hair: true },
    elf: { name: 'Elf', head: 'human_elf', group: 'people', mouth: 'human', hair: true },
    goblin: { name: 'Goblin', head: 'human_goblin', group: 'people', mouth: 'human', hair: true },
    fox: { name: 'Fox', ears: 'fox', tail: 'fox', mouth: 'fox', group: 'animals' },
    cat: { name: 'Cat', ears: 'cat', tail: 'cat', mouth: 'cat', group: 'animals' },
    dog: { name: 'Dog', crest: 'dog', tail: 'dog', mouth: 'dog', group: 'animals' },
    panda: { name: 'Panda', darkBody: true, ears: 'panda', tail: 'bun', mouth: 'panda', group: 'animals' },
    lion: { name: 'Lion', ears: 'lion', crest: 'lionear', tail: 'lion', mouth: 'lion', group: 'animals' },
    bunny: { name: 'Bunny', ears: 'bunny', tail: 'bun', mouth: 'bunny', group: 'animals' },
    yeti: { name: 'Yeti', ears: 'yeti', mouth: 'yeti', group: 'legends' },
    horse: { name: 'Horse', mane: true, ears: 'horse', tail: 'horse', mouth: 'horse', group: 'animals' },
    unicorn: { name: 'Unicorn', head: 'horse', ears: 'horse', horn: true, tail: 'horse', mouth: 'horse', group: 'legends', mane: true },
    dino: { name: 'Dinosaur', ears: 'dino', tail: 'dino', mouth: 'dino', skin: 'scales', group: 'legends' },
    dragon: { name: 'Dragon', ears: 'dragon', tail: 'dragon', mouth: 'dragon', skin: 'scales', wings: 'dragon', group: 'legends' },
    hedgehog: { name: 'Hedgehog', ears: 'hedgehog', crest: 'hogear', mouth: 'hedgehog', group: 'animals' },
    otter: { name: 'Otter', ears: 'otter', tail: 'otter', mouth: 'otter', group: 'animals' },
    squirrel: { name: 'Squirrel', ears: 'squirrel', tail: 'squirrel', mouth: 'squirrel', group: 'animals' },
    owl: { name: 'Owl', crest: 'owl', mouth: 'beak', skin: 'plumage', wings: 'none', group: 'animals' },
    penguin: { name: 'Penguin', mouth: 'beak', skin: 'plumage', group: 'animals' },
    phoenix: { name: 'Phoenix', ears: 'phoenix', tail: 'phoenix', mouth: 'beak_hook', skin: 'plumage', wings: 'feathers', group: 'legends' },
    griffin: { name: 'Griffin', ears: 'griffin', tail: 'lion', mouth: 'beak_hook', wings: 'feathers', wingTint: [1, 2, 0], group: 'legends' },
    dolphin: { name: 'Dolphin', ears: 'dolphin', mouth: 'dolphin', skin: 'dolphin', group: 'animals' },
    bug: { name: 'Butterfly', ears: 'bug', mouth: 'human', wings: 'butterfly', wingTint: [2, 0, 1], group: 'animals' },
    alien: { name: 'Alien', ears: 'alien', mouth: 'human', skin: 'scales', group: 'legends' },
    ghost: { name: 'Ghost', mouth: 'human', skin: 'wisp', group: 'legends' },
    robot: { name: 'Robot', ears: 'robot', mouth: 'robot', eyes: 'led', skin: 'chassis', group: 'legends' }
};

const named = (list) => Object.fromEntries(list.map(([id, name, more]) => [id, { name, ...more }]));
export const OUTFITS = named([
    ['casual', 'Everyday clothes', { wear: ['#4fa3e0', '#3f5fae', '#ffd257'] }],
    ['robe', 'Wizard robe'], ['witch', 'Moon dress'], ['petals', 'Petal dress'], ['gown', 'Royal gown'], ['tutu', 'Ballet dress'], ['doublet', 'Royal coat'],
    ['armour', 'Bright armour'], ['viking', 'Viking mail'], ['ranger', 'Forest leaves'], ['tunic', 'Village tunic'], ['ninja', 'Ninja suit'], ['pirate', 'Pirate coat'],
    ['suit', 'Super suit'], ['space', 'Space suit'], ['explorer', 'Explorer jacket'], ['trench', 'Long coat'], ['lab', 'Lab coat'], ['chef', 'Kitchen whites'],
    ['football', 'Football kit'], ['rocker', 'Rock jacket'], ['hoodie', 'Star hoodie'], ['seashell', 'Mermaid tail'],
    ['dungarees', 'Dungarees'], ['parka', 'Snow parka', { season: 'winter' }], ['samurai', 'Samurai armour'], ['musketeer', 'Musketeer coat'], ['toga', 'Ancient toga'], ['gi', 'Karate suit'], ['ringmaster', 'Show tailcoat'],
    ['sailor', 'Sailor suit', { season: 'summer' }], ['starcoat', 'Star keeper coat'], ['frostgown', 'Frost gown', { season: 'winter' }], ['leafcloak', 'Leaf cloak', { season: 'autumn' }],
    ['own', 'Their own coat'], ['scales', 'Their own skin', { own: true }], ['plumage', 'Their own feathers', { own: true }], ['dolphin', 'Their own tail', { own: true }], ['wisp', 'Their own mist', { own: true }], ['chassis', 'Their own metal', { own: true }],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['academy', 'Academy uniform', { sold: 'september', wear: ['#2f4a86', '#dc4540', '#a6abb8'] }],
    ['harvestknit', 'Harvest cardigan', { sold: 'october', wear: ['#d9772e', '#7a4a2c', '#a8432c'] }],
    ['raincoat', 'Storm raincoat', { sold: 'november', wear: ['#ffc928', '#2f7fc4', '#3f5a86'] }],
    ['nordic', 'Fireside jumper', { sold: 'december', wear: ['#c23540', '#fff6ea', '#2f4a6a'] }],
    ['crystalmail', 'Crystal armour', { sold: 'january', wear: ['#9fdcff', '#5f7fd6', '#e8f8ff'] }],
    ['blossomrobe', 'Blossom robe', { sold: 'february', wear: ['#f7bfd2', '#b8436f', '#fff4f7'] }],
    ['aviator', 'Pilot jacket', { sold: 'march', wear: ['#8f5a34', '#e6d3ae', '#c8342f'] }],
    ['beesuit', 'Bumblebee suit', { sold: 'april', wear: ['#ffc62e', '#3a2f33', '#ffffff'] }],
    ['hoplite', 'Olympus armour', { sold: 'may', wear: ['#e0a24a', '#c8342f', '#2f7fc4'] }],
    ['beach', 'Beach day', { sold: 'june', wear: ['#ff7a5c', '#2a9ad0', '#fff6e0'] }],
    ['pumpkinsuit', 'Pumpkin suit', { sold: 'halloween', wear: ['#f0801e', '#4f8a3a', '#ffe27a'] }],
    ['elfsuit', "Santa's helper", { sold: 'christmas', wear: ['#2f9a4c', '#d23440', '#fff6ea'] }],
    ['midnight', 'Midnight tailcoat', { sold: 'newyear', wear: ['#2f2f78', '#f3cf6a', '#d5deec'] }],
    ['jester', 'Jester suit', { sold: 'carnival', wear: ['#8a45c8', '#ffc42e', '#e0407a'] }],
    ['springwaistcoat', 'Easter waistcoat', { sold: 'easter', wear: ['#a8d66a', '#7a5fd0', '#5a8fd0'] }],
    ['meadowcoat', 'Meadow coat', { sold: 'mayday', wear: ['#6fae4e', '#4a7038', '#e0403c'] }],
    ['graduate', 'Graduation gown', { sold: 'endofyear', wear: ['#2f3f8f', '#ffc93f', '#fff4e0'] }]
]);
/** Outfits made of the hero's own body: they wear the coat's colours. */
export const BARE = new Set(['own', 'scales', 'plumage', 'dolphin', 'wisp', 'chassis']);
/** Hats. `rim` is how high the hat sits on the head; hair above it is tucked away. No rim: the hair stays free. */
export const HATS = named([
    ['wizard', 'Wizard hat', { rim: 0.3 }], ['witch', 'Witch hat', { rim: 0.3 }], ['gnome', 'Gnome hat', { rim: 0.2 }], ['helm', 'Knight helmet', { rim: 0.25 }], ['horned', 'Viking helmet', { rim: 0.27 }],
    ['crown', 'Crown'], ['tiara', 'Tiara'], ['flowers', 'Flower crown'], ['laurel', 'Laurel wreath'], ['bow', 'Big bow'], ['halo', 'Halo'],
    ['ranger', 'Feather hat', { rim: 0.32 }], ['pirate', 'Pirate hat', { rim: 0.34 }], ['safari', 'Explorer hat', { rim: 0.32 }], ['deerstalker', 'Detective hat', { rim: 0.3 }], ['sailor', 'Captain cap', { rim: 0.3 }],
    ['toque', 'Chef hat', { rim: 0.32 }], ['beret', 'Beret', { rim: 0.32 }], ['scholar', 'Scholar cap', { rim: 0.28 }], ['cap', 'Star cap', { rim: 0.3 }], ['beanie', 'Bobble hat', { rim: 0.28 }],
    ['headphones', 'Headphones'], ['bubble', 'Space bubble'], ['party', 'Party hat'], ['pumpkin', 'Pumpkin hat', { rim: 0.34, season: 'autumn' }], ['santa', 'Winter hat', { rim: 0.2, season: 'winter' }],
    ['sunhat', 'Sun hat', { rim: 0.3, season: 'summer', wear: ['#f6d98a', '#e0609a', '#dc4540'] }], ['nightcap', 'Sleepy cap', { rim: 0.3, wear: ['#6f8fe0', '#f7efe2', '#ffd257'] }], ['kabuto', 'Samurai helmet', { rim: 0.26, wear: ['#33303f', '#a8323a', '#f0b429'] }], ['plume', 'Musketeer hat', { rim: 0.32, wear: ['#2f4a86', '#f0b429', '#f7efe2'] }], ['tophat', 'Top hat', { rim: 0.32, wear: ['#33303f', '#dc4540', '#f0b429'] }],
    ['acorn', 'Acorn cap', { rim: 0.3, season: 'autumn', wear: ['#a4703c', '#6b4a30', '#4f9a45'] }], ['earmuffs', 'Earmuffs', { season: 'winter', wear: ['#e0609a', '#f7efe2', '#ffffff'] }], ['spartan', 'Hero helmet', { rim: 0.25, wear: ['#d9a441', '#dc4540', '#8a5636'] }], ['lantern_horn', 'Little lantern', { wear: ['#63e0d0', '#f0b429', '#ffd257'] }], ['snowcrown', 'Snow crown', { season: 'winter', wear: ['#bfe9ff', '#ffffff', '#8fc4ee'] }],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['schoolcap', 'School cap', { sold: 'september', rim: 0.32, wear: ['#2f4a86', '#ffd257', '#dc4540'] }],
    ['toadstool', 'Toadstool hat', { sold: 'october', rim: 0.32, wear: ['#d63a35', '#fff4e2', '#f0b429'] }],
    ['souwester', 'Rain hat', { sold: 'november', rim: 0.3, wear: ['#ffc928', '#2f7fc4', '#ffffff'] }],
    ['pompom', 'Pompom hat', { sold: 'december', rim: 0.28, wear: ['#c23540', '#fff6ea', '#fff6ea'] }],
    ['icecrown', 'Ice palace crown', { sold: 'january', wear: ['#9fdcff', '#6a7fe0', '#ffffff'] }],
    ['blossompin', 'Almond branch', { sold: 'february', wear: ['#f9b3cb', '#fff0f4', '#8a5636'] }],
    ['pilotcap', 'Pilot cap', { sold: 'march', rim: 0.24, wear: ['#7f4c2c', '#4a2f22', '#9fdcff'] }],
    ['beefeelers', 'Bee feelers', { sold: 'april', wear: ['#ffc62e', '#3a2f33', '#ff9ab8'] }],
    ['wingedhelm', 'Winged helmet', { sold: 'may', rim: 0.3, wear: ['#e0a24a', '#fff8ec', '#2f7fc4'] }],
    ['snorkel', 'Snorkel mask', { sold: 'june', wear: ['#ff7a3c', '#2a5fae', '#8fe0ff'] }],
    ['candle', 'Candle hat', { sold: 'halloween', rim: 0.32, wear: ['#fff0d2', '#7a5fd0', '#ffa52e'] }],
    ['elfhat', 'Elf hat', { sold: 'christmas', rim: 0.32, wear: ['#2f9a4c', '#d23440', '#fff6ea'] }],
    ['clockhat', 'Midnight clock hat', { sold: 'newyear', rim: 0.32, wear: ['#2f2f78', '#f3cf6a', '#ffffff'] }],
    ['jesterhat', 'Jester hat', { sold: 'carnival', rim: 0.3, wear: ['#8a45c8', '#ffc42e', '#e0407a'] }],
    ['eggshell', 'Eggshell hat', { sold: 'easter', rim: 0.32, wear: ['#fff2da', '#f79ab8', '#7fc4e8'] }],
    ['maywreath', 'May wreath', { sold: 'mayday', wear: ['#e0403c', '#ffffff', '#ffd257'] }],
    ['starcrown', 'Crown of stars', { sold: 'endofyear', wear: ['#2f3f8f', '#ffd257', '#ff9ab8'] }]
]);
export const HAIRS = named([
    ['tousled', 'Messy'], ['parted', 'Side part'], ['quiff', 'Big wave', { under: 'parted', up: true }], ['spikes', 'Spikes', { under: 'tousled', up: true }], ['curls', 'Curls'], ['coils', 'Tight curls'],
    ['afro', 'Afro', { under: 'coils' }], ['puffs', 'Two puffs', { under: 'coils' }], ['bob', 'Short bob', { back: true }], ['long', 'Long', { back: true }], ['wavy', 'Long waves', { back: true }],
    ['braids', 'Two braids'], ['pigtails', 'Pigtails'], ['ponytail', 'Ponytail', { back: true }], ['bun', 'Top bun', { under: 'parted' }], ['space_buns', 'Two buns', { under: 'pigtails' }], ['crown_braid', 'Flower braid', { under: 'parted' }],
    ['locs', 'Beaded locs'], ['mohawk', 'Mohawk', { under: 'parted', up: true }], ['scarf', 'Headscarf'],
    ['pixie', 'Pixie'], ['swoop', 'Swoop', { under: 'pixie' }], ['side_shave', 'Side shave', { under: 'pixie' }], ['topknot', 'Topknot', { under: 'parted' }], ['pineapple', 'Pineapple curls', { under: 'parted', up: true }], ['twists', 'Twists', { under: 'coils' }], ['cornrows', 'Cornrows'],
    ['box_braids', 'Box braids', { back: true }], ['ringlets', 'Ringlets', { back: true }], ['moon_fringe', 'Moon fringe', { back: true }], ['side_braid', 'Side braid'], ['half_bun', 'Half bun', { back: true, under: 'long' }], ['bubble_pony', 'Bubble ponytail', { back: true }], ['victory', 'Victory rolls', { back: true, under: 'wavy' }]
]);
export const BEARDS = named([['short', 'Short beard'], ['long', 'Long beard'], ['braided', 'Braided beard'], ['moustache', 'Moustache']]);
export const FACES = named([
    ['round_glasses', 'Round glasses'], ['square_glasses', 'Square glasses'], ['star_shades', 'Star glasses'], ['goggles', 'Goggles'], ['monocle', 'Monocle'],
    ['eye_patch', 'Eye patch'], ['hero_mask', 'Hero mask'], ['ninja_mask', 'Ninja mask'], ['headband', 'Headband'],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['masquerade', 'Carnival mask', { sold: 'carnival', wear: ['#6a35b0', '#ffc42e', '#2ab0a4'] }]
]);
export const BACKS = named([
    ['cape', 'Gold-trim cape'], ['royal_cape', 'Royal cape'], ['fairy', 'Fairy wings', { flaps: true }], ['butterfly', 'Butterfly wings', { flaps: true }], ['feathers', 'Feather wings', { flaps: true }], ['dragon', 'Dragon wings', { flaps: true }],
    ['swallowtail', 'Swallowtail wings', { flaps: true, wear: ['#ffd25a', '#33303f', '#2f93d8'] }], ['starmoth', 'Star moth wings', { flaps: true, wear: ['#b08af0', '#6a4bd0', '#ffd257'] }], ['dewglass', 'Dragonfly wings', { flaps: true, wear: ['#a9ecdf', '#2fa58f', '#ffffff'] }], ['petal', 'Petal wings', { flaps: true, wear: ['#f7a8c4', '#e0609a', '#f0b429'] }],
    ['seraph', 'Sky wings', { flaps: true, wear: ['#fffaf0', '#f6e3b0', '#f0b429'] }], ['raven', 'Raven wings', { flaps: true, wear: ['#4b4a78', '#33304f', '#7a68ea'] }], ['firebird', 'Firebird wings', { flaps: true, wear: ['#dc4540', '#f58a2a', '#ffd25a'] }], ['nightsail', 'Night wings', { flaps: true, wear: ['#4a3a86', '#2f2a5c', '#ffd257'] }],
    ['fire', 'Flame wings', { flaps: true, wear: ['#ec4f2a', '#f7862e', '#ffd25a'] }], ['ice', 'Ice wings', { flaps: true, wear: ['#8fd4f7', '#5aa9e6', '#ffffff'] }], ['gears', 'Clockwork wings', { flaps: true, wear: ['#c98a4b', '#8a5636', '#a9b8d4'] }],
    ['backpack', 'Backpack'], ['jetpack', 'Jet pack'], ['quiver', 'Quiver'],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['satchel', 'School satchel', { sold: 'september', wear: ['#c07a3e', '#8a5030', '#f0b429'] }],
    ['glider', 'Glider wings', { sold: 'march', wear: ['#f3e0b4', '#c8342f', '#8a5636'] }],
    ['beewings', 'Bee wings', { sold: 'april', flaps: true, wear: ['#dff3ff', '#7a5a2e', '#ffffff'] }],
    ['surfboard', 'Surfboard', { sold: 'june', wear: ['#2ab0c4', '#fff4d8', '#ff7a5c'] }],
    ['batwings', 'Little bat wings', { sold: 'halloween', flaps: true, wear: ['#5a3f96', '#33264f', '#ffc93f'] }],
    ['presentsack', 'Sack of presents', { sold: 'christmas', wear: ['#c23540', '#2f9a4c', '#4fa3e0'] }]
]);
/** The wings a hero can be born with: everything for the back that flaps. */
export const WINGS = { none: { name: 'No wings' }, ...Object.fromEntries(Object.entries(BACKS).filter(([, b]) => b.flaps)) };
/** Things in the hand. held: 'cup' = it lies in the open hand and the fingers come up in front, 'arm' = worn on the arm; otherwise the fist closes round it. */
export const PROPS = named([
    ['staff', 'Star staff'], ['wand', 'Magic wand'], ['sword', 'Knight sword'], ['shield', 'Star shield', { held: 'arm' }], ['hammer', 'Great hammer'], ['trident', 'Sea trident'],
    ['potion', 'Potion', { held: 'cup' }], ['crystal', 'Crystal ball', { held: 'cup' }], ['book', 'Spell book', { held: 'cup' }], ['lantern', 'Lantern'], ['flower', 'Flower'], ['compass', 'Compass', { held: 'cup' }],
    ['telescope', 'Telescope'], ['magnifier', 'Magnifying glass'], ['paintbrush', 'Paintbrush'], ['guitar', 'Guitar'], ['microphone', 'Microphone'], ['ball_foot', 'Football', { held: 'cup' }], ['ball_basket', 'Basketball', { held: 'cup' }],
    ['spoon', 'Wooden spoon'], ['apple', 'Apple', { held: 'cup' }], ['cookie', 'Cookie', { held: 'cup' }], ['gift', 'Present', { held: 'cup' }], ['balloon', 'Balloon'], ['trophy', 'Trophy', { held: 'cup' }], ['snowglobe', 'Snow globe', { held: 'cup' }],
    ['sceptre', 'Royal sceptre', { wear: ['#a23a6a', '#f0b429', '#f0b429'] }], ['torch', 'Bright torch', { wear: ['#8a5636', '#f0b429', '#ffd257'] }], ['quill', 'Great quill', { wear: ['#2f93d8', '#f7efe2', '#f0b429'] }], ['rapier', 'Silver rapier', { wear: ['#3f62d6', '#a9b8d4', '#f0b429'] }], ['drum', 'Drum', { held: 'cup', wear: ['#dc4540', '#f7efe2', '#f0b429'] }], ['fan', 'Paper fan', { wear: ['#e0609a', '#f7c6dc', '#f0b429'] }], ['lollipop', 'Lollipop', { wear: ['#e0609a', '#ffffff', '#ffd257'] }], ['flask', 'Star flask', { wear: ['#63e0d0', '#f0b429', '#ffffff'] }], ['broom', 'Magic broom', { wear: ['#8a5636', '#d9b44a', '#6a4bd0'] }],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['bigpencil', 'Giant pencil', { sold: 'september', wear: ['#f6b52e', '#ef7f97', '#3f62d6'] }],
    ['acornlantern', 'Acorn lantern', { sold: 'october', wear: ['#ffc04a', '#8a5636', '#4f9a45'] }],
    ['umbrella', 'Storm umbrella', { sold: 'november', wear: ['#2f93d8', '#ffd257', '#dc4540'] }],
    ['cocoa', 'Hot cocoa', { sold: 'december', held: 'cup', wear: ['#c23540', '#fff6ea', '#4f9a45'] }],
    ['icewand', 'Snowflake wand', { sold: 'january', wear: ['#9fdcff', '#6a7fe0', '#ffffff'] }],
    ['parasol', 'Blossom parasol', { sold: 'february', wear: ['#f9b3cb', '#fff4f7', '#b8436f'] }],
    ['pinwheel', 'Pinwheel', { sold: 'march', wear: ['#ef5f5f', '#ffd257', '#4fa3e0'] }],
    ['wateringcan', 'Watering can', { sold: 'april', wear: ['#4fb0a0', '#ffd257', '#ffffff'] }],
    ['lyre', 'Golden lyre', { sold: 'may', wear: ['#a8623a', '#2f7fc4', '#f0b429'] }],
    ['icecream', 'Ice cream', { sold: 'june', wear: ['#f79ab8', '#fff0cf', '#8a5636'] }],
    ['treatbucket', 'Treat bucket', { sold: 'halloween', wear: ['#f0801e', '#7a4bd0', '#8ed85f'] }],
    ['candycane', 'Candy cane', { sold: 'christmas', wear: ['#d8303c', '#2f9a4c', '#f0b429'] }],
    ['pomegranate', 'Lucky pomegranate', { sold: 'newyear', held: 'cup', wear: ['#c8283c', '#f0b429', '#4f9a45'] }],
    ['popper', 'Party popper', { sold: 'carnival', wear: ['#e0407a', '#ffc42e', '#4fb0e0'] }],
    ['lambada', 'Easter candle', { sold: 'easter', wear: ['#fff6e6', '#e8638f', '#fff0a0'] }],
    ['bouquet', 'Wild flowers', { sold: 'mayday', wear: ['#e0403c', '#f7d9a8', '#5a8fe0'] }],
    ['diploma', 'Diploma', { sold: 'endofyear', wear: ['#d8303c', '#ffd257', '#ffffff'] }]
]);
export const EYES = named([['round', 'Bright'], ['almond', 'Clever'], ['soft', 'Gentle'], ['big', 'Wide'], ['droop', 'Dreamy'], ['button', 'Little']]);
/** What is inside the eye. */
export const IRISES = named([['round', 'Clear'], ['deep', 'Deep'], ['sparkle', 'Sparkling'], ['slit', 'Cat'], ['star', 'Star'], ['heart', 'Heart'], ['flower', 'Flower'], ['sun', 'Sun'], ['moon', 'Moon'], ['galaxy', 'Galaxy'], ['swirl', 'Swirl'], ['dots', 'Bubbles']]);
/** A robot looks with light. */
export const LEDS = named([['open', 'Round lights'], ['square', 'Square lights'], ['ring', 'Rings'], ['star', 'Stars'], ['heart', 'Hearts'], ['bars', 'Bars']]);
export const BROWS = named([['natural', 'Natural'], ['bold', 'Bold'], ['thin', 'Fine'], ['short', 'Short'], ['bushy', 'Bushy'], ['none', 'None']]);
export const MOUTHS = named([['smile', 'Smile'], ['small', 'Little smile'], ['smirk', 'Clever smile'], ['grin', 'Grin'], ['beam', 'Beaming'], ['laugh', 'Laughing'], ['gap', 'Gap tooth'], ['cat', 'Cat smile'], ['tongue', 'Tongue out'], ['fang', 'Little fangs'], ['line', 'Serious'], ['pout', 'Pout'], ['wobble', 'Wobbly'], ['whistle', 'Whistling'], ['wow', 'Wow']]);
/** Which mouths each kind of face has a picture for. */
const SNOUT_MOUTHS = ['smile', 'smirk', 'grin', 'laugh', 'tongue', 'fang', 'line', 'pout', 'wow'];
export const mouthsFor = (kind) => { const m = KINDS[kind].mouth; return m === 'human' ? Object.keys(MOUTHS) : m.startsWith('beak') ? ['smile', 'laugh'] : SNOUT_MOUTHS; };
/**
 * How a hero feels at rest: the lids, the brows, the mouth, where the eyes look (x, y from -1 to 1) and how they move
 * (lively, steady or slow). The mouth and the kind of brows can also be chosen alone.
 */
export const MOODS = named([
    ['happy', 'Happy', { brow: 'gentle', mouth: 'smile', pace: 'lively' }], ['excited', 'Excited', { lid: 'smile', brow: 'up', mouth: 'beam', pace: 'lively' }], ['laughing', 'Laughing', { lid: 'smile', brow: 'gentle', mouth: 'laugh', pace: 'lively' }],
    ['brave', 'Brave', { lid: 'brave', brow: 'brave', mouth: 'smirk', pace: 'steady' }], ['proud', 'Proud', { lid: 'proud', brow: 'up', mouth: 'smile', look: [0, 0.2], pace: 'steady' }], ['calm', 'Calm', { brow: 'calm', mouth: 'small', pace: 'slow' }],
    ['kind', 'Kind', { lid: 'gentle', brow: 'gentle', mouth: 'smile', pace: 'slow' }], ['curious', 'Curious', { brow: 'raised', mouth: 'small', look: [0.6, -0.5], pace: 'lively' }], ['thoughtful', 'Thinking', { lid: 'proud', brow: 'raised', mouth: 'line', look: [-0.7, -0.6], pace: 'slow' }],
    ['cheeky', 'Cheeky', { lid: 'brave', brow: 'raised', mouth: 'fang', look: [0.7, 0], pace: 'lively' }], ['silly', 'Silly', { brow: 'raised', mouth: 'tongue', pace: 'lively' }], ['surprised', 'Surprised', { brow: 'up', mouth: 'wow', pace: 'lively' }],
    ['shy', 'Shy', { lid: 'gentle', brow: 'worried', mouth: 'small', look: [-0.6, 0.5], pace: 'slow' }], ['sleepy', 'Sleepy', { lid: 'sleepy', brow: 'gentle', mouth: 'small', look: [0, 0.4], pace: 'slow' }], ['grumpy', 'Grumpy', { lid: 'brave', brow: 'brave', mouth: 'pout', pace: 'steady' }], ['touched', 'Moved', { lid: 'gentle', brow: 'worried', mouth: 'smile', feel: 'tear', pace: 'slow' }]
]);
export const CHEEKS = named([['rosy', 'Rosy'], ['freckles', 'Freckles'], ['heart', 'Hearts'], ['star', 'Stars'], ['daisy', 'Daisies'], ['sun', 'Suns'], ['moon', 'Moons'], ['planet', 'Planets'], ['comet', 'Comets'], ['bolt', 'Lightning'], ['snowflake', 'Snowflakes'], ['leaf', 'Leaves'], ['clover', 'Clovers'], ['berry', 'Cherries'], ['butterfly', 'Butterflies'], ['paw', 'Paws'], ['shell', 'Shells'], ['note', 'Music'], ['stripes', 'Whisker lines'], ['warrior', 'Brave marks']]);
const HORNED = '#f3e2c6';
/** What one kind of hero alone can have instead of its usual ears, horns or crest. front: drawn over the head. */
export const TRAITS = {
    fox: named([['fennec', 'Desert ears'], ['snow', 'Snow tufts'], ['leaf', 'Flower ears', { front: true }]]),
    cat: named([['lynx', 'Lynx tufts'], ['folded', 'Folded ears'], ['moon', 'Moon earrings', { front: true }]]),
    dog: named([['pricked', 'Pointed ears'], ['one_up', 'One up, one down', { front: true }], ['curly', 'Curly ears', { front: true }]]),
    panda: named([['big', 'Big ears'], ['tufts', 'Fluffy ears'], ['bamboo', 'Bamboo leaves', { front: true, tint: [0, 1, '#6fb04a'] }]]),
    lion: named([['sunburst', 'Sun mane'], ['curls', 'Curly mane'], ['cloud', 'Cloud mane']]),
    bunny: named([['lop', 'Lop ears'], ['one_floppy', 'One floppy ear'], ['flowers', 'Flower ears', { front: true }]]),
    yeti: named([['ram', 'Ram horns'], ['antlers', 'Antlers'], ['ice', 'Ice spikes']]),
    unicorn: named([['rose', 'Rose horn', { front: true }], ['crystal', 'Crystal horn', { front: true }], ['crown', 'Golden horn', { front: true }]]),
    dino: named([['crystals', 'Crystal crest', { front: true }], ['plates', 'Back plates'], ['frill', 'Great frill', { front: true }]]),
    dragon: named([['hooks', 'Hook horns'], ['antlers', 'Glass antlers'], ['ram', 'Ram horns']]),
    hedgehog: named([['frost', 'Frost quills'], ['soft', 'Soft quills'], ['berries', 'Berry quills']]),
    otter: named([['tuft', 'Wild tuft', { front: true }], ['shell', 'Shell pin', { front: true }], ['long', 'Long ears']]),
    squirrel: named([['tall', 'Tall ears'], ['round', 'Round ears'], ['acorn', 'Acorn pin', { front: true }]]),
    owl: named([['horned', 'Great horns', { front: true }], ['fan', 'Feather fan', { front: true }], ['stars', 'Star band', { front: true }]]),
    penguin: named([['gold', 'Golden brows', { front: true }], ['fan', 'Feather fan', { front: true }], ['tuft', 'Wild tuft', { front: true }]]),
    phoenix: named([['sun', 'Sun crest'], ['flame', 'Flame crest'], ['curls', 'Curled crest']]),
    griffin: named([['fan', 'Feather fan'], ['storm', 'Storm crest'], ['royal', 'Royal crest', { front: true }]]),
    dolphin: named([['sail', 'Sail fin'], ['double', 'Two fins'], ['pearls', 'Pearl band', { front: true }]]),
    bug: named([['curl', 'Curled feelers'], ['pearl', 'Pearl feelers'], ['flower', 'Flower feelers']]),
    alien: named([['pods', 'Four pods'], ['springs', 'Spring eyes'], ['stars', 'Star feelers']]),
    ghost: named([['wisp', 'One wisp'], ['twin', 'Two wisps'], ['crown', 'Flame crown', { front: true }]]),
    robot: named([['twin', 'Two aerials'], ['dish', 'Star dish'], ['coil', 'Spark coil']])
};
/** People may borrow ears and horns. They take the colour of the hair. */
const BORROWED = named([['cat', 'Cat ears', { file: 'ears_cat', hair: true }], ['fox', 'Fox ears', { file: 'ears_fox', hair: true }], ['bunny', 'Bunny ears', { file: 'ears_bunny', hair: true }], ['bear', 'Bear ears', { file: 'ears_panda', hair: true }], ['ram', 'Ram horns', { file: 'trait_yeti_ram', tint: [HORNED, HORNED, HORNED] }], ['antlers', 'Antlers', { file: 'trait_yeti_antlers', tint: [HORNED, HORNED, HORNED] }], ['fins', 'Sea fins', { file: 'trait_people_fins', wear: true }], ['feelers', 'Butterfly feelers', { file: 'ears_bug', wear: true }]]);
export const traitsFor = (kind) => (KINDS[kind].hair ? BORROWED : TRAITS[kind] || {});
export const MANES = named([['curls', 'Curly mane'], ['braid', 'Braided mane'], ['sweep', 'Windy mane']]);
/** Any tail on anyone. 'none' takes the usual one away. */
export const TAILS = named([['none', 'No tail'], ['fox', 'Fox tail'], ['cat', 'Cat tail'], ['dog', 'Dog tail'], ['bun', 'Bunny tail'], ['lion', 'Lion tail'], ['squirrel', 'Squirrel tail'], ['otter', 'Otter tail'], ['horse', 'Horse tail'], ['dragon', 'Dragon tail'], ['dino', 'Dinosaur tail'], ['phoenix', 'Phoenix tail'], ['twin', 'Two tails'], ['ringed', 'Ringed tail'], ['peacock', 'Peacock fan'], ['flame', 'Flame tail'], ['crystal', 'Crystal tail'], ['leaf', 'Leaf tail'], ['comet', 'Comet tail'], ['plug', 'Robot tail']]);
/** The mermaid's fin. */
export const FINS = named([['koi', 'Koi fin'], ['ribbon', 'Ribbon fin'], ['crescent', 'Moon fin'], ['spear', 'Royal fin']]);
export const MARKS = named([['spots', 'Spots'], ['stripes', 'Stripes'], ['speckles', 'Speckles'], ['patches', 'Patches'], ['stars', 'Stars'], ['hearts', 'Hearts'], ['swirls', 'Swirls']]);
export const PATTERNS = named([['dots', 'Dots'], ['stars', 'Stars'], ['stripes', 'Stripes'], ['checks', 'Checks'], ['hearts', 'Hearts'], ['flowers', 'Flowers'], ['moons', 'Moons'], ['diamonds', 'Diamonds'], ['waves', 'Waves']]);
export const HAIR_MIXES = named([['tips', 'Coloured tips'], ['streaks', 'Streaks'], ['halves', 'Half and half']]);
const G = '#f0b429';
/** The colours are those of the guild's own window in the Guild Hall. They belong to the guild: nobody may change them. */
export const GUILDS = named([['dragon_flame', 'Dragon Flame', { wear: ['#e5281f', '#ff9a66', G] }], ['grizzly_might', 'Grizzly Might', { wear: ['#dd6b0a', '#ffc27a', G] }], ['owl_wisdom', 'Owl Wisdom', { wear: ['#1f5fe0', '#8fc0ff', G] }], ['phoenix_rising', 'Phoenix Rising', { wear: ['#e02f86', '#ffb0d6', G] }]]);
/** The eight Hero Classes, by the ids of their medals, in the colours of their clothes (classClothes.mjs). */
export const CLASS_MEDALS = named(CALLINGS.map((id) => [id, callingName(id), { wear: [callingColour(id), classClothes(id, 0).wear[1], G] }]));
const SIGNS = named([['heart', 'Heart'], ['star', 'Star'], ['daisy', 'Daisy'], ['sun', 'Sun'], ['moon', 'Moon'], ['planet', 'Planet'], ['comet', 'Comet'], ['bolt', 'Lightning'], ['snowflake', 'Snowflake'], ['leaf', 'Leaf'], ['clover', 'Clover'], ['berry', 'Cherries'], ['butterfly', 'Butterfly'], ['paw', 'Paw'], ['shell', 'Shell'], ['note', 'Music']]);
export const PENDANTS = SIGNS;
/** Everything that hangs round the neck: small signs, the four guilds and the eight Hero Classes. */
export const CHARMS = { ...SIGNS, ...GUILDS, ...CLASS_MEDALS };
/** Legendary treasures that float beside the hero who owns one (assets/relics). */
export const RELICS = named([['leg_aurum_silver', 'Silver Satchel'], ['leg_gilded', 'Gilded Star'], ['leg_aurum', 'Aurum Satchel'], ['leg_bulwark', "Fortune's Favor"], ['leg_glory_banner', 'Pennant of Glory'], ['leg_glory_chalice', 'Chalice of Unity'], ['leg_glory_crown', 'Guild Standard'], ['leg_hourglass', 'Time Warp Hourglass'], ['leg_pathfinder', "Pathfinder's Map"], ['leg_quill', "Archivist's Quill"], ['leg_protagonist', 'Mask of the Protagonist'], ['leg_mirror', 'Mirror of Many Faces'], ['leg_kindness', 'Kindness Locket'], ['leg_compassion', 'Compassion Token'], ['leg_clarity', 'Crystal of Clarity'], ['leg_luck', 'Elixir of Luck'], ['leg_banner', "Herald's Banner"], ['leg_catalyst', 'Starfall Catalyst']]);
export const MAGICS = named([['none', 'No magic'], ['stars', 'Gold stars'], ['fireflies', 'Fireflies'], ['butterflies', 'Butterflies'], ['planets', 'Little planets'], ['comets', 'Comet trails'], ['rainbow', 'Rainbow trails'], ['petals', 'Petals'], ['leaves', 'Leaves'], ['feathers', 'Feathers'], ['bubbles', 'Bubbles'], ['snow', 'Snowflakes'], ['embers', 'Embers'], ['hearts', 'Hearts'], ['notes', 'Music'], ['letters', 'Flying letters'], ['bolts', 'Lightning'], ['moons', 'Little moons'], ['clovers', 'Clovers'], ['gems', 'Gems'],
    // sold in the Mystic Market, one collection for every month and festival (boutique.mjs)
    ['paperplanes', 'Paper planes', { sold: 'september' }],
    ['acorns', 'Acorns', { sold: 'october' }],
    ['raindrops', 'Raindrops', { sold: 'november' }],
    ['snowmen', 'Little snowmen', { sold: 'december' }],
    ['crystals', 'Ice crystals', { sold: 'january' }],
    ['almond', 'Almond blossom', { sold: 'february' }],
    ['swallows', 'Swallows', { sold: 'march' }],
    ['bees', 'Busy bees', { sold: 'april' }],
    ['olive', 'Olive branches', { sold: 'may' }],
    ['seashells', 'Seashells', { sold: 'june' }],
    ['ghosts', 'Friendly ghosts', { sold: 'halloween' }],
    ['gifts', 'Flying presents', { sold: 'christmas' }],
    ['fireworks', 'Fireworks', { sold: 'newyear' }],
    ['confetti', 'Confetti', { sold: 'carnival' }],
    ['eggs', 'Painted eggs', { sold: 'easter' }],
    ['ladybirds', 'Ladybirds', { sold: 'mayday' }],
    ['caps', 'Flying caps', { sold: 'endofyear' }]
]);
/** A glow behind the hero. */
export const AURAS = named([['none', 'No glow'], ['sun', 'Sun rays'], ['moon', 'Moon ring'], ['stars', 'Ring of stars'], ['rainbow', 'Rainbow'], ['flame', 'Ring of fire'], ['frost', 'Frost flower'], ['leaves', 'Leaf wreath'], ['hearts', 'Ring of hearts'], ['spell', 'Spell circle'], ['galaxy', 'Galaxy']]);
/** The hero's great moment, after a press or a save. act: what the body does. */
export const POWERS = named([['starburst', 'Star burst', { act: 'cheer' }], ['fire', 'Dragon fire', { act: 'roar' }], ['rainbow', 'Rainbow arc', { act: 'cheer' }], ['vanish', 'Now you see me', { act: 'vanish' }], ['sparks', 'Spark storm', { act: 'spin' }], ['phoenix', 'Ring of flames', { act: 'cheer' }], ['blizzard', 'Snow whirl', { act: 'spin' }], ['splash', 'Great splash', { act: 'hop' }], ['roar', 'Mighty roar', { act: 'roar' }], ['hearts', 'Shower of hearts', { act: 'cheer' }], ['bloom', 'Flower whirl', { act: 'spin' }], ['leafwhirl', 'Leaf whirl', { act: 'spin' }], ['song', 'Big song', { act: 'dance' }], ['thunder', 'Thunder', { act: 'proud' }], ['butterflies', 'Butterfly cloud', { act: 'cheer' }], ['confetti', 'Party time', { act: 'dance' }]]);
/** Speech is a choice of its own. '' keeps the hero to small sounds. */
export const VOICES = named([['sunny', 'Sunny'], ['indigo', 'Indigo'], ['flint', 'Flint'], ['reed', 'Reed']]);
export const SCENES = named([['meadow', 'Meadow'], ['dawn', 'Dawn'], ['night', 'Starry night'], ['sea', 'Under the sea'], ['snow', 'Snow peaks'], ['fire', 'Fire mountain'], ['forest', 'Deep forest'], ['castle', 'Royal hall'], ['space', 'Outer space'], ['candy', 'Candy sky'], ['beach', 'Sunny beach'], ['rainbow', 'Over the clouds'], ['autumn', 'Golden autumn'], ['crystal', 'Crystal cave'], ['hall', 'Guild Hall']]);
/** The picture behind a hero; the Guild Hall shows the window of the hero's own guild. */
export const sceneOf = (hero) => (hero.scene === 'hall' ? `scene-hall_${hero.house}` : `scene-${hero.scene}`);

export const SKINS = ['#fbe0cc', '#f4c9a8', '#e3aa80', '#c98a62', '#a86a45', '#84502f', '#5e3823', '#43281b', '#a9cf7c', '#9fc4e8', '#c7b0ec'];
export const HAIR_COLOURS = ['#2a2024', '#4a2d22', '#7a4526', '#b06a35', '#d99a4a', '#f0cf7a', '#c4482c', '#b9bcc8', '#f4f1ee', '#e86a9c', '#8a5fd6', '#3f7fd6', '#2fa58f'];
export const COATS = ['#e8752a', '#c98a4b', '#8a5636', '#f3d9b0', '#f4f1ee', '#a6abb8', '#4b4a58', '#d8483e', '#f0b429', '#6fb04a', '#2fa58f', '#4f9be0', '#7a5fd0', '#e78ab8'];
export const EYE_COLOURS = ['#5b3a22', '#a8641e', '#c98d1c', '#4f8f3a', '#2f9e8f', '#3a7fd0', '#6a55c8', '#c2478a', '#d8483e', '#8a94a8', '#58c7e8', '#b7d84a'];
export const LED_COLOURS = ['#6df0ff', '#7dffa8', '#ffd257', '#ff9ad0', '#ff8a6a', '#ffffff'];
export const CHEEK_COLOURS = ['#f2849a', '#dc4540', '#f0b429', '#4f9a45', '#2f93d8', '#7a5fd0', '#8a5636', '#33303f', '#ffffff'];
export const CLOTH_COLOURS = ['#6a4bd0', '#3f62d6', '#2f93d8', '#2a9a8c', '#4f9a45', '#9bbf3b', '#f0b429', '#ec7d2c', '#dc4540', '#e0609a', '#a24bb8', '#8a5636', '#4b4a58', '#a6abb8', '#f7efe2'];

const S = SKINS; const H = HAIR_COLOURS;
/** The ready heroes. coat: skin, or fur + belly + accents. wear: main, second, accent. */
const p = (id, name, group, look) => ({ id, name, group, look: { kind: 'human', coat: [S[2]], eyes: 'round', iris: 'round', eye: '#5b3a22', mood: 'happy', power: 'starburst', magic: 'stars', scene: 'meadow', ...look } });
export const PRESETS = [
    p('wizard', 'Wizard', 'magic', { coat: [S[3]], hair: 'tousled', hairColour: H[1], outfit: 'robe', wear: ['#6a4bd0', '#4a2f9c', '#ffd257'], hat: 'wizard', prop: 'staff', eye: '#2f9e8f', scene: 'night', magic: 'stars', mood: 'curious', iris: 'galaxy', aura: 'spell' }),
    p('witch', 'Witch', 'magic', { coat: [S[1]], hair: 'wavy', hairColour: H[6], outfit: 'witch', wear: ['#4d3a86', '#e07a2e', '#8fd06a'], hat: 'witch', prop: 'potion', eye: '#4f8f3a', eyes: 'almond', magic: 'fireflies', scene: 'night', mood: 'cheeky', iris: 'slit', power: 'confetti', lash: true }),
    p('fairy', 'Fairy', 'magic', { coat: [S[5]], hair: 'puffs', hairColour: H[0], outfit: 'petals', wear: ['#e86a9c', '#f7a8c4', '#8fd06a'], hat: 'flowers', back: 'fairy', backWear: ['#bfe6ff', '#e78ab8', '#ffffff'], prop: 'wand', eyes: 'soft', magic: 'petals', scene: 'forest', mood: 'happy', iris: 'sparkle', power: 'bloom', lash: true, cheek: 'butterfly', cheekColour: '#ffffff' }),
    p('elf', 'Elf', 'magic', { kind: 'elf', coat: [S[0]], hair: 'long', hairColour: H[5], outfit: 'ranger', wear: ['#4f9a45', '#2f6b46', '#d9b44a'], hat: 'laurel', back: 'quiver', prop: 'lantern', eye: '#4f8f3a', eyes: 'almond', magic: 'fireflies', scene: 'forest', mood: 'calm', iris: 'sparkle', power: 'leafwhirl', cheek: 'leaf', cheekColour: '#4f9a45', aura: 'leaves' }),
    p('dwarf', 'Dwarf', 'magic', { coat: [S[2]], hair: 'braids', hairColour: H[6], beard: 'braided', outfit: 'viking', wear: ['#8b93a8', '#7a4526', '#dc4540'], hat: 'horned', prop: 'hammer', eye: '#3a7fd0', magic: 'embers', scene: 'fire', mood: 'brave', power: 'thunder', cheek: 'rosy', cheekColour: '#f2849a' }),
    p('goblin', 'Goblin', 'magic', { kind: 'goblin', coat: [S[8]], hair: 'mohawk', hairColour: H[4], outfit: 'tunic', wear: ['#8a5636', '#5a4636', '#f0b429'], face: 'goggles', prop: 'lantern', eye: '#c98d1c', magic: 'fireflies', scene: 'forest', mood: 'cheeky', iris: 'slit', power: 'sparks' }),
    p('gnome', 'Gnome', 'magic', { coat: [S[1]], hair: 'curls', hairColour: H[8], beard: 'long', outfit: 'tunic', wear: ['#3f62d6', '#8a5636', '#f0b429'], hat: 'gnome', hatWear: ['#dc4540', '#f7efe2', '#f0b429'], prop: 'flower', eye: '#3a7fd0', magic: 'petals', scene: 'meadow', eyes: 'button', mood: 'laughing', power: 'bloom', cheek: 'rosy', cheekColour: '#f2849a' }),
    p('mermaid', 'Mermaid', 'magic', { coat: [S[3]], hair: 'wavy', hairColour: H[12], outfit: 'seashell', wear: ['#2fa5b0', '#7a5fd0', '#f7a8c4'], hat: 'tiara', prop: 'trident', eye: '#2f9e8f', eyes: 'soft', magic: 'bubbles', scene: 'sea', mood: 'kind', iris: 'sparkle', power: 'splash', lash: true, cheek: 'shell', cheekColour: '#f7a8c4' }),
    p('knight', 'Knight', 'brave', { coat: [S[4]], hair: 'parted', hairColour: H[0], outfit: 'armour', wear: ['#a9b8d4', '#3f62d6', '#dc4540'], hat: 'helm', back: 'cape', backWear: ['#3f62d6', '#3f62d6', '#f0b429'], prop: 'sword', scene: 'castle', mood: 'brave', power: 'thunder' }),
    p('prince', 'Prince', 'brave', { coat: [S[6]], hair: 'coils', hairColour: H[0], outfit: 'doublet', wear: ['#3f62d6', '#f7efe2', '#f0b429'], hat: 'crown', hatWear: ['#a23a6a', '#3a7fd0', '#f0b429'], back: 'royal_cape', backWear: ['#c23a4a', '#ffffff', '#f0b429'], prop: 'trophy', scene: 'castle', mood: 'proud', power: 'starburst' }),
    p('princess', 'Princess', 'brave', { coat: [S[2]], hair: 'long', hairColour: H[1], outfit: 'gown', wear: ['#e0609a', '#f7c6dc', '#f0b429'], hat: 'tiara', prop: 'crystal', eye: '#6a55c8', eyes: 'soft', magic: 'hearts', scene: 'castle', mood: 'kind', iris: 'sparkle', power: 'hearts', lash: true, cheek: 'rosy', cheekColour: '#f2849a', aura: 'hearts' }),
    p('pirate', 'Pirate', 'brave', { coat: [S[3]], hair: 'locs', hairColour: H[0], outfit: 'pirate', wear: ['#a8323a', '#2f3550', '#f0b429'], hat: 'pirate', hatWear: ['#33303f', '#dc4540', '#f0b429'], face: 'eye_patch', prop: 'telescope', scene: 'sea', magic: 'gems', mood: 'cheeky', power: 'splash' }),
    p('superhero', 'Superhero', 'brave', { coat: [S[4]], hair: 'quiff', hairColour: H[0], outfit: 'suit', wear: ['#dc4540', '#3f62d6', '#f0b429'], face: 'hero_mask', faceWear: ['#3f62d6', '#f0b429', '#f0b429'], back: 'cape', backWear: ['#3f62d6', '#3f62d6', '#f0b429'], scene: 'dawn', magic: 'comets', mood: 'brave', power: 'thunder', aura: 'sun' }),
    p('ninja', 'Ninja', 'brave', { coat: [S[1]], hair: 'spikes', hairColour: H[0], outfit: 'ninja', wear: ['#3a3f5c', '#2a2d44', '#dc4540'], face: 'headband', faceWear: ['#dc4540', '#3a3f5c', '#f0b429'], prop: 'lantern', eyes: 'almond', scene: 'night', magic: 'moons', mood: 'thoughtful', power: 'vanish' }),
    p('viking', 'Viking', 'brave', { coat: [S[0]], hair: 'braids', hairColour: H[4], outfit: 'viking', wear: ['#7f8fb0', '#8a5636', '#2f93d8'], hat: 'horned', prop: 'shield', propWear: ['#2f93d8', '#f0b429', '#f0b429'], eye: '#3a7fd0', magic: 'snow', scene: 'snow', mood: 'brave', power: 'blizzard', cheek: 'warrior', cheekColour: '#2f93d8' }),
    p('astronaut', 'Astronaut', 'jobs', { coat: [S[5]], hair: 'coils', hairColour: H[0], outfit: 'space', wear: ['#eef1f8', '#ec7d2c', '#2f93d8'], hat: 'bubble', hatWear: ['#ec7d2c', '#ffffff', '#ffffff'], back: 'jetpack', backWear: ['#eef1f8', '#ec7d2c', '#ffffff'], scene: 'space', magic: 'planets', mood: 'excited', iris: 'galaxy' }),
    p('explorer', 'Explorer', 'jobs', { coat: [S[3]], hair: 'ponytail', hairColour: H[1], outfit: 'explorer', wear: ['#c9a468', '#7d6a45', '#dc4540'], hat: 'safari', hatWear: ['#d8b878', '#8a5636', '#dc4540'], back: 'backpack', backWear: ['#4f9a45', '#dc4540', '#f0b429'], prop: 'compass', scene: 'forest', magic: 'fireflies', mood: 'curious', power: 'leafwhirl', cheek: 'freckles', cheekColour: '#a8641e' }),
    p('scientist', 'Scientist', 'jobs', { coat: [S[1]], hair: 'spikes', hairColour: H[8], outfit: 'lab', wear: ['#f7f8fb', '#3f62d6', '#2fa58f'], face: 'round_glasses', prop: 'potion', propWear: ['#7ed957', '#ffffff', '#ffffff'], eye: '#4f8f3a', magic: 'bubbles', scene: 'candy', mood: 'curious', iris: 'swirl', power: 'sparks' }),
    p('ballerina', 'Ballerina', 'jobs', { coat: [S[4]], hair: 'bun', hairColour: H[0], outfit: 'tutu', wear: ['#f29bbd', '#fbd3e2', '#f0b429'], hat: 'tiara', hatWear: ['#e0609a', '#8a5fd6', '#ffffff'], eyes: 'soft', magic: 'petals', scene: 'dawn', mood: 'calm', power: 'bloom', lash: true }),
    p('footballer', 'Footballer', 'jobs', { coat: [S[2]], hair: 'parted', hairColour: H[2], outfit: 'football', wear: ['#dc4540', '#f7efe2', '#3f62d6'], prop: 'ball_foot', scene: 'meadow', magic: 'stars', mood: 'excited', power: 'confetti', cheek: 'stripes', cheekColour: '#ffffff' }),
    p('rock_star', 'Rock star', 'jobs', { coat: [S[1]], hair: 'mohawk', hairColour: H[9], outfit: 'rocker', wear: ['#33303f', '#3f62d6', '#e0609a'], face: 'star_shades', faceWear: ['#f0b429', '#4b2f7c', '#ffffff'], prop: 'guitar', propWear: ['#dc4540', '#ffffff', '#ffffff'], scene: 'candy', magic: 'notes', mood: 'silly', iris: 'star', power: 'song' }),
    p('detective', 'Detective', 'jobs', { coat: [S[6]], hair: 'bob', hairColour: H[0], outfit: 'trench', wear: ['#b98f5c', '#6b4a30', '#dc4540'], hat: 'deerstalker', hatWear: ['#a77f50', '#6b4a30', '#dc4540'], prop: 'magnifier', scene: 'night', magic: 'letters', mood: 'thoughtful' }),
    p('chef', 'Chef', 'jobs', { coat: [S[2]], hair: 'parted', hairColour: H[1], beard: 'moustache', outfit: 'chef', wear: ['#fbfaf6', '#dc4540', '#dc4540'], hat: 'toque', hatWear: ['#fbfaf6', '#dc4540', '#f0b429'], prop: 'spoon', magic: 'hearts', scene: 'candy', eyes: 'button', mood: 'happy', power: 'hearts' }),
    p('dragon', 'Dragon', 'legends', { kind: 'dragon', coat: ['#4fae5a', '#f6e3a6', '#f0a13a'], outfit: 'scales', wear: ['#dc4540', '#a8323a', '#dc4540'], eye: '#c98d1c', eyes: 'almond', magic: 'embers', scene: 'fire', mood: 'brave', iris: 'slit', power: 'fire' }),
    p('unicorn', 'Unicorn', 'legends', { kind: 'unicorn', coat: ['#fbf4f6', '#f7c6dc', '#b08af0'], outfit: 'own', wear: ['#b08af0', '#e78ab8', '#8a5fd6'], hat: 'flowers', hatWear: ['#e78ab8', '#b08af0', '#8fd0ff'], eye: '#6a55c8', eyes: 'soft', scene: 'candy', magic: 'rainbow', mood: 'happy', iris: 'star', power: 'rainbow', lash: true, cheek: 'star', cheekColour: '#f0b429', aura: 'rainbow' }),
    p('phoenix', 'Phoenix', 'legends', { kind: 'phoenix', coat: ['#e8472c', '#ffd25a', '#f58a2a'], outfit: 'plumage', wear: ['#f0b429', '#dc4540', '#f0b429'], eye: '#c98d1c', eyes: 'almond', magic: 'embers', scene: 'dawn', mood: 'proud', iris: 'sun', power: 'phoenix', aura: 'flame' }),
    p('griffin', 'Griffin', 'legends', { kind: 'griffin', coat: ['#f4e8d2', '#c98a4b', '#e0a052'], outfit: 'own', wear: ['#3f62d6', '#8a5636', '#3f62d6'], eye: '#c98d1c', eyes: 'almond', scene: 'castle', magic: 'feathers', mood: 'proud', iris: 'sun', power: 'roar' }),
    p('yeti', 'Yeti', 'legends', { kind: 'yeti', coat: ['#eef5fc', '#a9cbe8', '#7f9cc4'], outfit: 'own', wear: ['#2f93d8', '#dc4540', '#dc4540'], hat: 'beanie', hatWear: ['#dc4540', '#f7efe2', '#f7efe2'], eye: '#3a7fd0', eyes: 'soft', magic: 'snow', scene: 'snow', mood: 'shy', iris: 'deep', power: 'blizzard', cheek: 'rosy', cheekColour: '#f2a8c4', aura: 'frost' }),
    p('dinosaur', 'Dinosaur', 'legends', { kind: 'dino', coat: ['#4bb0a0', '#f6ecc6', '#ec7d2c'], outfit: 'hoodie', wear: ['#ec7d2c', '#4b4a58', '#f7efe2'], prop: 'apple', propWear: ['#dc4540', '#ffffff', '#ffffff'], eye: '#a8641e', scene: 'forest', magic: 'leaves', mood: 'silly', power: 'roar' }),
    p('robot', 'Robot', 'legends', { kind: 'robot', coat: ['#5aa9e6', '#f4f7fb', '#ffb53a'], outfit: 'chassis', wear: ['#5aa9e6', '#3c4a6a', '#ffb53a'], eye: '#6df0ff', scene: 'space', magic: 'bolts', mood: 'curious', power: 'sparks' }),
    p('alien', 'Alien', 'legends', { kind: 'alien', coat: ['#8ed85f', '#d9ffb0', '#b08af0'], outfit: 'space', wear: ['#8a5fd6', '#e0609a', '#ffd257'], prop: 'crystal', propWear: ['#63e0d0', '#ffffff', '#ffffff'], eye: '#6a55c8', scene: 'space', eyes: 'big', magic: 'planets', mood: 'surprised', iris: 'galaxy', aura: 'galaxy' }),
    p('ghost', 'Ghost', 'legends', { kind: 'ghost', coat: ['#eaf0ff', '#c9d5fb', '#a9b8f2'], outfit: 'wisp', wear: ['#eaf0ff', '#c9d5fb', '#8a5fd6'], hat: 'party', hatWear: ['#8a5fd6', '#ffd257', '#e0609a'], prop: 'lantern', eye: '#6a55c8', magic: 'fireflies', scene: 'night', eyes: 'big', mood: 'laughing', iris: 'deep', power: 'vanish', cheek: 'rosy', cheekColour: '#b9a8f2' }),
    p('fox', 'Fox', 'animals', { kind: 'fox', coat: ['#e8752a', '#fff2df', '#7a3b2c'], outfit: 'ranger', wear: ['#2a9a8c', '#1f5f63', '#f0b429'], hat: 'ranger', hatWear: ['#2a7d72', '#1f5f63', '#dc4540'], prop: 'book', propWear: ['#a8323a', '#ffd257', '#ffffff'], eye: '#a8641e', eyes: 'almond', magic: 'fireflies', scene: 'forest', mood: 'cheeky', iris: 'slit', power: 'leafwhirl' }),
    p('cat', 'Cat', 'animals', { kind: 'cat', coat: ['#a6abb8', '#f7f4f2', '#5f6476'], outfit: 'witch', wear: ['#a24bb8', '#5b3a86', '#ffd257'], hat: 'witch', hatWear: ['#5b3a86', '#e0609a', '#ffd257'], prop: 'crystal', propWear: ['#c58cf5', '#ffffff', '#ffffff'], eye: '#4f8f3a', scene: 'night', eyes: 'droop', magic: 'moons', mood: 'sleepy', iris: 'slit' }),
    p('owl', 'Owl', 'animals', { kind: 'owl', coat: ['#a9774a', '#f6e8cf', '#6d4628'], outfit: 'plumage', wear: ['#3f62d6', '#8a5636', '#3f62d6'], hat: 'scholar', hatWear: ['#33477f', '#f0b429', '#f0b429'], face: 'round_glasses', prop: 'book', propWear: ['#3f62d6', '#ffd257', '#ffffff'], eye: '#c98d1c', scene: 'night', eyes: 'big', magic: 'letters', mood: 'thoughtful', iris: 'sun', power: 'vanish', aura: 'moon' }),
    p('panda', 'Panda', 'animals', { kind: 'panda', coat: ['#fbf8f4', '#2f2d38', '#2f2d38'], outfit: 'ninja', wear: ['#dc4540', '#33303f', '#f0b429'], eye: '#5b3a22', prop: 'lantern', scene: 'forest', eyes: 'droop', magic: 'leaves', mood: 'calm', iris: 'deep', power: 'leafwhirl', cheek: 'rosy', cheekColour: '#f2849a' }),
    p('lion', 'Lion', 'animals', { kind: 'lion', coat: ['#eba84a', '#fbe7bd', '#9c4e22'], outfit: 'doublet', wear: ['#a8323a', '#f7efe2', '#f0b429'], hat: 'crown', hatWear: ['#a8323a', '#3a7fd0', '#f0b429'], eye: '#a8641e', scene: 'castle', magic: 'embers', mood: 'proud', iris: 'sun', power: 'roar', aura: 'sun' }),
    p('bunny', 'Bunny', 'animals', { kind: 'bunny', coat: ['#f7efe8', '#ffffff', '#f2a8b8'], outfit: 'hoodie', wear: ['#8fc4ee', '#e0609a', '#f0b429'], prop: 'gift', propWear: ['#e0609a', '#ffd257', '#ffffff'], eye: '#c2478a', magic: 'hearts', scene: 'meadow', eyes: 'big', mood: 'excited', iris: 'sparkle', power: 'hearts', cheek: 'rosy', cheekColour: '#f2849a' }),
    p('dog', 'Dog', 'animals', { kind: 'dog', coat: ['#f3e2c6', '#fffaf0', '#8a5636'], outfit: 'suit', wear: ['#2f93d8', '#f0b429', '#dc4540'], back: 'cape', backWear: ['#dc4540', '#dc4540', '#f0b429'], scene: 'dawn', magic: 'hearts', mood: 'happy', power: 'hearts' }),
    p('horse', 'Horse', 'animals', { kind: 'horse', coat: ['#a8683c', '#f7ead6', '#4a2d22'], outfit: 'explorer', wear: ['#dc4540', '#3f5a9c', '#f0b429'], hat: 'safari', hatWear: ['#8a5636', '#4a2d22', '#f0b429'], prop: 'apple', propWear: ['#dc4540', '#ffffff', '#ffffff'], scene: 'meadow', magic: 'clovers', mood: 'kind', power: 'starburst' }),
    p('dolphin', 'Dolphin', 'animals', { kind: 'dolphin', coat: ['#5a9fd8', '#f2f8fd', '#3f7fb8'], outfit: 'dolphin', wear: ['#f0b429', '#dc4540', '#f0b429'], hat: 'sailor', hatWear: ['#fbfaf6', '#2f4a86', '#f0b429'], prop: 'trident', propWear: ['#2f93d8', '#6df0ff', '#ffffff'], eye: '#3a7fd0', magic: 'bubbles', scene: 'sea', eyes: 'big', mood: 'laughing', iris: 'deep', power: 'splash' }),
    p('butterfly', 'Butterfly', 'animals', { kind: 'bug', coat: ['#7a5fd0', '#fbe3cf', '#f7a83a'], outfit: 'petals', wear: ['#8fd06a', '#b8e08a', '#e86a9c'], wings: 'butterfly', wingsWear: ['#f58a2a', '#4a2d5c', '#ffd25a'], prop: 'flower', propWear: ['#e86a9c', '#ffd257', '#ffffff'], eyes: 'soft', eye: '#6a55c8', scene: 'meadow', magic: 'butterflies', mood: 'kind', iris: 'flower', power: 'butterflies', lash: true }),
    p('hedgehog', 'Hedgehog', 'animals', { kind: 'hedgehog', coat: ['#7a5238', '#fbe7cc', '#4a2f22'], outfit: 'chef', wear: ['#fbfaf6', '#4f9a45', '#4f9a45'], prop: 'cookie', scene: 'forest', eyes: 'button', magic: 'leaves', mood: 'shy', iris: 'deep', power: 'leafwhirl', cheek: 'rosy', cheekColour: '#f2849a' }),
    p('otter', 'Otter', 'animals', { kind: 'otter', coat: ['#8a5c3e', '#f3dfc4', '#4a2f22'], outfit: 'pirate', wear: ['#2f93d8', '#2f3550', '#f0b429'], hat: 'sailor', hatWear: ['#2f3550', '#f0b429', '#f0b429'], prop: 'telescope', magic: 'bubbles', scene: 'sea', mood: 'silly', iris: 'deep', power: 'splash' }),
    p('squirrel', 'Squirrel', 'animals', { kind: 'squirrel', coat: ['#a4552f', '#fbe9d2', '#6a2f1c'], outfit: 'tunic', wear: ['#4f9a45', '#8a5636', '#f0b429'], prop: 'paintbrush', propWear: ['#f0b429', '#3f62d6', '#ffffff'], hat: 'beret', hatWear: ['#dc4540', '#a8323a', '#f0b429'], scene: 'forest', magic: 'leaves', mood: 'curious', iris: 'deep', power: 'leafwhirl' }),
    p('penguin', 'Penguin', 'animals', { kind: 'penguin', coat: ['#3d4c78', '#fdfbf8', '#f5a52a'], outfit: 'plumage', wear: ['#dc4540', '#f7efe2', '#dc4540'], hat: 'beanie', hatWear: ['#2f93d8', '#f7efe2', '#f0b429'], prop: 'snowglobe', propWear: ['#dc4540', '#ffffff', '#ffffff'], magic: 'snow', scene: 'snow', eyes: 'big', mood: 'shy', iris: 'deep', power: 'blizzard', cheek: 'rosy', cheekColour: '#f2849a' })
];
export const presetById = (id) => PRESETS.find((x) => x.id === id) || PRESETS[0];
export const PRESET_GROUPS = [['magic', 'Magic folk'], ['brave', 'Brave hearts'], ['jobs', 'Dream jobs'], ['animals', 'Animals'], ['legends', 'Legends']];
