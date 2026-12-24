// /features/trainingGrounds/howToView.mjs: the How to play picture book, one spread per game.
// Four drawn frames a class can follow without reading, the prize, and a note for the teacher. Pure markup.
import { TRAINING_GAMES } from '../trainingGroundsCore.mjs';
import { emblemSvg, magpieSvg, placeHtml, shipSvg } from './places.mjs';
import { esc, icon } from './bits.mjs';
import { contact, lights, lin, rad, solid } from './paint.mjs';
import { vaultSvg } from './hoardView.mjs';
import { groupSeal, mapSvg } from './mapView.mjs';
import { STONE, tableSvg } from './councilView.mjs';

// The frames share one set of lights, defined in the first frame of the open spread.
const L = 'tghowto';
const DEFS = `<defs>${lights(L, '#2a0f24')}${lin(`${L}b`, ['0 #ffffff', '.7 #fff9ee', '1 #ead6c4'])}${lin(`${L}p`, ['0 #fff9e2', '.6 #f9e6b8', '1 #d8ae6c'], '0 0 1 1')}${lin(`${L}g`, ['0 #fff2b4', '.45 #f4ba3c', '1 #b26c0c'])}${lin(`${L}w`, ['0 #e6ab6c', '.5 #ad6c35', '1 #683717'])}${rad(`${L}h`, ['0 #ffe9a6', '.45 #f2ab4c', '1 #7a3a15'], '.5 .62 .62')}${lin(`${L}s`, ['0 #6fb0ec', '1 #1f5596'])}</defs>`;
const at = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const emo = (e, x, y, s = 34) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${e}</text>`;
const hero = (x, y, skin, coat, mouth = 'M-8 8Q0 15 8 8') => `<g transform="translate(${x} ${y})">${contact(L, 0, 50, 32, 6)}${solid(L, 'v', 'path d="M-26 52C-26 24 26 24 26 52Z"', coat)}<ellipse cy="26" rx="15" ry="5" fill="#2a0f24" opacity=".25"/>${solid(L, 'o', 'circle r="23"', skin)}${solid(L, 'v', 'path d="M-24 0C-28 -34 28 -34 24 0C14 -14 -10 -16 -24 0Z"', '#6b3a26')}<path d="M-15 -17C-8 -24 6 -24 13 -18" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.500" stroke-linecap="round"/><circle cx="-8" cy="1" r="2.800" fill="#3a2036"/><circle cx="8" cy="1" r="2.800" fill="#3a2036"/><circle cx="-8.800" cy="0" r=".9" fill="#fff"/><circle cx="7.200" cy="0" r=".9" fill="#fff"/><path d="${mouth}" fill="none" stroke="#8a3a3a" stroke-width="2.500" stroke-linecap="round"/></g>`;
const bubble = (x, y, w, h, body, left = true) => { const d = `M12 0H${w - 12}Q${w} 0 ${w} 12V${h - 12}Q${w} ${h} ${w - 12} ${h}H${left ? 42 : w - 22}L${left ? 20 : w - 18} ${h + 16}L${left ? 24 : w - 42} ${h}H12Q0 ${h} 0 ${h - 12}V12Q0 0 12 0Z`; return `<g transform="translate(${x} ${y})"><path d="${d}" fill="#2a0f24" opacity=".24" transform="translate(2 5)"/><path d="${d}" fill="url(#${L}b)"/>${body}</g>`; };
const words = (t, x, y, s = 17) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" class="tg-frame__say">${t}</text>`;
const hollow = (x, y, body) => `<g transform="translate(${x} ${y})">${solid(L, 'v', 'ellipse rx="34" ry="37"', '#a5673a')}<ellipse rx="28" ry="31" fill="#3d1c0e"/><ellipse cy="2" rx="27" ry="29" fill="url(#${L}h)"/>${body}</g>`;
const mark = (x, y, r, c) => `${contact(L, x + 1, y + 4, r * 1.25, r * 1.1)}${solid(L, 'o', `circle cx="${x}" cy="${y}" r="${r}"`, c)}<path d="M${x - 8} ${y}l6 7l10 -13" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`;
const tick = (x, y) => mark(x, y, 17, '#1f9e72');
const stone = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${STONE}</g>`;
const sheet = (x, y, w, h, body = '') => { const d = `M0 4L${w * 0.4} 0L${w} 5L${w - 4} ${h}L${w * 0.5} ${h - 4}L3 ${h}Z`; return `<g transform="translate(${x} ${y})"><path d="${d}" fill="#2a0f24" opacity=".26" transform="translate(3 6)"/><path d="${d}" fill="url(#${L}p)"/>${body}</g>`; };
const lines = (w, n, y = 24) => Array.from({ length: n }, (_, i) => `<path d="M14 ${y + i * 15}H${w - 14 - (i === n - 1 ? 26 : 0)}" stroke="#a4705a" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`).join('');
const rays = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`;
const cross = '<path d="M44 12l22 18M66 12l-22 18" stroke="#d63a52" stroke-width="5" stroke-linecap="round"/>';
const rod = (d) => `<path d="${d}" fill="#2a0f24" opacity=".22" transform="translate(2 5)"/><path d="${d}" fill="url(#${L}w)"/>`;

const FRAMES = {
    hoard: [['#c98450', '#6d3818'], [
        `${hollow(56, 72, emo('👑', 0, 13))}${hollow(140, 60, emo('🔔', 0, 13))}${hollow(222, 72, emo('🍎', 0, 13))}${contact(L, 140, 134, 60, 24)}${solid(L, 'v', 'path d="M88 128Q140 92 192 128Q140 160 88 128Z"', '#fffaf2')}${solid(L, 'o', 'circle cx="140" cy="128" r="14"', '#35b3b8')}<circle cx="140" cy="128" r="6" fill="#10243a"/><circle cx="135" cy="123" r="3" fill="#fff"/>`,
        `${at(magpieSvg(), 44, 12, 200, 142)}${rays('M18 46H52M10 78H40M24 110H54')}`,
        `${hollow(222, 100, `<text y="16" font-size="42" text-anchor="middle" class="tg-frame__say">?</text>`)}${hero(62, 118, '#f2c49a', '#35b3b8')}${bubble(82, 16, 110, 46, words('The bell!', 55, 30))}`,
        `<g transform="rotate(-7 140 80)"><rect x="96" y="22" width="94" height="126" rx="14" fill="#2a0f24" opacity=".28"/><rect x="92" y="14" width="94" height="126" rx="14" fill="url(#${L}g)"/><rect x="96" y="18" width="86" height="118" rx="11" fill="url(#${L}b)"/>${emo('🔔', 139, 82, 50)}${words('bell', 139, 116, 21)}</g>${tick(196, 126)}`
    ]],
    map: [['#6a7bdc', '#232f7c'], [
        sheet(32, 12, 216, 136, `<text x="108" y="62" font-size="52" text-anchor="middle" class="tg-frame__say">?</text>${emo('🐬', 40, 112, 32)}${emo('🦑', 86, 112, 32)}${emo('🐋', 132, 112, 32)}${emo('🦭', 178, 112, 32)}`),
        `<path d="M46 40H234V120H46Z" fill="url(#${L}p)"/><path d="M46 46H234V54H46Z" fill="#7a4a18" opacity=".22"/>${rod('M36 28H244Q249 37 244 46H36Q31 37 36 28Z')}${rod('M36 114H244Q249 123 244 132H36Q31 123 36 114Z')}${at(groupSeal(1), 108, 48, 64, 64)}`,
        `${hero(52, 118, '#c98a5c', '#f59a1c')}${hero(228, 118, '#f2c49a', '#6f5be0')}${bubble(48, 10, 84, 40, emo('🐬', 24, 30, 24) + cross)}${bubble(148, 24, 84, 40, emo('🐋', 24, 30, 24) + cross, false)}`,
        `<path d="M-10 126Q70 108 140 126T290 122V170H-10Z" fill="url(#${L}s)"/><path d="M-10 126Q70 108 140 126T290 122" fill="none" stroke="#dcefff" stroke-opacity=".8" stroke-width="2"/>${solid(L, 'v', 'path d="M116 126C124 88 242 82 258 126Z"', '#ffe3a4')}${solid(L, 'v', 'path d="M128 118C138 90 230 86 246 118Q188 126 128 118Z"', '#b4da6c')}${emo('🦑', 188, 96, 50)}${at(shipSvg(), 18, 40, 94, 88)}`
    ]],
    council: [['#fff0cc', '#cf9f5c'], [
        `<path d="M47 32H239V128L143 146L47 128Z" fill="#2a0f24" opacity=".22"/><path d="M44 26H236V122L140 140L44 122Z" fill="url(#${L}b)"/>${rod('M34 14H246Q251 23 246 32H34Q29 23 34 14Z')}${emo('🚂', 86, 100, 42)}${emo('⛵', 194, 100, 42)}<text x="140" y="96" font-size="34" text-anchor="middle" class="tg-frame__say">?</text>`,
        `${hero(98, 96, '#f2c49a', '#17826a')}${stone(178, 92, 1.5)}${rays('M178 30V16M224 50l11 -10M232 92h15M132 46l-10 -9')}`,
        `${hero(52, 120, '#c98a5c', '#4a63b8')}${hero(228, 120, '#f2c49a', '#17826a')}${bubble(34, 14, 94, 42, emo('🚂', 47, 31, 28))}${bubble(140, 14, 118, 42, `${words('You like', 40, 27, 15)}${emo('🚂', 92, 31, 26)}`, false)}`,
        `${hero(48, 104, '#c98a5c', '#4a63b8', 'M-7 10H7')}${hero(232, 104, '#f2c49a', '#17826a')}${stone(140, 92, 1.1)}${rays('M96 52Q140 22 182 50M182 50l-4 -16M182 50l-17 0')}`
    ]],
    story: [['#f0a0b4', '#9c3862'], [
        `<path d="M36 58H248V118H36L52 88Z" fill="#2a0f24" opacity=".25"/><path d="M34 52H246V112H34L50 82Z" fill="url(#${L}g)"/><path d="M40 55H243" stroke="#fffbe0" stroke-width="1.500"/>${words('brave', 146, 92, 34)}${mark(62, 40, 19, '#d63a76')}`,
        `${hero(58, 118, '#f2c49a', '#d63a76')}${bubble(82, 12, 178, 58, words('The brave owl', 89, 26, 18) + words('opened the door…', 89, 47, 18))}`,
        `${sheet(40, 14, 150, 132, lines(150, 6, 28))}<path d="M154 132C172 82 204 40 248 26C246 72 218 114 176 126Z" fill="#2a0f24" opacity=".2"/><path d="M150 126C166 76 200 32 244 18C244 66 214 108 172 120Z" fill="url(#${L}b)"/><path d="M244 18C244 66 214 108 172 120L160 122C184 92 210 56 244 18Z" fill="#e9a9c0"/><path d="M148 133C170 90 200 58 240 22" fill="none" stroke="#a8602a" stroke-width="2.500" stroke-linecap="round"/>`,
        `${contact(L, 140, 138, 122, 12)}<path d="M140 46C108 28 60 28 26 40V136C62 124 108 126 140 142C172 126 218 124 254 136V40C220 28 172 28 140 46Z" fill="#a42c60"/><path d="M140 40C108 22 62 22 30 34V130C62 118 108 120 140 136Z" fill="url(#${L}b)"/><path d="M140 40C172 22 218 22 250 34V130C218 118 172 120 140 136Z" fill="url(#${L}b)"/><path d="M140 40C130 34 122 31 114 29V121C124 123 132 128 140 136C148 128 156 123 166 121V29C158 31 150 34 140 40Z" fill="#7a4a2a" opacity=".22"/>${emo('🦉', 78, 96, 46)}<path d="M172 58H232M172 74H232M172 90H214" stroke="#a4705a" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`
    ]]
};
const HOW_TO = {
    story: {
        goal: 'Write one storybook together, a page at a time.',
        steps: [
            ['Pick the Word of the Day', 'Choose a word and lock it in. Every new sentence must use it.'],
            ['Say the next sentence', 'One hero says what happens next in the story, using the word.'],
            ['Add the page', 'Type it in and the page gets its own picture. Stuck? Draw a Twist card.'],
            ['Reveal and talk', 'Show the page to the class and talk about the three questions.']
        ],
        win: 'Every page the class adds makes the storybook grow.',
        keep: 'The first page of the day ties a knot. Press The End to bind the book for the storybook shelf. You can print it or hear it read aloud.',
        tip: 'A new book? Draw a Story Spark (a hero, a place and a problem) for the first page. Lock the word before anyone writes, and let a different hero own each sentence.'
    },
    hoard: {
        goal: 'Remember the hoard, then spot what the magpie changed.',
        steps: [
            ['Watch in silence', 'Look at every treasure while the fuse burns. No talking!'],
            ['Whoosh!', 'The magpie swoops past. It steals a treasure, slips a new one in, or swaps two around.'],
            ['What changed?', 'Talk together and agree. Use the sentence starters to say it in English.'],
            ['Turn the cards', 'Name every treasure the magpie touched and the hoard is sealed.']
        ],
        win: 'Name everything the magpie changed to light a rune on the vault.',
        keep: 'Eight runes seal the vault. Then a new, harder vault opens.',
        tip: 'Pick a treasure chest that matches your unit (the farm, the kitchen, space…) or turn on “Add this lesson’s words”. Three rounds: What vanished?, Who sneaked in? and, from Junior B, What moved? As the vault fills, the hoard grows.'
    },
    map: {
        goal: 'Every group holds one clue. Only together can you find the answer.',
        steps: [
            ['Read the riddle', 'Read the story line aloud. Everyone sees the question and the possible answers.'],
            ['Get your scrap', 'Each group secretly reads its own clue. Keep it in your group!'],
            ['Share the clues', '“Our clue says… So it isn’t the…” Each clue rules out one answer.'],
            ['Choose together', 'Pick the one answer left. You have two tries.']
        ],
        win: 'The right answer brings back a piece of the map.',
        keep: 'Six riddles tell one adventure and restore the whole map. It goes to the Map Chest.',
        tip: 'Ask one speaker per group to share the clue, then tap Cross it out. A lost riddle is not wasted: the next try takes a side path. For Pre-Junior, every scrap has a picture to read aloud. Prefer cards? Print the scraps.'
    },
    council: {
        goal: 'Share your ideas, listen well, and let every voice be heard.',
        steps: [
            ['Hear the question', 'Would you rather, a dilemma, a royal decree… There is no wrong answer.'],
            ['Hold the Speaking Stone', 'Only the hero holding the stone speaks. Everyone else listens.'],
            ['Echo, then share', 'First say one thing the last speaker said. Then give your idea.'],
            ['No interrupting', 'Wait for the stone. When you finish, pass it on.']
        ],
        win: 'Everyone echoed and nobody interrupted? A candle is lit.',
        keep: 'Six candles make a banner for the Hall of Banners.',
        tip: 'A real object makes a great Speaking Stone. Tap They echoed for each echo and Interrupted if someone speaks out of turn. End with a Kingdom Vote if you like. You always have the last word.'
    }
};

const bookSvg = `<svg viewBox="0 0 200 160" aria-hidden="true" focusable="false"><defs>${lights('tgprize', '#33081f')}${lin('tgprizeg', ['0 #fff6c8', '.5 #ffcf5c', '1 #c47c12'])}</defs>${contact('tgprize', 100, 146, 94, 11)}${[['M22 118H178V144H22Z', '#5fb3c9', 122], ['M34 90H186V116H34Z', '#f6c14b', 94]].map(([d, c, y]) => `${solid('tgprize', 'v', `path d="${d}"`, c)}<path d="M${y > 100 ? 30 : 42} ${y}H${y > 100 ? 174 : 182}V${y + 16}H${y > 100 ? 30 : 42}Z" fill="#fff4da"/><path d="M${y > 100 ? 30 : 42} ${y + 4}H${y > 100 ? 174 : 182}M${y > 100 ? 30 : 42} ${y + 8}H${y > 100 ? 174 : 182}M${y > 100 ? 30 : 42} ${y + 12}H${y > 100 ? 174 : 182}" stroke="#c99a62" stroke-opacity=".5"/>`).join('')}<path d="M40 96L156 82L158 87L42 101Z" fill="#fff4da"/>${solid('tgprize', 'v', 'path d="M26 22L142 8L156 82L40 96Z"', '#d63a76')}<path d="M26 22L36 21L50 95L40 96Z" fill="#33081f" opacity=".3"/><path d="M48 30L134 19L144 72L58 83Z" fill="none" stroke="#ffd267" stroke-width="2"/><path d="M95 32l6 12l13 1l-10 9l4 13l-12 -6l-11 8l2 -14l-10 -8l13 -2z" fill="url(#tgprizeg)"/></svg>`;
const PRIZE = {
    hoard: () => vaultSvg(3, { label: 'A vault with three runes lit' }), map: () => mapSvg(3, { label: 'A map with three pieces back' }),
    council: () => tableSvg(3, { label: 'The Round Table with three candles lit' }), story: () => bookSvg
};

/** The How to play book for one game. forClass is the line about this class's league, if known. */
export function howToHtml(gameKey, { forClass = '' } = {}) {
    const game = TRAINING_GAMES[gameKey];
    const how = HOW_TO[gameKey];
    if (!game || !how) return '';
    const [paint, art] = FRAMES[gameKey];
    return `<div class="tg-howto" data-tg-look="${gameKey}" role="dialog" aria-modal="true" aria-labelledby="tg-howto-title" data-tg-howto>
        <div class="tg-howto__veil" data-tg-howto-close></div>
        <article class="tg-howto__book">
            <header class="tg-howto__cover">${placeHtml(gameKey)}
                <span class="tg-howto__emblem">${emblemSvg(gameKey)}</span>
                <div class="tg-howto__names"><p>How to play</p><h2 id="tg-howto-title">${game.name}</h2><p class="tg-howto__goal">${how.goal}</p></div>
                <button type="button" class="gcq-close tg-howto__close" data-tg-howto-close aria-label="Close">${icon('fa-xmark')}</button>
            </header>
            <div class="tg-howto__page">
                <ol class="tg-frames">${how.steps.map(([title, line], i) => `<li class="tg-frame" style="--i:${i}"><span class="tg-frame__pic" aria-hidden="true"><svg viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" focusable="false">${i ? '' : DEFS}<defs>${rad(`${L}bg${i}`, [`0 ${paint[0]}`, `1 ${paint[1]}`], '.5 .36 .8')}</defs><rect width="280" height="160" fill="url(#${L}bg${i})"/>${art[i]}</svg><b>${i + 1}</b></span><strong>${title}</strong><span>${line}</span></li>`).join('')}</ol>
                <section class="tg-prize"><div class="tg-prize__art">${PRIZE[gameKey]()}</div><div><p class="tg-prize__win">${how.win}</p><p>${how.keep}</p>
                    <p class="tg-prize__star"><span class="tg-thread" aria-hidden="true"><span class="sw-knot is-tied"></span><span class="sw-knot is-tied"></span><span class="tg-thread__star">${icon('fa-star')}</span></span><span>${gameKey === 'story' ? 'New pages on two different days' : 'Two rounds won, on two lessons'} = <strong>+0.5 ${game.skillLabel} stars</strong> for the whole class. Vanguards earn extra Gold.</span></p></div></section>
                <aside class="tg-howto__teacher"><h3>For the teacher</h3><p>${how.tip}</p>${forClass ? `<p><strong>${esc(forClass)}</strong></p>` : ''}</aside>
            </div>
            <footer class="tg-howto__foot"><button type="button" class="tg-cta" data-tg-howto-close>${icon('fa-play')}<span>Let’s play!</span></button></footer>
        </article>
    </div>`;
}
