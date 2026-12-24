// /features/trainingGrounds/deskView.mjs: everything under the board. The Game Master's desk (where
// the round is, what to do now, the choices for the next one), the keepsakes and the last rounds. Pure markup.
import { emblemSvg } from './places.mjs';
import { esc, ghost, icon, stepper } from './bits.mjs';
import { vaultSvg } from './hoardView.mjs';
import { mapSvg } from './mapView.mjs';
import { bannerSvg } from './councilView.mjs';

const STEPS = {
    hoard: [
        { phases: ['vault'], title: 'Gather the hoard', hint: 'Choose a treasure chest and a round, or let the magpie choose. The words match the class’s league.' },
        { phases: ['watch', 'sweep', 'recall'], title: 'Watch, then remember', hint: 'Silent watching while the magpie sleeps. Then the class agrees what vanished, what sneaked in, or what moved.' },
        { phases: ['reveal', 'result'], title: 'Turn the cards', hint: 'Turn each card and mark it. All named means the hoard is sealed.' }
    ],
    map: [
        { phases: ['map', 'riddle'], title: 'Unroll a riddle', hint: 'Read the story line aloud, then the question and the possible answers. Six riddles tell one adventure.' },
        { phases: ['deal'], title: 'Deal the scraps', hint: 'Each group sees only its own scrap. You can print them as cards instead.' },
        { phases: ['pool', 'solved'], title: 'Pool the clues', hint: 'Groups read their scraps aloud. Cross out each scrap once the class agrees what it rules out.' }
    ],
    council: [
        { phases: ['table', 'question'], title: 'Bring a question', hint: 'A question with no right answer, matched to the league. Choose a kind, or take any.' },
        { phases: ['speaking'], title: 'Pass the Speaking Stone', hint: 'Each speaker echoes the last one before sharing. Tap when they do.' },
        { phases: ['verdict', 'vote', 'result'], title: 'Honour the council', hint: 'Hold a Kingdom Vote if you like. You have the last word on whether the council kept the rules.' }
    ]
};
const IDLE = ['vault', 'map', 'table', 'result', 'solved'];

const tile = (on, attrs, art, label) => `<button type="button" class="tg-tile${on ? ' is-on' : ''}" ${attrs} aria-pressed="${on}"><span class="tg-tile__art" aria-hidden="true">${art}</span><span>${esc(label)}</span></button>`;
const choice = (title, body, extra = '') => `<div class="tg-desk__choice${extra}"><p class="tg-desk__q">${title}</p>${body}</div>`;

function hoardSetup(v) {
    const mode = v.mode || 'auto';
    return `<div class="tg-desk__setup">
        ${choice('What will the magpie do?', `<div class="tg-tiles tg-tiles--modes" role="group" aria-label="Round type">${tile(mode === 'auto', 'data-tg-action="hoard-mode" data-mode="auto"', icon('fa-dice'), 'Magpie’s choice')}${(v.modes || []).map((m) => tile(mode === m.id, `data-tg-action="hoard-mode" data-mode="${m.id}"`, icon(m.icon), m.label)).join('')}</div>`)}
        ${choice('Which treasure chest?', `<div class="tg-tiles tg-tiles--chests" role="group" aria-label="Treasure chest">${tile(!v.themeId, 'data-tg-action="hoard-theme" data-theme=""', '🎲', 'Mixed treasure')}${(v.themes || []).map((t) => tile(t.id === v.themeId, `data-tg-action="hoard-theme" data-theme="${esc(t.id)}"`, t.icon, t.name)).join('')}</div>`)}
        <div class="tg-desk__choice tg-desk__choice--words"><label class="tg-switch"><input type="checkbox" data-tg-input="hoard-use-words"${v.useWords ? ' checked' : ''}><span class="tg-switch__track"></span> Add this lesson’s words</label>
            ${v.useWords ? `<div class="tg-desk__words"><textarea data-tg-input="hoard-words" class="gcq-field" rows="2" placeholder="castle, lantern, brave…" aria-label="Lesson words, separated by commas">${esc(v.wordsText || '')}</textarea><p>Separate words with commas. They join the hoard as treasures.</p></div>` : ''}</div>
    </div>`;
}

function councilSetup(v) {
    const kind = v.kind || 'any';
    const kinds = v.kinds || [];
    return `<div class="tg-desk__setup tg-desk__setup--council">
        ${kinds.length > 1 ? choice('What kind of question?', `<div class="tg-tiles tg-tiles--modes" role="group" aria-label="Question type">${tile(kind === 'any', 'data-tg-action="council-kind" data-kind="any"', icon('fa-shuffle'), 'Any')}${kinds.map((k) => tile(kind === k, `data-tg-action="council-kind" data-kind="${k}"`, icon(v.kindMeta[k].icon), v.kindMeta[k].label)).join('')}</div>`) : ''}
        ${choice('How many speakers?', stepper(v.speakers, 'council-speakers', { less: 'Fewer speakers', more: 'More speakers', min: v.speakers <= 2, max: v.speakers >= 12 }), ' tg-desk__choice--count')}
    </div>`;
}

/** The Game Master's desk. */
export function controlsHtml(gameKey, v) {
    const steps = STEPS[gameKey];
    const at = Math.max(0, steps.findIndex((s) => s.phases.includes(v.phase)));
    const tools = [];
    if (gameKey === 'map' && v.phase === 'riddle') tools.push(ghost('Take a side path', 'map-another', 'fa-signs-post'));
    if (gameKey === 'map' && v.riddle && ['riddle', 'deal', 'pool'].includes(v.phase)) tools.push(ghost('Print the scraps', 'map-print', 'fa-print'));
    if (gameKey === 'council' && v.phase === 'question') tools.push(ghost('Another question', 'council-another', 'fa-shuffle'));
    if (!IDLE.includes(v.phase)) tools.push(ghost('Stop this round', `${gameKey}-abandon`, 'fa-xmark'));
    const setup = gameKey === 'hoard' && v.phase === 'vault' ? hoardSetup(v) : gameKey === 'council' && v.phase === 'question' ? councilSetup(v) : '';
    return `<div class="tg-desk__top">
            <h4 class="tg-desk__name">Game Master</h4>
            <ol class="tg-path">${steps.map((s, i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"${i === at ? ' aria-current="step"' : ''}><b aria-hidden="true">${i < at ? icon('fa-check') : i + 1}</b><span>${s.title}</span></li>`).join('')}</ol>
        </div>
        <div class="tg-desk__now" data-morph-key="now"><p class="tg-desk__hint">${steps[at].hint}</p>${tools.length ? `<div class="tg-desk__tools">${tools.join('')}</div>` : ''}</div>
        ${setup}`;
}

/** Before a class is chosen (or while the game loads). */
export function controlsNoClassHtml(loading = false) {
    return `<div class="tg-desk__top"><h4 class="tg-desk__name">Game Master</h4><p class="tg-desk__hint">${loading ? 'One moment: the game is being laid out.' : 'Choose a class at the top of the page to begin.'}</p></div>`;
}

const day = (value) => {
    const at = typeof value?.toDate === 'function' ? value.toDate() : value;
    const d = at instanceof Date ? `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}` : at;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
    return m ? `${Number(m[3])} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m[2] - 1]}` : String(d || '');
};

/** The last few rounds this class played. */
export function logHtml(log = [], hasClass = true) {
    if (!hasClass) return '<p class="tg-none">Choose a class to see its rounds.</p>';
    if (!log?.length) return '<p class="tg-none">No rounds yet. The first win ties a knot toward the next star.</p>';
    return `<ol class="tg-rounds">${log.slice(0, 5).map((e) => {
        const kind = !e.ok ? 'try' : e.counted ? 'knot' : 'practice';
        return `<li class="is-${kind}"><span class="tg-rounds__mark" aria-hidden="true">${icon({ try: 'fa-rotate-right', knot: 'fa-star', practice: 'fa-check' }[kind])}</span><span class="tg-rounds__what"><strong>${e.title ? esc(e.title) : { try: 'Not this time', knot: 'Won, knot tied', practice: 'Won, practice' }[kind]}</strong>${e.note ? `<span>${esc(e.note)}</span>` : ''}</span><time>${esc(day(e.date))}</time></li>`;
    }).join('')}</ol>`;
}

/** Finished keepsakes: vault doors, whole maps or banners. */
export function shelfHtml(gameKey, shelf = [], hasClass = true) {
    const many = { hoard: 'vaults', map: 'maps', council: 'banners' }[gameKey];
    if (!hasClass) return `<p class="tg-none">Choose a class to see its ${many}.</p>`;
    if (!shelf.length) {
        const first = { hoard: 'Light all eight runes to seal the first vault.', map: 'Restore all six pieces to finish the first map.', council: 'Light all six candles to raise the first banner.' }[gameKey];
        return `<div class="tg-none tg-none--first"><span class="tg-none__emblem">${emblemSvg(gameKey)}</span><p><strong>No ${many} yet</strong>${first}</p></div>`;
    }
    return `<div class="tg-keepsakes tg-keepsakes--${gameKey}">${[...shelf].reverse().map((k, i) => {
        const look = (Number(k.n) || shelf.length - i) - 1;
        const art = gameKey === 'hoard' ? vaultSvg(8, { label: k.name }) : gameKey === 'map' ? mapSvg(6, { label: k.name, look }) : bannerSvg(6, { name: k.name, look });
        const list = k.pieces || [];
        const inside = gameKey === 'council' ? `${list.length} council${list.length === 1 ? '' : 's'}` : list.map((p) => p.emoji || '💎').slice(0, 8).join(' ');
        const told = list.map((p) => p.note || p.word || '').filter(Boolean).join(' · ');
        return `<figure class="tg-keep" style="--i:${Math.min(i, 8)}"${told ? ` title="${esc(told)}"` : ''}><div class="tg-keep__art">${art}</div><figcaption><strong>${esc(k.name)}</strong><span>${esc(inside)}</span><small>${esc(day(k.finished))}</small></figcaption></figure>`;
    }).join('')}</div>`;
}

