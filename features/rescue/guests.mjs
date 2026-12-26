/**
 * Carnival guests: the animals in the crowd of the "Ask to discover" mission. One of them hides a stolen
 * colour. Each has things you can ask about; the picture (assets/rescue/guests/<id>.webp, tools/rescue-art/guests.py)
 * shows exactly these. Pure; tests/rescue-missions.test.mjs checks that questions can always find the guest.
 */
export const TRAITS = Object.freeze({
    hat: { word: 'a hat', verb: 'wear' }, glasses: { word: 'glasses', verb: 'wear' }, scarf: { word: 'a scarf', verb: 'wear' }, crown: { word: 'a crown', verb: 'wear' },
    balloon: { word: 'a balloon', verb: 'hold' }, drum: { word: 'a drum', verb: 'hold' }, flower: { word: 'a flower', verb: 'hold' }, lollipop: { word: 'a lollipop', verb: 'hold' },
    ears: { word: 'long ears', verb: 'have' }, wings: { word: 'wings', verb: 'have' }, horns: { word: 'horns', verb: 'have' }, spots: { word: 'spots', verb: 'have' }
});
const G = (id, animal, colour, ...has) => Object.freeze({ id, animal, colour, has: Object.freeze(has) });
export const GUESTS = Object.freeze([
    G('rabbit', 'rabbit', 'white', 'ears', 'hat', 'balloon'), G('owl', 'owl', 'brown', 'wings', 'glasses', 'lollipop'),
    G('frog', 'frog', 'green', 'crown', 'spots', 'drum'), G('fox', 'fox', 'orange', 'scarf', 'flower', 'hat'),
    G('bear', 'bear', 'brown', 'hat', 'drum', 'scarf'), G('cat', 'cat', 'grey', 'glasses', 'balloon', 'scarf'),
    G('goat', 'goat', 'white', 'horns', 'glasses', 'flower'), G('parrot', 'parrot', 'green', 'wings', 'hat', 'drum'),
    G('ladybird', 'ladybird', 'red', 'wings', 'spots', 'crown'), G('donkey', 'donkey', 'grey', 'ears', 'flower', 'spots'),
    G('bull', 'bull', 'brown', 'horns', 'balloon', 'crown'), G('mouse', 'mouse', 'grey', 'scarf', 'lollipop', 'crown')
]);
export const COLOURS = Object.freeze(['white', 'brown', 'green', 'orange', 'grey', 'red']);
export const guestById = (id) => GUESTS.find((g) => g.id === id) || null;
/** Does this guest fit the clue ("hat", or a colour)? */
export const fits = (guest, clue) => guest.colour === clue || guest.has.includes(clue);

/** The full question a class of this league should say. */
export function questionFor(clue, league) {
    const t = TRAITS[clue];
    if (!t) return { prejunior: `Is it ${clue}?`, juniorA: `Is it ${clue}?`, juniorB: `Is it ${clue}?`, a: `Is it a ${clue} animal?`, b: `Was it a ${clue} animal?`, c: `Do you remember if it was ${clue}?`, d: `Could you tell me whether it was ${clue}?` }[league];
    const past = { wear: 'wearing', hold: 'holding' }[t.verb];
    if (league === 'prejunior') return `${t.word[0].toUpperCase()}${t.word.slice(1)}?`;
    if (league === 'juniorA' || league === 'juniorB') return `Has it got ${t.word}?`;
    if (league === 'a') return past ? `Is it ${past} ${t.word}?` : `Does it have ${t.word}?`;
    if (league === 'b') return past ? `Was it ${past} ${t.word}?` : `Did it have ${t.word}?`;
    if (league === 'c') return past ? `Do you remember if it was ${past} ${t.word}?` : `Do you remember if it had ${t.word}?`;
    return past ? `Could you tell me whether it was ${past} ${t.word}?` : `Could you tell me whether it had ${t.word}?`;
}
/** The first words, shown as help when the class is stuck. */
export const starterFor = (clue, league) => (league === 'prejunior' ? '' : `${questionFor(clue, league).split(' ').slice(0, league === 'c' || league === 'd' ? 5 : 2).join(' ')} …?`);
/** What Eldhorn answers. */
export function answerFor(yes, clue, league) {
    if (league === 'prejunior') return yes ? 'Yes!' : 'No!';
    const t = TRAITS[clue]; const past = ['b', 'c', 'd'].includes(league);
    const aux = !t ? (past ? ['it was', 'it wasn’t'] : ['it is', 'it isn’t']) : league.startsWith('junior') ? ['it has', 'it hasn’t'] : t.verb === 'have' ? (past ? ['it did', 'it didn’t'] : ['it does', 'it doesn’t']) : past ? ['it was', 'it wasn’t'] : ['it is', 'it isn’t'];
    return yes ? `Yes, ${aux[0]}!` : `No, ${aux[1]}.`;
}
