// /features/trainingGrounds/hoardView.mjs: The Vanishing Hoard's board. Pure markup.
// Treasures sit in hollows in the great oak; the magpie sleeps in its nest beside them
// (places.mjs), then swoops past and changes something.
import { magpieSvg } from './places.mjs';
import { artId, lights, lin, rad, solid } from './paint.mjs';
import { clockHtml, cta, esc, ghost, icon, resultNote, sayHtml, sceneSplit } from './bits.mjs';

const RUNES = [
    'M0 -8V8M0 -8L6 -3M0 -1L6 4', 'M-4 8V-8L4 -3V8', 'M-2 -8V8M-2 -5L4 0L-2 5', 'M0 -8V8M0 -8L5 -3M0 -3L5 2',
    'M-4 8V-8L4 -4L-4 0L4 8', 'M4 -8L-4 0L4 8', 'M-5 -8L5 8M5 -8L-5 8', 'M-3 8V-8L4 -4L-3 0'
];

/** The vault door: eight rune stones round the rim, one lit for every hoard sealed. */
export function vaultSvg(lit = 0, { newest = -1, open = false, label = 'Vault door' } = {}) {
    const id = artId('tgv');
    const spot = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(150 + Math.cos(a) * r).toFixed(1)} ${(150 + Math.sin(a) * r).toFixed(1)}`; };
    const runes = RUNES.map((d, i) => `<g transform="translate(${spot(i * 45, 116)})"><g class="tg-rune${i < lit ? ' is-lit' : ''}${i === newest ? ' is-new' : ''}">
        <circle class="tg-rune__glow" r="30" fill="url(#${id}h)"/><circle cy="1.500" r="19.500" fill="#1a0705" opacity=".55"/><circle class="tg-rune__stone" r="17.500" fill="url(#${id}${i < lit ? 'y' : 's'})"/><path class="tg-rune__glyph tg-rune__glyph--cut" d="${d}"/><path class="tg-rune__glyph" d="${d}"/></g></g>`).join('');
    return `<svg class="tg-vault${open ? ' is-open' : ''}${lit >= 8 ? ' is-whole' : ''}" viewBox="0 0 300 300" role="img" aria-label="${esc(label)}: ${lit} of 8 runes lit">
        <defs>${lights(id, '#1c0604')}
            ${lin(`${id}g`, ['0 #fff6c8', '.22 #ffd66a', '.5 #d98f1e', '.74 #ffcf63', '1 #8a4a08'], '0 0 1 1')}${lin(`${id}k`, ['0 #8a4a08', '.5 #e0a031', '1 #fff0b4'], '0 0 1 1')}
            ${rad(`${id}r`, ['0 #a4513b', '.6 #7a3024', '1 #3c100d'], '.36 .26 .85')}${rad(`${id}d`, ['0 #cf7f50', '.5 #8f4430', '1 #431512'], '.38 .28 .85')}
            ${rad(`${id}s`, ['0 #8a4a38', '.6 #54241b', '1 #2c0d0a'], '.38 .28 .85')}${rad(`${id}y`, ['0 #fffbd8', '.35 #ffdb62', '.8 #f0a01c', '1 #b8690a'], '.38 .28 .85')}${rad(`${id}h`, ['0 #ffe98a .95', '.55 #ffd24a .4', '1 #ffd24a 0'], '.5 .5 .5')}
        </defs>
        <ellipse cx="154" cy="162" rx="146" ry="143" fill="url(#${id}x)"/>
        <circle cx="150" cy="150" r="143" fill="url(#${id}g)"/><circle cx="150" cy="150" r="136" fill="url(#${id}k)"/><circle cx="150" cy="150" r="133" fill="url(#${id}r)"/>
        <circle cx="150" cy="154" r="99" fill="#1c0604" opacity=".4"/><circle cx="150" cy="150" r="96" fill="url(#${id}g)"/><circle cx="150" cy="150" r="89" fill="url(#${id}k)"/><circle cx="150" cy="150" r="86" fill="url(#${id}d)"/><path d="M76 118A86 86 0 0 1 206 84A104 104 0 0 0 76 118Z" fill="#fff" opacity=".18"/>
        ${[45, 135, 225, 315].map((d) => solid(id, 'o', `circle cx="${spot(d, 72).split(' ')[0]}" cy="${spot(d, 72).split(' ')[1]}" r="5.500"`, '#f6bf46')).join('')}
        ${runes}
        <g class="tg-vault__wheel">
            <g transform="translate(2 6)" fill="#1c0604" opacity=".34">${[0, 60, 120].map((d) => `<path d="M144 92H156V208H144Z" transform="rotate(${d} 150 150)"/>`).join('')}<circle cx="150" cy="150" r="33"/></g>
            ${[0, 60, 120].map((d) => `<path d="M144 92H156V208H144Z" fill="url(#${id}g)" transform="rotate(${d} 150 150)"/>`).join('')}
            ${[0, 60, 120, 180, 240, 300].map((d) => solid(id, 'o', `circle cx="${spot(d, 58).split(' ')[0]}" cy="${spot(d, 58).split(' ')[1]}" r="10.500"`, '#ffc94a')).join('')}
            <circle cx="150" cy="150" r="32" fill="url(#${id}k)"/><circle cx="150" cy="150" r="29" fill="url(#${id}g)"/><circle cx="150" cy="150" r="22" fill="url(#${id}k)"/><path d="M150 134A10 10 0 0 1 156 152L160 167H140L144 152A10 10 0 0 1 150 134Z" fill="#250b04"/><path d="M140 167H160" stroke="#fff0b4" stroke-opacity=".7" stroke-width="1.500"/>
        </g>
    </svg>`;
}

/** One treasure in its niche. A gap is a hollow the magpie has emptied. */
export function nicheHtml(t, i, { answer = false } = {}) {
    if (t.gap) return `<div class="tg-niche tg-niche--gap" data-morph-key="${t.id}" style="--i:${i}" role="img" aria-label="An empty space"><span class="tg-niche__hole"><b aria-hidden="true">?</b></span></div>`;
    const art = t.emoji ? `<span class="tg-niche__art" aria-hidden="true">${t.emoji}</span>` : `<span class="tg-niche__art tg-niche__art--gem" aria-hidden="true">${icon('fa-gem')}</span>`;
    return `<div class="tg-niche${answer ? ' is-answer' : ''}${t.word.length > 11 ? ' has-long-word' : ''}" data-morph-key="${t.id}" style="--i:${i}"><span class="tg-niche__hole">${art}</span><span class="tg-niche__word">${esc(t.word)}</span></div>`;
}

export const HOARD_COPY = {
    vanish: {
        watch: 'The magpie is asleep. Watch the hoard!', tip: 'Silent eyes only. Remember every treasure.', card: 'Stolen treasure',
        ask: (n) => `The magpie stole ${n === 1 ? 'one treasure' : `${n} treasures`}! What is missing?`,
        reveal: 'Turn the cards. Did the class name every stolen treasure?', missed: 'Missed', done: 'Every stolen treasure was named.'
    },
    intruder: {
        watch: 'Watch the hoard! Something may sneak in…', tip: 'Silent eyes only. Remember every treasure.', card: 'Intruder',
        ask: (n) => `${n === 1 ? 'Something has' : `${n} things have`} sneaked into the hoard! What is new?`,
        reveal: 'Turn the cards. Did the class spot every intruder?', missed: 'Not spotted', done: 'Every intruder was caught.'
    },
    moved: {
        watch: 'Watch where every treasure sits!', tip: 'Silent eyes only. Remember every treasure and its place.', card: 'Moved treasure',
        ask: (n) => `The magpie swapped ${n === 2 ? 'two treasures' : `${n} treasures`}! What moved?`,
        reveal: 'Turn the cards. Did the class name every treasure that moved?', missed: 'Missed', done: 'Every moved treasure was spotted.'
    }
};

const copyFor = (mode) => HOARD_COPY[mode] || HOARD_COPY.vanish;

/** Columns that keep the wall of niches wide while watching and square beside the cards. */
export function wallColumns(n, beside = false) {
    if (beside) return n <= 4 ? 2 : n <= 9 ? 3 : 4;
    return n <= 5 ? n : n <= 8 ? 4 : n <= 10 ? 5 : 6;
}

const wall = (list, { beside = false, flipped = [], mode = '' } = {}) => `<div class="tg-wall${beside ? ' tg-wall--beside' : ''}" style="--cols:${wallColumns(list.length, beside)};--rows:${Math.ceil(list.length / wallColumns(list.length, beside))}">${list.map((t, i) => nicheHtml(t, i, { answer: mode !== 'vanish' && flipped.includes(t.id) })).join('')}</div>`;

/** A feather card: a feather on its back, the answer on its face once it is turned. */
function featherCard(t, i, { copy, turning, flipped, mark }) {
    const face = flipped ? `<div class="tg-dcard__face">
            ${t.emoji ? `<span class="tg-dcard__art" aria-hidden="true">${t.emoji}</span>` : `<span class="tg-dcard__art tg-dcard__art--gem" aria-hidden="true">${icon('fa-gem')}</span>`}
            <strong class="tg-dcard__word">${esc(t.word)}</strong>
            ${mark ? `<span class="tg-dcard__verdict">${mark === 'found' ? `${icon('fa-check')} Named!` : `${icon('fa-xmark')} ${copy.missed}`}</span>` : `<span class="tg-dcard__ask">
                <button type="button" class="tg-mark tg-mark--yes" data-tg-action="hoard-mark" data-id="${t.id}" data-mark="found">${icon('fa-check')} We said it</button>
                <button type="button" class="tg-mark tg-mark--no" data-tg-action="hoard-mark" data-id="${t.id}" data-mark="missed">${icon('fa-xmark')} ${copy.missed}</button></span>`}
        </div>` : '';
    return `<div class="tg-dcard${flipped ? ' is-flipped' : ''}${mark ? ` is-${mark}` : ''}" data-morph-key="card-${t.id}" style="--i:${i}"><div class="tg-dcard__turn">
        <button type="button" class="tg-dcard__back"${turning && !flipped ? ` data-tg-action="hoard-flip" data-id="${t.id}"` : ' disabled'}${flipped ? ' aria-hidden="true"' : ` aria-label="${copy.card} ${i + 1}${turning ? ': turn the card' : ''}"`}><b aria-hidden="true">${i + 1}</b></button>${face}
    </div></div>`;
}

const swoopHtml = `<div class="tg-swoop is-awake" aria-hidden="true">${magpieSvg()}${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;

export function hoardStageHtml(v) {
    const s = v.settings || {};
    const copy = copyFor(v.hoard?.mode);
    switch (v.phase) {
        case 'watch':
            return `<div class="tg-watch">
                <div class="tg-watch__head"><div><p class="tg-title">${copy.watch}</p><p class="tg-line">${copy.tip}</p></div>${clockHtml(v.clock, v.now)}</div>
                ${wall(v.hoard.treasures)}
                <div class="tg-foot">${ghost('The class is ready', 'hoard-sweep', 'fa-forward')}</div>
            </div>`;
        case 'sweep':
            return `<div class="tg-watch is-swept"><div class="tg-watch__head"><div><p class="tg-title tg-whoosh" aria-live="polite">Whoosh!</p><p class="tg-line">The magpie swoops past…</p></div></div>${wall(v.hoard.treasures)}${swoopHtml}</div>`;
        case 'recall':
        case 'reveal': {
            const byId = new Map((v.hoard.all || v.hoard.treasures).map((t) => [t.id, t]));
            const answers = (v.hoard.answerIds || []).map((id) => byId.get(id)).filter(Boolean);
            const turning = v.phase === 'reveal';
            const flipped = turning ? (v.flipped || []) : [];
            return `<div class="tg-recall" data-morph-key="recall">
                ${wall(v.hoard.after, { beside: true, flipped, mode: v.hoard.mode })}
                <div class="tg-recall__side">
                    <p class="tg-title">${copy.ask(answers.length)}</p>
                    <p class="tg-line">${turning ? copy.reveal : s.shuffle ? 'The magpie shuffled the hoard too. Talk together, then agree.' : 'Talk together and agree on your answer.'}</p>
                    <div class="tg-dcards" data-morph-key="cards" style="--n:${answers.length}">${answers.map((t, i) => featherCard(t, i, { copy, turning, flipped: flipped.includes(t.id), mark: v.marks?.[t.id] })).join('')}</div>
                    ${turning ? '' : `<div data-morph-key="ask">${sayHtml(v.frames)}<div class="tg-foot">${cta('Check our answers', 'hoard-check', { icon: 'fa-feather', extra: ' data-remote="Check our answers" data-remote-primary' })}</div></div>`}
                </div>
            </div>`;
        }
        case 'result': {
            const ok = v.result?.success;
            const done = v.result?.keepsakeDone;
            const kept = ok ? [] : (v.hoard?.all || []).filter((t) => v.result.missed.includes(t.word));
            return sceneSplit({
                className: `tg-split--hoard tg-result ${ok ? 'is-win' : 'is-lose'}`,
                art: ok ? vaultSvg(v.lit, { newest: v.lit - 1, open: true }) : `<div class="tg-kept"><div class="tg-wall" style="--cols:${Math.min(2, Math.max(1, kept.length))}">${kept.map((t, i) => nicheHtml(t, i)).join('')}</div></div>`,
                kicker: ok ? 'Hoard sealed' : 'The magpie wins this time',
                title: ok ? (done ? `${esc(done.name)} is complete!` : 'A new rune glows on the vault!') : 'The magpie keeps its treasure.',
                body: `<p class="tg-line">${resultNote(v.result, ok ? copy.done : `${copy.missed}: ${esc(v.result.missed.join(', '))}. Try a fresh hoard!`)}</p>`,
                foot: ok ? cta('Back to the vault', 'hoard-home', { icon: 'fa-dungeon' }) : cta('Try a new hoard', 'hoard-start', { icon: 'fa-rotate' }) + ghost('Back to the vault', 'hoard-home', 'fa-dungeon')
            });
        }
        default: {
            const theme = (v.themes || []).find((t) => t.id === v.themeId);
            const mode = (v.modes || []).find((m) => m.id === v.mode);
            const fact = (art, big, small) => `<li><span aria-hidden="true">${art}</span><b>${big}</b><small>${small}</small></li>`;
            return sceneSplit({
                className: 'tg-split--hoard',
                art: vaultSvg(v.lit, { label: v.vaultName }),
                kicker: `Vault ${v.vaultNo} · ${esc(v.vaultName)}`,
                title: v.lit ? `${v.lit} of 8 runes lit` : 'The vault is dark',
                body: `<p class="tg-line">Name what the magpie changes and a rune lights up. Eight runes seal the vault.</p>
                    <ul class="tg-facts">${fact(theme ? theme.icon : '🎲', theme ? esc(theme.name) : 'Mixed treasure', `${s.count} treasures`)}${fact(icon(mode ? mode.icon : 'fa-dice'), mode ? esc(mode.label) : 'Magpie’s choice', 'this round')}${fact(icon('fa-eye'), `${s.watchSeconds} seconds`, s.shuffle ? 'to watch, then a shuffle' : 'to watch')}</ul>`,
                foot: cta('Gather the hoard', 'hoard-start', { icon: 'fa-gem', extra: ' data-remote="Gather the hoard" data-remote-primary' })
            });
        }
    }
}
