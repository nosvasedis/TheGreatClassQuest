// /features/trainingGrounds/howToView.mjs: the How to play picture book, one spread per game.
// Four drawn frames a class can follow without reading, the prize, and a note for the teacher. Pure markup.
import { TRAINING_GAMES } from '../trainingGroundsCore.mjs';
import { emblemSvg, magpieSvg, placeHtml, shipSvg } from './places.mjs';
import { esc, icon } from './bits.mjs';
import { vaultSvg } from './hoardView.mjs';
import { groupSeal, mapSvg } from './mapView.mjs';
import { tableSvg } from './councilView.mjs';

const at = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const emo = (e, x, y, s = 34) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${e}</text>`;
const hero = (x, y, skin, hair, mouth = 'M-8 9Q0 16 8 9') => `<g transform="translate(${x} ${y})"><path d="M-26 52C-26 26 26 26 26 52Z" fill="${hair}"/><circle r="23" fill="${skin}"/><path d="M-24 0C-28 -34 28 -34 24 0C14 -14 -10 -16 -24 0Z" fill="#5a3020"/><circle cx="-8" cy="2" r="2.600" fill="#2b1a3f" stroke="none"/><circle cx="8" cy="2" r="2.600" fill="#2b1a3f" stroke="none"/><path d="${mouth}" fill="none"/></g>`;
const bubble = (x, y, w, h, body, left = true) => `<g transform="translate(${x} ${y})"><path d="M12 0H${w - 12}Q${w} 0 ${w} 12V${h - 12}Q${w} ${h} ${w - 12} ${h}H${left ? 42 : w - 22}L${left ? 20 : w - 18} ${h + 18}L${left ? 24 : w - 42} ${h}H12Q0 ${h} 0 ${h - 12}V12Q0 0 12 0Z" fill="#fff"/>${body}</g>`;
const words = (t, x, y, s = 17) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" class="tg-frame__say">${t}</text>`;
const hollow = (x, y, body) => `<g transform="translate(${x} ${y})"><ellipse rx="33" ry="36" fill="#3d1c0e"/><ellipse cy="2" rx="27" ry="29" fill="#ffcf73"/>${body}</g>`;
const tick = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#1f9e72"/><path d="M${x - 8} ${y}l6 7l10 -13" fill="none" stroke="#fff" stroke-width="5"/>`;
const stone = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 -6L-4 -28L18 -14L24 10L6 26L-18 20Z" fill="#35cfa0"/><path d="M-22 -6L2 -4L18 -14M2 -4L-4 -28M2 -4L6 26M2 -4L24 10" fill="none"/></g>`;
const sheet = (x, y, w, h, body = '') => `<g transform="translate(${x} ${y})"><path d="M0 4L${w * 0.4} 0L${w} 5L${w - 4} ${h}L${w * 0.5} ${h - 4}L3 ${h}Z" fill="#fdf0cc"/>${body}</g>`;
const lines = (w, n, y = 24) => Array.from({ length: n }, (_, i) => `<path d="M14 ${y + i * 15}H${w - 14 - (i === n - 1 ? 26 : 0)}" stroke-opacity=".4" stroke-width="4"/>`).join('');

const FRAMES = {
    hoard: ['#8d4f27', [
        `${hollow(56, 72, emo('👑', 0, 13))}${hollow(140, 60, emo('🔔', 0, 13))}${hollow(222, 72, emo('🍎', 0, 13))}<path d="M88 128Q140 92 192 128Q140 160 88 128Z" fill="#fff"/><circle cx="140" cy="128" r="14" fill="#35b3b8"/><circle cx="140" cy="128" r="6" fill="#2b1a3f"/>`,
        `${at(magpieSvg(), 44, 12, 200, 142)}<path d="M18 46H52M10 78H40M24 110H54" stroke="#fff" stroke-width="6"/>`,
        `${hollow(222, 100, `<text y="16" font-size="42" text-anchor="middle" class="tg-frame__say">?</text>`)}${hero(62, 118, '#f2c49a', '#35b3b8')}${bubble(82, 16, 110, 46, words('The bell!', 55, 30))}`,
        `<g transform="rotate(-7 140 80)"><rect x="92" y="14" width="94" height="126" rx="14" fill="#fff8e6"/>${emo('🔔', 139, 82, 50)}${words('bell', 139, 116, 21)}</g>${tick(196, 126)}`
    ]],
    map: ['#33439c', [
        sheet(32, 12, 216, 136, `<text x="108" y="62" font-size="52" text-anchor="middle" class="tg-frame__say">?</text>${emo('🐬', 40, 112, 32)}${emo('🦑', 86, 112, 32)}${emo('🐋', 132, 112, 32)}${emo('🦭', 178, 112, 32)}`),
        `<path d="M46 40H234V120H46Z" fill="#fdf0cc"/><path d="M36 28H244V46H36ZM36 114H244V132H36Z" fill="#c98746"/>${at(groupSeal(1), 108, 48, 64, 64)}`,
        `${hero(52, 118, '#c98a5c', '#f59a1c')}${hero(228, 118, '#f2c49a', '#6f5be0')}${bubble(48, 10, 84, 40, emo('🐬', 24, 30, 24) + '<path d="M44 12l22 18M66 12l-22 18" stroke="#d63a52" stroke-width="6"/>')}${bubble(148, 24, 84, 40, emo('🐋', 24, 30, 24) + '<path d="M44 12l22 18M66 12l-22 18" stroke="#d63a52" stroke-width="6"/>', false)}`,
        `<path d="M-10 126Q70 108 140 126T290 122V170H-10Z" fill="#2f6fb8"/><path d="M122 124C130 92 236 86 252 124Z" fill="#cfe08e"/>${emo('🦑', 188, 96, 50)}${at(shipSvg(), 18, 40, 94, 88)}`
    ]],
    council: ['#e8c48c', [
        `<path d="M44 26H236V122L140 140L44 122Z" fill="#fff8e4"/><path d="M34 14H246V32H34Z" fill="#d99a34"/>${emo('🚂', 86, 100, 42)}${emo('⛵', 194, 100, 42)}<text x="140" y="96" font-size="34" text-anchor="middle" class="tg-frame__say">?</text>`,
        `${hero(98, 96, '#f2c49a', '#17826a')}${stone(178, 92, 1.5)}<path d="M178 30V16M224 50l11 -10M232 92h15M132 46l-10 -9" stroke="#fff" stroke-width="6"/>`,
        `${hero(52, 120, '#c98a5c', '#4a63b8')}${hero(228, 120, '#f2c49a', '#17826a')}${bubble(34, 14, 94, 42, emo('🚂', 47, 31, 28))}${bubble(140, 14, 118, 42, `${words('You like', 40, 27, 15)}${emo('🚂', 92, 31, 26)}`, false)}`,
        `${hero(48, 104, '#c98a5c', '#4a63b8', 'M-7 10H7')}${hero(232, 104, '#f2c49a', '#17826a')}${stone(140, 92, 1.1)}<path d="M96 52Q140 22 182 50M182 50l-4 -16M182 50l-17 0" fill="none" stroke="#fff" stroke-width="7"/>`
    ]],
    story: ['#c55a7c', [
        `<path d="M34 52H246V112H34L50 82Z" fill="#ffd267"/>${words('brave', 146, 92, 34)}<circle cx="62" cy="40" r="19" fill="#d63a76"/><path d="M54 40l6 7l11 -13" fill="none" stroke="#fff" stroke-width="5"/>`,
        `${hero(58, 118, '#f2c49a', '#d63a76')}${bubble(82, 12, 178, 58, words('The brave owl', 89, 26, 18) + words('opened the door…', 89, 47, 18))}`,
        `${sheet(40, 14, 150, 132, lines(150, 6, 28))}<path d="M150 126C166 76 200 32 244 18C244 66 214 108 172 120Z" fill="#fff"/><path d="M150 130C172 90 200 62 226 42" fill="none"/>`,
        `<path d="M140 40C108 22 62 22 30 34V130C62 118 108 120 140 136C172 120 218 118 250 130V34C218 22 172 22 140 40Z" fill="#fff8e6"/><path d="M140 40V136"/>${emo('🦉', 84, 96, 46)}<path d="M160 58H230M160 74H230M160 90H212" stroke-opacity=".45"/>`
    ]]
};

const HOW_TO = {
    story: {
        goal: 'Write one storybook together, a sentence at a time.',
        steps: [
            ['Pick the Word of the Day', 'Choose a word and lock it in. Every new sentence must use it.'],
            ['Say the next sentence', 'One hero says what happens next in the story, using the word.'],
            ['Add the page', 'Type it in with Continue. Stuck? Draw a Twist card. On Elite, a picture is painted for the page.'],
            ['Reveal and talk', 'Show the page to the class and talk about the three questions.']
        ],
        win: 'Every second page you add is a star moment.',
        keep: 'Press The End and the book goes to the Archive. You can print it or hear it read aloud.',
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

const bookSvg = '<svg viewBox="0 0 200 160" aria-hidden="true" focusable="false"><g stroke="#5a1f3c" stroke-width="6" stroke-linejoin="round"><path d="M22 118H178V144H22Z" fill="#5fb3c9"/><path d="M34 90H186V118H34Z" fill="#f6c14b"/><path d="M26 22L142 8L156 82L40 96Z" fill="#d63a76"/><path d="M46 30L134 19L144 72L56 83Z" fill="none" stroke="#ffd267" stroke-width="4"/></g><path d="M95 32l6 12l13 1l-10 9l4 13l-12 -6l-11 8l2 -14l-10 -8l13 -2z" fill="#ffe79a"/></svg>';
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
                <ol class="tg-frames">${how.steps.map(([title, line], i) => `<li class="tg-frame" style="--i:${i}"><span class="tg-frame__pic" aria-hidden="true"><svg viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" focusable="false"><rect width="280" height="160" fill="${paint}"/><circle cx="140" cy="86" r="112" fill="#fff" fill-opacity=".1"/><g stroke="#2b1a3f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art[i]}</g></svg><b>${i + 1}</b></span><strong>${title}</strong><span>${line}</span></li>`).join('')}</ol>
                <section class="tg-prize"><div class="tg-prize__art">${PRIZE[gameKey]()}</div><div><p class="tg-prize__win">${how.win}</p><p>${how.keep}</p>
                    <p class="tg-prize__star"><span class="tg-thread" aria-hidden="true"><span class="sw-knot is-tied"></span><span class="sw-knot is-tied"></span><span class="tg-thread__star">${icon('fa-star')}</span></span><span>${gameKey === 'story' ? 'Two pages' : 'Two rounds won, on two lessons'} = <strong>+0.5 ${game.skillLabel} stars</strong> for the whole class. Vanguards earn extra Gold.</span></p></div></section>
                <aside class="tg-howto__teacher"><h3>For the teacher</h3><p>${how.tip}</p>${forClass ? `<p><strong>${esc(forClass)}</strong></p>` : ''}</aside>
            </div>
            <footer class="tg-howto__foot"><button type="button" class="tg-cta" data-tg-howto-close>${icon('fa-play')}<span>Let’s play!</span></button></footer>
        </article>
    </div>`;
}
