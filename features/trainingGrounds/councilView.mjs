// /features/trainingGrounds/councilView.mjs: The Round Table's board. Pure markup.
// The council sits in a sunlit stone hall (places.mjs). The question hangs as a royal decree, the
// Speaking Stone travels from seat to seat round the table, and an honoured council lights a candle.
import { artId } from './places.mjs';
import { clockHtml, cta, esc, ghost, icon, resultNote, sceneSplit, stepper } from './bits.mjs';

const LINE = '#4d3518';
const around = (i, n, rx, ry, from = -90) => { const a = (from + (i * 360) / n) * Math.PI / 180; return [Math.cos(a) * rx, Math.sin(a) * ry]; };

const STONE = `<g stroke="#0d4a3e" stroke-width="4" stroke-linejoin="round"><path d="M-22 -6L-4 -28L18 -14L24 10L6 26L-18 20Z" fill="#35cfa0"/><path d="M-22 -6L2 -4L18 -14M2 -4L-4 -28M2 -4L6 26M2 -4L24 10" fill="none" stroke-width="3"/><path d="M-14 -8L-5 -20" stroke="#d9fff0" stroke-width="4" stroke-linecap="round"/></g>`;

/** A moving part in its own small picture, laid over the 480x360 table: only that patch is ever redrawn. */
const part = (cls, x, y, w, h, body, style = '') => `<svg class="${cls}" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true" focusable="false" style="${style}">${body}</svg>`;
const laid = (left, top, width) => `left:${(left / 4.8).toFixed(2)}%;top:${((top + 30) / 3.6).toFixed(2)}%;width:${(width / 4.8).toFixed(2)}%`;

/** The council table in its hall: six candles round the rim, the Speaking Stone in the middle. */
export function tableSvg(lit = 0, { newest = -1, label = 'Round Table' } = {}) {
    const id = artId('tgt');
    const candle = (i) => {
        const [x, y] = around(i, 6, 168, 62);
        return `<g transform="translate(${(240 + x).toFixed(1)} ${(168 + y).toFixed(1)})"><g>
            <ellipse cy="8" rx="22" ry="8" fill="#d99a34" stroke="${LINE}" stroke-width="4"/><path d="M-10 6V-34C-10 -40 10 -40 10 -34V6C6 10 -6 10 -10 6Z" fill="#fff8e4" stroke="${LINE}" stroke-width="4"/><path d="M0 -38V-46" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/></g></g>`;
    };
    const flame = (i) => {
        const [x, y] = around(i, 6, 168, 62);
        return part(`tg-flame${i === newest ? ' is-new' : ''}`, -38, -98, 76, 76, `<circle cy="-60" r="34" fill="url(#${id}h)"/><path d="M0 -88C13 -70 14 -60 10 -52C5 -44 -5 -44 -10 -52C-14 -60 -11 -72 0 -88Z" fill="#ff9d2e" stroke="${LINE}" stroke-width="3.500"/><path d="M0 -70C6 -62 6 -54 0 -49C-6 -54 -6 -62 0 -70Z" fill="#fff1a8"/>`, `--i:${i};${laid(240 + x - 38, 168 + y - 98, 76)}`);
    };
    const seat = (i) => { const [x, y] = around(i, 8, 222, 100, -67.5); return `<path transform="translate(${(240 + x).toFixed(1)} ${(166 + y).toFixed(1)})" d="M-24 12V-26C-24 -46 24 -46 24 -26V12Z" fill="#17826a" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>`; };
    return `<div class="tg-table" role="img" aria-label="${esc(label)}: ${lit} of 6 candles lit"><svg viewBox="0 -30 480 360" aria-hidden="true" focusable="false">
        <defs><radialGradient id="${id}h"><stop offset="0" stop-color="#ffe98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98746"/><stop offset="1" stop-color="#9c5c29"/></linearGradient></defs>
        ${[0, 7].map(seat).join('')}${[1, 6].map(seat).join('')}
        <path d="M206 210H274L292 318H188Z" fill="#8a4f22" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M32 168V190C32 240 124 276 240 276S448 240 448 190V168Z" fill="#7d451c" stroke="${LINE}" stroke-width="6"/>
        <ellipse cx="240" cy="168" rx="208" ry="86" fill="url(#${id}w)" stroke="${LINE}" stroke-width="6"/><ellipse cx="240" cy="168" rx="186" ry="74" fill="none" stroke="#f1c77c" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
        <ellipse cx="240" cy="168" rx="92" ry="36" fill="#17826a" stroke="${LINE}" stroke-width="5"/><ellipse cx="240" cy="168" rx="80" ry="29" fill="none" stroke="#f4c659" stroke-width="4"/>
        ${[0, 1, 5, 2, 4, 3].map(candle).join('')}
    </svg>${part('tg-stone', -30, -34, 60, 66, STONE, laid(210, 120, 60))}${[0, 1, 5, 2, 4, 3].filter((i) => i < lit).map(flame).join('')}</div>`;
}

const SIGILS = ['<path d="M0 -15L4.500 -5L15 -4L7 3L9.500 14L0 8L-9.500 14L-7 3L-15 -4L-4.500 -5Z"/>', '<path d="M6 -15A15 15 0 1 0 14 9A13 13 0 0 1 6 -15Z"/>', '<path d="M0 15C-17 5 -13 -12 0 -16C13 -12 17 5 0 15Z"/>', '<path d="M-14 10L-15 -9L-7 -2L0 -14L7 -2L15 -9L14 10Z"/>', '<path d="M0 14C-21 0 -12 -18 0 -7C12 -18 21 0 0 14Z"/>', '<circle r="8"/><path d="M0 -16V-12M0 12V16M-16 0H-12M12 0H16M-11 -11L-8.500 -8.500M8.500 8.500L11 11M-11 11L-8.500 8.500M8.500 -8.500L11 -11" stroke-width="4"/>'];
const CLOTHS = [['#17826a', '#0f6353'], ['#a8632c', '#844816'], ['#4a63b8', '#334a94'], ['#c9812a', '#a4621a'], ['#2f86a8', '#1f6784'], ['#6a4fb0', '#4f3990'], ['#7d8a3a', '#606c26'], ['#c0504d', '#9a3936']];

/** The council banner: one golden sign sewn on for every honoured council. */
export function bannerSvg(sigils = 0, { newest = -1, name = '', look = 0 } = {}) {
    const [a, b] = CLOTHS[Math.abs(look) % CLOTHS.length];
    return `<svg class="tg-banner" viewBox="0 0 160 250" role="img" aria-label="Council banner${name ? `: ${esc(name)}` : ''}, ${sigils} of 6 signs">
        <path d="M22 18H138V232L80 200L22 232Z" fill="${a}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/><path d="M34 20H46V214L34 221ZM114 20H126V221L114 214Z" fill="${b}"/>
        <path d="M10 18H150" stroke="${LINE}" stroke-width="15" stroke-linecap="round"/><path d="M11 18H149" stroke="#e2a63c" stroke-width="8" stroke-linecap="round"/>
        ${SIGILS.map((d, i) => `<g transform="translate(${i % 2 ? 100 : 60} ${62 + Math.floor(i / 2) * 48})"><g class="tg-sigil${i < sigils ? ' is-on' : ''}${i === newest ? ' is-new' : ''}" fill="#ffd95a" stroke="${LINE}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round">${d}</g></g>`).join('')}
    </svg>`;
}

function choices(q, big = false) {
    if (!q?.choices?.length) return '';
    return `<div class="tg-choices${big ? ' tg-choices--big' : ''}" style="--n:${q.choices.length}">${q.choices.map(([emoji, label], i) => `<span class="tg-choice" style="--i:${i}"><b aria-hidden="true">${emoji}</b><span>${esc(label)}</span></span>`).join('')}</div>`;
}

const decree = (v, body, small = false) => `<div class="tg-decree${small ? ' tg-decree--small' : ''}"><span class="tg-decree__rod" aria-hidden="true"></span><div class="tg-decree__sheet">${body}</div></div>`;

function kindName(v) {
    const meta = v.kindMeta?.[v.question?.kind];
    return meta ? `${icon(meta.icon)} ${esc(meta.label)}` : `${icon('fa-crown')} The kingdom asks`;
}

/** Three little tapestries with the words for speaking, echoing and answering kindly. */
function wordHelp(v) {
    const f = v.frames || { speak: [], echo: [], kind: [] };
    const card = (key, name, title, items) => (items?.length ? `<section class="tg-words tg-words--${key}"><h4>${icon(name)} ${title}</h4>${items.map((t) => `<p>${esc(t)}</p>`).join('')}</section>` : '');
    const q = v.question || {};
    return `<div class="tg-wordwall">${card('say', 'fa-comment', 'Say', f.speak)}${card('echo', 'fa-repeat', 'Echo', f.echo)}${card('kind', 'fa-heart', 'Kindly', f.kind)}${card('key', 'fa-key', 'Useful words', q.words)}</div>`;
}

const think = (q) => (q?.think?.length ? `<ul class="tg-think">${q.think.map((t) => `<li>${icon('fa-lightbulb')} ${esc(t)}</li>`).join('')}</ul>` : '');

/** The table in use: a seat for every speaker, the stone in front of the one who holds it. */
export function councilRingHtml(v) {
    const n = v.speakers;
    const spot = (i, k) => { const [x, y] = around(i, n, 50 * k, 50 * k); return `--x:${(50 + x).toFixed(2)}%;--y:${(50 + y).toFixed(2)}%`; };
    return `<div class="tg-ring" data-morph-key="ring" role="img" aria-label="Speaker ${v.speaker} of ${n} holds the Speaking Stone">
        <span class="tg-ring__table"></span>
        ${Array.from({ length: n }, (_, i) => { const k = i + 1; return `<span class="tg-seat${k < v.speaker ? ' is-done' : k === v.speaker ? ' is-now' : ''}${(v.echoed || []).includes(k) ? ' is-echo' : ''}" data-morph-key="seat-${k}" style="${spot(i, 1)};--i:${i}"><b>${k}</b><i class="fas fa-repeat" aria-hidden="true"></i></span>`; }).join('')}
        <span class="tg-ring__orbit" data-morph-key="stone" style="${spot(v.speaker - 1, 0.6)}"><svg class="tg-stone" viewBox="-34 -34 68 68" aria-hidden="true" focusable="false">${STONE}</svg></span>
    </div>`;
}

function voteHtml(v) {
    const counts = v.votes || {};
    const top = Math.max(1, ...v.voteOptions.map((_, i) => counts[i] || 0));
    const lead = Math.max(0, ...v.voteOptions.map((_, i) => counts[i] || 0));
    return `<div class="tg-council" data-morph-key="vote">
        ${decree(v, `<p class="tg-kicker">${icon('fa-hand')} The Kingdom Vote</p><p class="tg-question">${esc(v.question.text)}</p>`, true)}
        <p class="tg-line tg-line--plate">Hands up for each answer. Every vote counts the same, and every choice is respected.</p>
        <div class="tg-vote" style="--n:${v.voteOptions.length}">${v.voteOptions.map((o, i) => `<div class="tg-ballot${lead && (counts[i] || 0) === lead ? ' is-ahead' : ''}" data-morph-key="ballot-${i}" style="--i:${i};--h:${((counts[i] || 0) / Math.max(top, 8)).toFixed(3)}">
            <span class="tg-ballot__jar" aria-hidden="true"><i></i><b>${o.emoji}</b></span><span class="tg-ballot__label">${esc(o.label)}</span>
            ${stepper(counts[i] || 0, 'council-vote-step', { less: `One fewer vote for ${esc(o.label)}`, more: `One more vote for ${esc(o.label)}`, min: (counts[i] || 0) <= 0, max: (counts[i] || 0) >= 40, extra: ` data-i="${i}"` })}
        </div>`).join('')}</div>
        <div class="tg-foot">${cta('Record the vote', 'council-vote-done', { icon: 'fa-check' })}</div>
    </div>`;
}

export function councilStageHtml(v) {
    const pictures = v.league === 'prejunior';
    switch (v.phase) {
        case 'question':
            return `<div class="tg-council" data-morph-key="question-${esc(v.question.id)}">
                ${decree(v, `<p class="tg-kicker">${kindName(v)}</p><p class="tg-question">${esc(v.question.text)}</p>${choices(v.question, pictures)}${think(v.question)}`)}
                ${wordHelp(v)}
                <div class="tg-foot">${cta('Pass the stone to the first speaker', 'council-begin', { icon: 'fa-gem', extra: ' data-remote="Pass the stone" data-remote-primary' })}</div>
            </div>`;
        case 'speaking': {
            const k = v.speaker;
            const last = k >= v.speakers;
            const echoed = (v.echoed || []).includes(k);
            const help = k > 1 ? v.frames?.echo : v.frames?.speak;
            return `<div class="tg-council tg-council--speaking" data-morph-key="speaking">
                ${decree(v, `<p class="tg-question">${esc(v.question.text)}</p>`, true)}
                <div class="tg-speak">
                    ${councilRingHtml(v)}
                    <div class="tg-speak__side" data-morph-key="speaker-${k}">
                        <p class="tg-kicker">Speaker ${k} of ${v.speakers}</p>
                        <p class="tg-title">${k > 1 ? `First, echo one thing Speaker ${k - 1} said.` : 'Share your idea. Everyone else listens.'}</p>
                        ${help?.length ? `<p class="tg-speak__help">${help.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
                        ${clockHtml(v.clock, v.now)}
                        <div class="tg-speak__marks">
                            ${k > 1 ? `<button type="button" class="tg-toggle${echoed ? ' is-on' : ''}" data-tg-action="council-echo" aria-pressed="${echoed}">${icon('fa-repeat')} ${echoed ? 'Echoed!' : 'They echoed'}</button>` : ''}
                            <button type="button" class="tg-toggle tg-toggle--warn" data-tg-action="council-interrupt">${icon('fa-hand')} Interrupted${v.interruptions ? ` <b>${v.interruptions}</b>` : ''}</button>
                        </div>
                        <div class="tg-foot">${cta(last ? 'Close the council' : 'Pass the stone', last ? 'council-close' : 'council-pass', { icon: last ? 'fa-gavel' : 'fa-arrow-right', extra: ` data-remote="${last ? 'Close the council' : 'Pass the stone'}" data-remote-primary` })}</div>
                    </div>
                </div>
            </div>`;
        }
        case 'vote':
            return voteHtml(v);
        case 'verdict': {
            const vd = v.verdict;
            const seal = (good, art, big, small, i) => `<div class="tg-wax${good ? ' is-good' : ''}" style="--i:${i}"><span class="tg-wax__seal" aria-hidden="true">${icon(art)}</span><strong>${big}</strong><span>${small}</span></div>`;
            return `<div class="tg-council" data-morph-key="verdict">
                ${decree(v, `<p class="tg-kicker">${icon('fa-scale-balanced')} How did the council go?</p>
                    <div class="tg-waxes">${seal(vd.echoedAll, 'fa-repeat', `${v.echoes}/${vd.needed}`, 'speakers echoed', 0)}${seal(vd.peaceful, 'fa-hand', v.interruptions, v.interruptions === 1 ? 'interruption' : 'interruptions', 1)}${seal(true, 'fa-comment', v.speakers, 'voices heard', 2)}</div>
                    ${v.voteLine ? `<p class="tg-voted">${icon('fa-hand')} The Kingdom voted: ${esc(v.voteLine)}</p>` : ''}
                    <p class="tg-line">${vd.honoured ? 'Every voice was echoed and nobody interrupted. This council looks honoured.' : 'Some rules slipped. You decide: was it still a council of respect?'}</p>`)}
                <div class="tg-foot">${cta('The council was honoured', 'council-honour', { icon: 'fa-fire-flame-curved' })}${(v.voteOptions || []).length ? ghost(v.voteLine ? 'Vote again' : 'Hold a Kingdom Vote', 'council-vote', 'fa-hand') : ''}${ghost('Hold it again next lesson', 'council-fail', 'fa-clock-rotate-left')}</div>
            </div>`;
        }
        case 'result': {
            const ok = v.result?.success;
            const done = v.result?.keepsakeDone;
            return sceneSplit({
                className: `tg-split--council tg-result ${ok ? 'is-win' : 'is-lose'}`,
                art: ok && done ? bannerSvg(6, { newest: 5, name: done.name, look: (done.n || 1) - 1 }) : tableSvg(v.lit, { newest: ok ? v.lit - 1 : -1 }),
                kicker: ok ? 'Council honoured' : 'The council will meet again',
                title: ok ? (done ? `${esc(done.name)} is raised!` : 'A new candle is lit!') : 'Next lesson, the stone passes again.',
                body: `<p class="tg-line">${resultNote(v.result, ok ? 'Listening, waiting and kind words: that is respect.' : 'Respect takes practice. Every council makes it stronger.')}</p>`,
                foot: cta('Back to the table', 'council-home', { icon: 'fa-chess-rook' })
            });
        }
        default:
            return sceneSplit({
                className: 'tg-split--council',
                art: tableSvg(v.lit, { label: v.bannerName }),
                kicker: `Council ${v.bannerNo} · ${esc(v.bannerName)}`,
                title: v.lit ? `${v.lit} of 6 candles lit` : 'The candles are waiting',
                body: `<ol class="tg-laws"><li>${icon('fa-gem')}<span><b>Hold the stone to speak.</b> Everyone else listens.</span></li><li>${icon('fa-repeat')}<span><b>Echo first.</b> Say one thing the last speaker said.</span></li><li>${icon('fa-hand')}<span><b>Never interrupt.</b> Wait for the stone.</span></li></ol>`,
                foot: cta('Call the council', 'council-start', { icon: 'fa-bell', extra: ' data-remote="Call the council" data-remote-primary' })
            });
    }
}
