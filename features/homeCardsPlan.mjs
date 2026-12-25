// Puts Home's lower half together: how tall each card stands, what the director chooses from that
// (features/homeDirector.mjs#directCards), and the columns as markup. Pure; the facts come from
// features/homeCards.js in the app and from the sample school in home-village-preview.js.
import { directCards, directPhoneCards } from './homeDirector.mjs';
import { boardCardHtml, newsCardHtml, weekCardHtml, wonderCardHtml } from './homeCardsView.mjs';
import { raceCardHtml, soonCardHtml, storyCardHtml, isLongStory } from './homeVillageView.mjs';
import { raceWords, skyLandmark } from './homeRace.mjs';

// ── How tall each card stands, in rem, in the wide column and in the narrow one ──
const rows = (n, each, per = 1) => Math.ceil(n / per) * each;
export function heightsOf({ week, news, board, wonder }, home = null) {
    const both = (n) => ({ main: n, side: n });
    const out = {};
    if (home) {
        if (home.story) {
            const letters = home.storyHtml.replace(/<[^>]*>/g, '').length;
            out.story = both((home.story.log?.imageUrl ? 14 : 10.5) + 8 + (isLongStory(home.storyHtml) ? 23 : Math.ceil(letters / 62) * 2.2));
        }
        out.race = both(home.race.length ? 16 + home.race.reduce((sum, r) => sum + (raceWords(r) ? 7.1 : 5.4) + (skyLandmark(r) ? 1.5 : 0), 0) : 15);
        out.soon = both(home.soon.length ? 13.5 + rows(home.soon.length, 4.6) : 15);
    }
    if (week) out.week = both(10.5 + Math.max(...week.days.map((d) => d.lessons.length + (d.special ? 0.7 : 0))) * 5.2);
    if (news?.length) out.news = both(4 + rows(news.length, 4.3));
    if (board?.length) out.board = { main: 5 + rows(board.length, 8.4, 2), side: 5 + rows(board.length, 8.4, 2) };
    if (wonder) out.wonder = both(18);
    return out;
}

// Small changes (one more star, one more line of news) never move the cards about while someone reads.
let settled = { key: '', plan: null };
function arrange(ask, note = '') {
    const key = `${ask.view}|${ask.stepKind}|${note}|${Object.keys(ask.heights).join()}`;
    if (settled.key !== key) settled = { key, plan: directCards(ask) };
    return settled.plan;
}

const extraHtml = (key, facts, options) => ({
    week: () => weekCardHtml(facts.week), news: () => newsCardHtml(facts.news, options),
    board: () => boardCardHtml(facts.board), wonder: () => (facts.wonder ? wonderCardHtml(facts.wonder.wonder, facts.wonder) : '')
}[key]());

/** The two columns of the whole-school view. */
export function schoolColumnsHtml(home, facts, { now = new Date(), landHtml = '', storyOpen = false } = {}) {
    const plan = arrange({ view: 'school', stepKind: home.step?.kind || '', heights: heightsOf(facts, home) }, home.story?.log.id);
    const card = {
        story: () => storyCardHtml(home.story, home.storyHtml, { landHtml, open: storyOpen }),
        race: () => raceCardHtml(home.race, { landHtml }), soon: () => soonCardHtml(home.soon, now)
    };
    const column = (keys) => keys.map((key) => (card[key] ? card[key]() : extraHtml(key, facts))).join('');
    return `<div class="hv-aside hv-aside--book">${column(plan.main)}</div><div class="hv-aside">${column(plan.side)}</div>`;
}

/** What stands under the Chronicle in one class's view. */
export function classUnderHtml(facts, stepKind = '') {
    const { under } = directCards({ view: 'class', stepKind, heights: heightsOf(facts) });
    return under.length ? `<div class="hlc-under" data-morph-key="under">${under.map((key) => extraHtml(key, facts, { oneClass: true })).join('')}</div>` : '';
}

/** The phone's cards, one below the other. */
export function phoneListHtml(facts, { stepKind = '', oneClass = false } = {}) {
    return directPhoneCards({ view: oneClass ? 'class' : 'school', stepKind, heights: heightsOf(facts) }).map((key) => extraHtml(key, facts, { oneClass })).join('');
}
