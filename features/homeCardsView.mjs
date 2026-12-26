// Home's lower cards beside the story, the race and what is coming: the week ahead, a minute of
// wonder, good news and the Quest Board. Each is made of its own stuff (cloth, night sky, paper,
// cork), so the page never looks like the same box again and again. Which of them are shown is the
// director's choice (features/homeDirector.mjs#directCards).
// Pure markup from features/homeCardFacts.mjs. Styles: styles/home_cards.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { charmHtml } from './homeCharms.mjs';
import { ribbonTitle } from './homeVillageView.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';
import { dayCharmHtml } from '../ui/dayCharms.mjs';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { sealArtHtml } from './heroSealsCore.mjs';
import { heroFaceAttr } from '../ui/core/heroFace.mjs';

const crest = (cls) => `<span class="hlc-crest" aria-hidden="true">${classLogoHtml(cls.logo || '📚')}</span>`;

/** The teacher's own lessons for seven days, each day a cloth on one line. */
export function weekCardHtml(week) {
    if (!week) return '';
    const day = ({ date, inDays, lessons, special }) => {
        const closed = special?.closed && !lessons.length;
        return `<li class="hlc-day${inDays === 0 ? ' is-today' : ''}${closed ? ' is-closed' : ''}${lessons.length ? '' : ' is-free'}${special ? ' is-special' : ''}"><span class="hlc-day__head"><small>${inDays === 0 ? 'Today' : date.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${date.getDate()}</b></span>${special ? `<span class="hlc-day__special" title="${esc(special.name)}">${dayCharmHtml(special.icon || '✨')}<small>${esc(special.name)}</small></span>` : ''}${lessons.map((c) => `<button type="button" class="hlc-lesson shortcut-action-btn" data-action="open-roster" data-id="${esc(c.id)}" title="${esc(c.name)}">${crest(c)}<span><b>${esc(c.name)}</b><small>${esc(c.timeStart || '')}</small></span></button>`).join('')}${lessons.length || special ? '' : '<span class="hlc-day__free">free</span>'}</li>`;
    };
    return `<section class="hv-card hlc-card hlc-card--week" data-morph-key="card-week">${ribbonTitle('calendar', week.after ? 'When lessons start again' : 'Your week ahead')}<div class="hv-card__body"><ol class="hlc-week">${week.days.map(day).join('')}</ol></div></section>`;
}

/** The badge that says what a piece of news is about. */
function newsBadge(x) {
    if (x.kind === 'power') return `<span class="hlc-news__badge hlc-news__badge--power">${powerIconHtml(x.power)}</span>`;
    if (x.kind === 'seal') return `<span class="hlc-news__badge hlc-news__badge--seal">${sealArtHtml(x.seal, { size: 30 })}</span>`;
    return `<span class="hlc-news__badge">${charmHtml({ crown: 'crown', portal: 'portalOpen', bounty: 'target' }[x.kind])}</span>`;
}

function newsFace(x) {
    if (!x.hero) return `<span class="hlc-news__face hlc-news__face--class" aria-hidden="true">${classLogoHtml(x.cls.logo || '📚')}</span>`;
    return x.hero.avatar
        ? `<img class="hlc-news__face" src="${esc(x.hero.avatar)}" alt="${esc(x.name)}" loading="lazy" decoding="async">`
        : `<span class="hlc-news__face hlc-news__face--letter"${heroFaceAttr(x.hero.id)}>${esc(x.name.charAt(0))}</span>`;
}

/** What went well this week. In a class's own view the class is not named again. */
export function newsCardHtml(news, { oneClass = false } = {}) {
    if (!news?.length) return '';
    return `<section class="hv-card hlc-card hlc-card--news" data-morph-key="card-news">${ribbonTitle('sun', 'Good news')}<div class="hv-card__body"><ul class="hlc-news">${news.map((x) => `
        <li data-kind="${x.kind}" data-morph-key="news-${esc(x.hero?.id || `${x.kind}-${x.cls.id}`)}"><span class="hlc-news__who">${newsFace(x)}${newsBadge(x)}</span><p><b>${esc(x.name)}</b> ${esc(x.words)}<small>${esc([oneClass || !x.hero ? '' : x.cls.name, x.when].filter(Boolean).join(' · '))}</small></p></li>`).join('')}</ul></div></section>`;
}

/** The homework that waits for its lesson, pinned on cork. */
export function boardCardHtml(notes) {
    if (!notes?.length) return '';
    return `<section class="hv-card hlc-card hlc-card--board" data-morph-key="card-board">${ribbonTitle('scroll', 'Homework to check')}<div class="hv-card__body"><div class="hlc-board" data-notes="${notes.length}">${notes.map(({ cls, text, pages, when }) => `
        <button type="button" class="hlc-note shortcut-action-btn" data-action="open-diary" data-id="${esc(cls.id)}" data-morph-key="note-${esc(cls.id)}"><span class="hlc-note__top">${crest(cls)}<b>${esc(cls.name)}</b><small>${esc(when)}</small></span>${text ? `<span class="hlc-note__text">${esc(text)}</span>` : ''}${pages ? `<span class="hlc-note__copy">${pages} photocopied ${pages === 1 ? 'page' : 'pages'}</span>` : ''}</button>`).join('')}</div></div></section>`;
}

/** The words of one wonder; the answer is in the page only once it was asked for. */
export function wonderInnerHtml(wonder, { shown = false } = {}) {
    const long = wonder.say.length > 110;
    return `<p class="hlc-wonder__kind">${esc(wonder.name)}</p><p class="hlc-wonder__say${wonder.short ? ' is-word' : long ? ' is-long' : ''}">${esc(wonder.say)}</p>${wonder.more && !shown ? `<p class="hlc-wonder__more">${esc(wonder.more)}</p>` : ''}${wonder.answer && shown ? `<p class="hlc-wonder__answer">${esc(wonder.answer)}</p>` : ''}
        <div class="hlc-wonder__do">${wonder.answer && !shown ? `<button type="button" class="hlc-wonder__btn is-main" data-home-wonder="show">${esc(wonder.ask)}</button>` : ''}<button type="button" class="hlc-wonder__btn" data-home-wonder="next">Another one</button>${wonder.wall ? `<button type="button" class="hlc-wonder__btn hlc-wonder__btn--wall" data-home-wonder="wall">On the projector</button>` : ''}</div>`;
}

/** One small wonder for the class that comes next: to open a lesson with, or to end it. */
export function wonderCardHtml(wonder, { cls = null, shown = false } = {}) {
    if (!wonder) return '';
    return `<section class="hv-card hlc-card hlc-card--wonder" data-morph-key="card-wonder"><span class="hlc-stars" aria-hidden="true"></span>${ribbonTitle('bulb', 'A minute of wonder')}<div class="hv-card__body">${cls ? `<p class="hlc-wonder__for">${crest(cls)}for ${esc(cls.name)}</p>` : ''}<div class="hlc-wonder" data-wonder="${esc(wonder.id)}" aria-live="polite">${wonderInnerHtml(wonder, { shown })}</div></div></section>`;
}
