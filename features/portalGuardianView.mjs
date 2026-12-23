// features/portalGuardianView.mjs
// Markup for the Portal Guardian (features/portalGuardian.js): the Guardian's words, the riddle
// on its papyrus judged by the teacher, and the two endings. Pure, so the preview page can use
// it; the gate behind it all is features/portalStage/portalStage.js#stageHtml.
// Growth leagues (s.growth) see no ranks and no counts. Styles: styles/portal_guardian.css (pg-).
import { escapeHtml as esc } from '../utils/html.mjs';
import { rankCrestSvg } from './questRankCrest.mjs';

/** What the Guardian says. `mood`: 'hello', 'right', 'wrong', 'pass' or 'fail'. */
export function guardianWords(s, mood = 'hello') {
    const name = s.classData.name || 'heroes';
    if (mood === 'right') return 'Well answered! Listen to the next one.';
    if (mood === 'wrong') return 'A brave try. Listen to another one.';
    if (mood === 'pass') return `Wisely answered, ${name}. The way is yours!`;
    if (mood === 'fail') return 'You were brave today. I will wait here for you.';
    return s.growth
        ? 'You filled the road with stars and woke the runes. Now answer my riddles, and the Portal is yours!'
        : `You filled your goal and woke every rune. Answer ${s.toPass} of my ${s.questions} riddles, and the Portal is yours!`;
}

/** One stone per riddle: answered, missed, the one being asked, still to come. */
export function pipsHtml(s) {
    return Array.from({ length: s.questions }, (_, i) => {
        const r = s.results[i];
        const cls = r === true ? ' is-right' : r === false ? ' is-wrong' : i === s.results.length && !s.finished ? ' is-now' : '';
        const mark = r === true ? '<i class="fas fa-check" aria-hidden="true"></i>' : r === false ? '<i class="fas fa-minus" aria-hidden="true"></i>' : s.growth ? '<i class="fas fa-star" aria-hidden="true"></i>' : i + 1;
        return `<span class="pg-pip${cls}">${mark}</span>`;
    }).join('');
}

export const waitingHtml = () => `
    <div class="pg-sheet pg-sheet--wait"><p class="pg-wait"><i class="fas fa-feather-pointed" aria-hidden="true"></i>The Guardian is choosing a riddle…</p></div>`;

export function riddleHtml(s) {
    const c = s.challenge;
    return `
        <div class="pg-sheet" tabindex="-1">
            <p class="pg-count">${s.growth ? 'The Guardian asks' : `Riddle ${s.results.length + 1} of ${s.questions}`}</p>
            <p class="pg-riddle${c.text.length > 110 ? ' pg-riddle--long' : ''}">${esc(c.text)}</p>
            ${c.answer ? `<button type="button" class="pg-answer" data-pg-act="answer" aria-expanded="false"><i class="fas fa-eye" aria-hidden="true"></i><span>Show the answer</span><b>${esc(c.answer)}</b></button>` : ''}
            <div class="pg-actions">
                <button type="button" class="pg-btn pg-btn--right" data-pg-act="right"><i class="fas fa-check" aria-hidden="true"></i>Right!</button>
                <button type="button" class="pg-btn" data-pg-act="wrong"><i class="fas fa-hourglass-half" aria-hidden="true"></i>Not this time</button>
                <button type="button" class="pg-link" data-pg-act="another"><i class="fas fa-rotate" aria-hidden="true"></i>Another riddle</button>
            </div>
        </div>`;
}

export function endHtml(s, passed) {
    const right = s.results.filter(Boolean).length;
    const name = esc(s.classData.name || 'heroes');
    const text = passed
        ? (s.growth ? `What lovely answers! Step through, ${name}!` : `${right} of ${s.questions} right. Step through, ${name}!`)
        : (s.growth ? 'The Guardian asks again next lesson. Every star stays, and every rune still glows.' : `${right} of ${s.questions} right, and ${s.toPass} are needed. The Guardian asks again next lesson. Every star and every rune stays lit.`);
    return `
        <div class="pg-sheet pg-sheet--${passed ? 'pass' : 'fail'}" tabindex="-1">
            <h3 class="pg-end__title">${passed ? 'The Guardian bows. The Portal opens!' : 'The Guardian waits for another day'}</h3>
            <p class="pg-end__text">${text}</p>
            <div class="pg-actions"><button type="button" class="pg-btn pg-btn--right" data-pg-close><i class="fas ${passed ? 'fa-door-open' : 'fa-check'}" aria-hidden="true"></i>${passed ? 'Step through' : 'Until next lesson'}</button></div>
        </div>`;
}

/** The whole scene round `stage` (the gate's markup), its papyrus still to be written on. */
export function guardianSceneHtml(s, { stage, tier = 'full' }) {
    return `
        <section class="pg-frame" data-tier="${tier}" role="dialog" aria-modal="true" aria-labelledby="pg-title">
            ${stage}
            <div class="pg-top">
                <p>${esc(s.classData.logo || '📚')} ${esc(s.classData.name || 'Our class')}${s.growth ? '' : `<span class="pg-top__rank">${rankCrestSvg(s.status.level)}${esc(s.status.rank.title)}</span>`}</p>
                <h2 id="pg-title">The Guardian of the Portal</h2>
            </div>
            <p class="pg-speech" aria-live="polite"><span data-pg-words>${esc(guardianWords(s))}</span></p>
            <div class="pg-desk">
                <div class="pg-pips" data-pg-pips aria-hidden="true">${pipsHtml(s)}</div>
                <div class="pg-page" data-pg-page aria-live="polite">${waitingHtml()}</div>
            </div>
            <button type="button" class="pg-close" data-pg-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
        </section>`;
}
