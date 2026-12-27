// features/homeHouse/classTalk.mjs: what the heroes of a class say to each other at home. Little talks of two to four
// lines: about what really happened (stars, the diary, homework, the road, a birthday, a familiar…) and, in between,
// jokes, riddles and small games. Never marks, never why somebody is away, never a note of the teacher's, never who has
// the fewest of anything. The youngest leagues (`gentle`) hear no numbers and no places. Teasing is always between
// friends and ends in a laugh. Pure.
//
// A talk = { id, by?: the child who must say the first line, about?: a child it is about (never one of the speakers),
//            real: from the school's records, lines: [[who (0 or 1), words, act, face]] }

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const cut = (text, most = 30) => { const t = String(text || '').replace(/\s+/g, ' ').trim(); if (t.length <= most) return t; const at = t.lastIndexOf(' ', most - 1); return `${t.slice(0, at > most * 0.5 ? at : most - 1).replace(/[\s,.;:–-]+$/, '')}…`; };
const inDays = (n) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
const talk = (id, lines, more = {}) => ({ id, lines, real: true, ...more });

/** Everything there is to say about this class today. */
export function realTalks(f) {
    const out = []; const g = Boolean(f.gentle); const here = (f.kids || []).filter((k) => !k.away);
    const add = (...a) => out.push(talk(...a));
    here.forEach((k) => {
        const me = { by: k.id }; const of = { about: k.id };
        if (k.hero) {
            add(`hero-${k.id}`, [[0, 'I am the Hero of the Day!', 'proud', 'joy'], [1, 'Hooray! You earned it!', 'clap', 'joy'], [0, 'Tomorrow it can be you!', 'point', 'rest']], me);
            add(`hero-of-${k.id}`, [[0, `Did you see ${k.first}'s crown?`, 'whisper', 'wow'], [1, 'Hero of the Day! So shiny!', 'explain', 'joy']], of);
        }
        if (k.starsToday > 0) {
            add(`stars-${k.id}`, g ? [[0, 'Look! I got a star today!', 'hop', 'joy'], [1, 'Wow! Well done!', 'clap', 'joy']] : [[0, `${many(k.starsToday, 'star')} for me today!`, 'cheer', 'joy'], [1, 'High five!', 'five', 'joy']], me);
            if (k.reason) add(`why-${k.id}`, [[0, `${k.first} got a star for ${k.reason}.`, 'explain', 'rest'], [1, 'I saw it! It was great!', 'nod', 'joy'], [0, 'I want to try that too!', 'hop', 'joy']], of);
        }
        if (k.level > 0 && k.calling) add(`level-${k.id}`, g ? [[0, `I am a ${k.calling}!`, 'proud', 'joy'], [1, 'Show me! Show me!', 'hop', 'wow'], [0, 'Watch this!', 'power', 'joy']] : [[0, `${k.calling}, level ${k.level}!`, 'proud', 'fierce'], [1, 'What can you do now?', 'look', 'wow'], [0, 'Watch this!', 'power', 'joy'], [1, 'Whoa!', 'startle', 'wow']], me);
        if (k.levelUp) add(`choose-${k.id}`, [[0, 'I can choose a new skill!', 'cheer', 'joy'], [1, 'Which one? Which one?', 'hop', 'wow'], [0, 'Hmm… let me think!', 'nod', 'rest']], me);
        if (k.pet) {
            add(`pet-${k.id}`, [[0, `${k.pet} ate my snack again!`, 'explain', 'wow'], [1, 'Ha! What a hungry friend!', 'laugh', 'joy']], me);
            add(`pet2-${k.id}`, [[0, `Can I play with ${k.pet}?`, 'lean', 'rest'], [1, 'Me too! Me too!', 'hop', 'joy']], of);
        } else if (k.egg) add(`egg-${k.id}`, [[0, 'Shh! I think my egg moved!', 'whisper', 'wow'], [1, 'Really? Is it hatching?', 'startle', 'wow'], [0, 'Not yet. Soon!', 'giggle', 'joy']], me);
        if (k.birthday === 0) add(`cake-${k.id}`, [[0, 'It is my birthday today!', 'cheer', 'joy'], [1, 'Happy birthday! Where is the cake?', 'five', 'joy'], [0, 'I ate it. Only joking!', 'laugh', 'joy']], me);
        else if (k.birthday > 0 && k.birthday < 8) add(`cake-${k.id}`, [[0, `My birthday is ${g ? 'very soon' : inDays(k.birthday)}!`, 'hop', 'joy'], [1, 'Hooray! I love cake!', 'cheer', 'joy']], me);
        if (k.seal) add(`seal-${k.id}`, [[0, `I got a new seal: ${cut(k.seal, 24)}!`, 'raise', 'joy'], [1, 'It looks great in your book!', 'nod', 'joy']], me);
        if (k.boon) add(`boon-${k.id}`, [[0, `${k.first} got the Teacher Boon!`, 'explain', 'wow'], [1, 'Bravo! That is special!', 'clap', 'joy']], of);
        if (!g && k.gold >= 15) add(`gold-${k.id}`, [[0, `I have ${k.gold} Gold!`, 'proud', 'joy'], [1, 'Are you going to the Market?', 'look', 'wow'], [0, 'Maybe. Or maybe I will save it.', 'nod', 'rest']], me);
        if (k.wears) add(`wears-${k.id}`, [[0, `Do you like my ${k.wears}?`, 'spin', 'joy'], [1, 'I love it! Can I try it on?', 'clap', 'joy'], [0, 'Hmm… for one minute!', 'giggle', 'joy']], me);
    });
    if (f.starsToday > 0) add('today', g ? [[0, 'We got stars today!', 'cheer', 'joy'], [1, 'Our class is great!', 'clap', 'joy']] : [[0, `${many(f.starsToday, 'star')} for our class today!`, 'explain', 'joy'], [1, 'And the day is not over yet!', 'cheer', 'joy']]);
    const r = f.road;
    if (r) {
        if (r.through) add('road', [[0, 'We went through the Portal!', 'cheer', 'joy'], [1, 'I still feel the magic!', 'spin', 'joy']]);
        else if (r.next) add('road', g ? [[0, `Are we near ${r.next}?`, 'look', 'rest'], [1, 'A little more! Come on!', 'point', 'joy']] : [[0, `${many(r.left, 'more star')} to ${r.next}!`, 'point', 'rest'], [1, 'We can do it this week!', 'cheer', 'joy'], [0, 'Yes! All together!', 'five', 'joy']]);
    }
    if (f.homework) add('homework', [[0, 'Did you do your homework?', 'lean', 'rest'], [1, 'Yes! Well… nearly.', 'giggle', 'joy'], [0, cut(f.homework, 44), 'explain', 'rest'], [1, 'Oh! I can do that!', 'nod', 'joy']]);
    if (f.test) add('test', g ? [[0, 'Let us practise together!', 'explain', 'joy'], [1, 'Good idea! You start.', 'nod', 'joy']] : [[0, `The test is ${inDays(f.test.inDays)}.`, 'explain', 'rest'], [1, 'Do not worry. I will help you.', 'lean', 'tender'], [0, 'Thanks! You ask, I answer.', 'nod', 'joy']]);
    if (f.diary?.title) add('diary', [[0, `Remember “${cut(f.diary.title, 28)}”?`, 'explain', 'joy'], [1, 'That was a good day!', 'laugh', 'joy']]);
    (f.soon || []).slice(0, 3).forEach((s, i) => add(`soon-${i}`, [[0, `${cut(s.title, 26)} ${/s$/.test(s.title) && !/ss$/.test(s.title) ? 'are' : 'is'} ${g && s.inDays > 1 ? 'soon' : inDays(s.inDays)}!`, 'hop', 'joy'], [1, 'I cannot wait!', 'cheer', 'joy']]));
    if (f.bounty) add('bounty', [[0, `A bounty! ${cut(f.bounty, 26)}`, 'point', 'wow'], [1, 'Quick! Everybody together!', 'cheer', 'fierce']]);
    if (f.word) add('word', [[0, `Our story has a new word: ${cut(f.word, 16)}!`, 'explain', 'rest'], [1, 'I have an idea for a sentence!', 'raise', 'joy']]);
    if (f.quiz) add('quiz', [[0, 'It is quiz day!', 'cheer', 'joy'], [1, 'I am ready. Are you?', 'proud', 'fierce'], [0, 'I was born ready!', 'laugh', 'joy']]);
    if (f.guilds?.length) add('guild', [[0, `Go, ${f.guilds[0]}!`, 'raise', 'joy'], [1, f.guilds[1] ? `No, no! Go, ${f.guilds[1]}!` : 'We are the best team!', 'cheer', 'joy'], [0, 'Friends first!', 'five', 'joy']]);
    const sky = { rain: [['Listen to the rain!', 'look', 'rest'], ['I love it. It is so cosy here.', 'sway', 'joy']], snow: [['Look! It is snowing!', 'point', 'wow'], ['Let us make a snowman later!', 'hop', 'joy']], storm: [['Was that thunder?', 'startle', 'wow'], ['Do not be afraid. I am here.', 'lean', 'tender']], fog: [['I cannot see the mill!', 'look', 'wow'], ['The fog ate it!', 'giggle', 'joy']], clear: [['What a beautiful day!', 'look', 'joy'], ['The sun says hello!', 'wave', 'joy']] }[f.sky];
    if (sky && !(f.night && f.sky === 'clear')) add('sky', sky.map(([w, a, m], i) => [i, w, a, m]));
    if (f.night) add('night', [[0, 'Look at all the stars!', 'point', 'wow'], [1, 'I can count them. One, two…', 'explain', 'joy'], [0, 'You will be here all night!', 'laugh', 'joy']]);
    if (f.lesson === 'soon') add('lesson', [[0, 'The lesson starts soon!', 'explain', 'rest'], [1, 'Where is my pencil?', 'startle', 'wow'], [0, 'It is behind your ear!', 'laugh', 'joy']]);
    if (f.lesson === 'past') add('lesson', [[0, 'What a lesson!', 'cheer', 'joy'], [1, 'Can we do it again?', 'hop', 'joy']]);
    if (f.teacher) add('teacher', [[0, `Shh! ${cut(f.teacher, 20)} can hear us!`, 'whisper', 'wow'], [1, 'Hello, teacher!', 'wave', 'joy']]);
    return out;
}

/** Talks that fit any day: jokes, riddles, small games and friendly teasing. Easy ones first; the last list is for bigger children. */
const EASY = [
    ['Knock, knock!', 'Who is there?', 'Boo!', 'Boo who?|Do not cry!'], ['I am a dragon! Roar!', 'You are a very small dragon!', 'Roar?'], ['Can you do this?', 'Easy! Look at me!'], ['Your hair is funny today!', 'Your hair is funny every day!', 'Ha ha! True!'],
    ['What is your favourite colour?', 'Rainbow!', 'That is not one colour!'], ['I can jump very high!', 'Show me!'], ['Do you want to be my friend?', 'I am your friend!', 'Hooray!'], ['I am hungry!', 'You are always hungry!'],
    ['One, two, three…', 'Four, five, six!', 'Seven, eight, nine, ten!'], ['Hello! How are you?', 'I am fine, thank you!'], ['What does a cow say?', 'Moo!', 'And a cat?|Meow!'], ['I can see something green!', 'Is it a frog?', 'No! It is your nose!'],
    ['Tag! You are it!', 'Hey! Come back!'], ['Can you keep a secret?', 'Yes!', 'I like English!'], ['I have a joke!', 'Tell me!', 'I forgot it!'], ['Look, I am a statue.', 'Statues do not talk!', 'Oops!'],
    ['My shoes are on the wrong feet!', 'But those are your feet!'], ['Let us sing!', 'La la la!'], ['You are very good at drawing!', 'Thank you! You are kind!'], ['Copy me!', 'Copy me!', 'Stop it!|Stop it!']
];
const BIGGER = [
    ['Why is six afraid of seven?', 'Why?', 'Because seven ate nine!'], ['What has hands but cannot clap?', 'Hmm… a clock!', 'You are too good at this!'], ['What gets wetter as it dries?', 'A towel!', 'How did you know?'], ['Why did the teacher wear sunglasses?', 'I give up!', 'The class was so bright!'],
    ['What has a neck but no head?', 'A bottle!'], ['Which month has 28 days?', 'February!', 'All of them!'], ['What do you call a sleeping dinosaur?', 'What?', 'A dino-snore!'], ['How do you spell “mouse trap” with three letters?', 'C, A, T!'],
    ['Where do pencils go on holiday?', 'Where?', 'To Pencil-vania!'], ['What kind of tree fits in your hand?', 'A palm tree!'], ['What do you call a bear with no teeth?', 'What?', 'A gummy bear!'], ['I bet you cannot stay quiet for ten seconds.', 'Of course I can!', 'You just lost!'],
    ['I finished my book last night!', 'The whole book?', 'The whole page. A big page!'], ['Say a word that starts with S!', 'Spaghetti!', 'Now I am hungry.'], ['My dog ate my homework.', 'You do not have a dog!', 'Well… he ran away.'], ['Quick! What is the past of “go”?', 'Went!', 'And “went” the past of?|“Goed”! Only joking!'],
    ['I will be famous one day.', 'For what?', 'For being late!'], ['You talk in your sleep, you know.', 'Do I? What do I say?', 'Irregular verbs!'], ['Rock, paper, scissors?', 'Go! One, two, three!', 'Again! That did not count!'], ['If you could fly, where would you go?', 'To the Crystal Realm!', 'Take me with you!'],
    ['Would you rather be invisible or very strong?', 'Invisible!', 'Where did you go?'], ['You are stepping on my shadow!', 'Sorry, shadow!'], ['Can you say it fast? She sells sea shells!', 'She shells… no! Again!', 'Ha ha! Nobody can!'], ['I have a great idea.', 'Oh no. Not again!', 'This one is safe. I think.']
];
const ACTS = [['explain', 'rest'], ['look', 'wow'], ['laugh', 'joy'], ['giggle', 'joy']];
/** A bank line may hold "his answer|her last word". */
export function anyTalks({ gentle = false } = {}) {
    return [...EASY, ...(gentle ? [] : BIGGER)].map((words, n) => ({
        id: `any-${n}`, real: false,
        lines: words.flatMap((w, i) => w.split('|').map((part, j) => [(i + j) % 2, part, ...(i + 1 === words.length ? ACTS[2 + (j % 2)] : ACTS[i % 2])]))
    }));
}

/**
 * What the teacher's own figure says when it looks in: 0 = the teacher, 1 = the child; with `crowd` a few children
 * answer together. Always kind, always something the child did well; never a mark, and no numbers for the youngest.
 */
export function teacherTalks(f) {
    const out = []; const g = Boolean(f.gentle); const add = (id, lines, more) => out.push({ ...talk(id, lines), ...more });
    (f.kids || []).filter((k) => !k.away).forEach((k) => {
        const me = { by: k.id, real: true }; const n = cut(k.first, 16);
        if (k.hero) add(`t-hero-${k.id}`, [[0, `Our Hero of the Day! Bravo, ${n}!`, 'clap', 'joy'], [1, 'Thank you, teacher!', 'proud', 'joy']], me);
        if (k.starsToday > 0) add(`t-star-${k.id}`, [[0, k.reason ? `${n}, I loved your ${k.reason} today!` : `Well done today, ${n}!`, 'explain', 'joy'], [1, 'I tried my best!', 'hop', 'joy'], [0, 'I saw it. High five!', 'five', 'joy']], me);
        if (k.levelUp) add(`t-skill-${k.id}`, [[0, `${n}, a new skill is waiting for you!`, 'explain', 'joy'], [1, 'Really? Can I choose it?', 'hop', 'wow'], [0, 'Of course! Think well.', 'nod', 'rest']], me);
        if (k.birthday === 0) add(`t-cake-${k.id}`, [[0, `Happy birthday, ${n}!`, 'cheer', 'joy'], [1, 'You remembered!', 'hop', 'wow'], [0, 'I never forget a cake!', 'laugh', 'joy']], me);
        if (k.seal) add(`t-seal-${k.id}`, [[0, `A new seal, ${n}! I am proud of you.`, 'nod', 'joy'], [1, 'It is my favourite one!', 'raise', 'joy']], me);
        if (k.pet) add(`t-pet-${k.id}`, [[0, `How is ${cut(k.pet, 16)} today?`, 'lean', 'rest'], [1, 'Hungry! Always hungry!', 'laugh', 'joy']], me);
        if (k.calling) add(`t-class-${k.id}`, [[0, `Show me what a ${k.calling} can do!`, 'look', 'rest'], [1, 'Watch this, teacher!', 'power', 'fierce'], [0, 'Wow! Mind the lamp!', 'startle', 'wow']], me);
    });
    const all = { crowd: true };
    if (f.starsToday > 0) add('t-today', [[0, g ? 'You were wonderful today!' : `${many(f.starsToday, 'star')} today! Wonderful!`, 'clap', 'joy'], [1, 'Hooray for us!', 'cheer', 'joy']], { ...all, real: true });
    if (f.homework) add('t-homework', [[0, 'Who did the homework?', 'raise', 'rest'], [1, 'Me! Me! Me!', 'raise', 'joy'], [0, 'I am so proud of you!', 'clap', 'joy']], { ...all, real: true });
    if (f.road?.next && !f.road.through) add('t-road', [[0, `Next stop: ${f.road.next}!`, 'point', 'joy'], [1, 'Come on! We can do it!', 'cheer', 'fierce']], { ...all, real: true });
    if (f.test) add('t-test', [[0, g ? 'Shall we practise together?' : `The test is ${inDays(f.test.inDays)}. Ready?`, 'explain', 'rest'], [1, 'Ready, teacher!', 'cheer', 'joy'], [0, 'I believe in you!', 'nod', 'joy']], { ...all, real: true });
    [
        ['What is the opposite of “big”?', 'Small!', 'Very good!'], ['What day is it today?', 'The best day!', 'Ha ha! I agree!'], ['What do we say in the morning?', 'Good morning, teacher!', 'So polite!'], ['Who is ready for an adventure?', 'We are!', 'Then let us go!'],
        ['Can you whisper?', 'YES!', 'Hmm… nearly!'], ['One, two, three, eyes on me!', 'One, two, eyes on you!', 'Perfect!'],
        ...(g ? [] : [['What is the past of “bring”?', 'Brought!', 'Excellent!'], ['Which word has all the letters?', 'Alphabet!', 'You are too clever!'], ['Who ate my chalk?', 'It was not us!', 'It was a mouse, then.'], ['Shall I tell a joke?', 'Oh no! Not again!', 'Too late! Knock, knock!']])
    ].forEach(([a, b, c], i) => add(`t-any-${i}`, [[0, a, 'explain', 'rest'], [1, b, i % 2 ? 'cheer' : 'raise', 'joy'], [0, c, i % 3 ? 'clap' : 'laugh', 'joy']], { ...all, real: false }));
    return out;
}

/** What the whole class calls out together, or one child to the room. */
export function shouts(f) {
    const g = Boolean(f.gentle); const morning = f.hour < 12; const evening = f.hour >= 18;
    return {
        hello: [`Good ${morning ? 'morning' : evening ? 'evening' : 'afternoon'}, teacher!`, 'Hello, teacher!', 'You are here! Hooray!', 'Welcome home!'],
        cheer: [f.name ? `Go, ${cut(f.name, 18)}!` : 'Go, team!', 'We are a great team!', 'Hip hip hooray!', ...(f.road?.next && !g ? [`Next stop: ${f.road.next}!`] : [])],
        lookin: ['Hello, everybody!', 'How are my heroes?', 'What a happy room!', 'May I come in?'], lookback: ['Teacher! You came!', 'Come and play!', 'Look who is here!', 'Hello, teacher!'], lookout: ['Keep it up, heroes!', 'See you soon!', 'I will be back!', 'Be good to each other!'], teacher: ['Hello, my heroes!', 'I am so proud of you!', 'What a team!', 'Yes? I am listening!'],
        photo: ['Say cheese!', 'Everybody smile!'], found: ['Found you!', 'I see you!'], oops: ['Oops! Sorry!', 'Catch!', 'Almost!'], sneeze: ['Atchoo!', 'Bless you!'], freeze: ['Freeze!', 'You moved!'], book: ['Listen to this!', 'What happens next?'], sing: ['La la la!'], count: ['', 'Three… two… one…'],
        tap: ['Hello!', 'Hi, teacher!', 'That tickles!', 'Look what I can do!', 'I am ready!', 'Yes, teacher?']
    };
}

/** How long a line stays up, in seconds: time to read it aloud, slowly. */
export const readingTime = (words) => Math.min(4.2, 1.35 + String(words).length * 0.052);

/** Hands out talks: what really happened comes first and often, and nothing is heard again before the rest has been said. */
export function createTalker(facts, random = Math.random) {
    let real = []; let any = []; let last = ''; let turn = 0; let known = facts;
    const mix = (list) => list.map((t) => [random(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    const fits = (t, pair) => (!t.by || pair.includes(t.by)) && (!t.about || !pair.includes(t.about));
    const take = (from, make, pair) => {
        let list = from; let i = list.findIndex((t) => fits(t, pair) && t.id !== last); if (i < 0) { const fresh = mix(make()); list = [...list, ...fresh.filter((t) => !list.some((o) => o.id === t.id))]; i = list.findIndex((t) => fits(t, pair) && t.id !== last); }
        if (i < 0) return [null, list]; const t = list[i]; return [t, list.filter((_, n) => n !== i)];
    };
    return {
        /** New facts (a star was given): old talks are forgotten. */
        tell(next) { known = next; real = []; },
        /** The child a waiting piece of real news belongs to, so the right ones can be brought together. */
        wants() { if (!real.length) real = mix(realTalks(known)); return real.find((t) => t.by)?.by || ''; },
        /** A talk for these two, already in the right order: { talk, first } (`first` = who begins). */
        next(a, b) {
            const pair = [a, b]; turn += 1; let t = null;
            if (turn % 3 !== 0) [t, real] = take(real, () => realTalks(known), pair);
            if (!t) [t, any] = take(any, () => anyTalks(known), pair);
            if (!t) return null; last = t.id; return { talk: t, first: t.by === b ? b : a };
        }
    };
}
