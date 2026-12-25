// templates/subscribe.js — the inside of the plan screen (ui/planScreen.js opens and runs it): shown
// when a school has no paid plan yet, its plan has ended, or it is suspended. Each plan is a
// building in the valley: a cottage, a guild house, a castle. Prices come from
// config/tiers/pricing.mjs. Loaded only when the screen is needed.
import { PLAN_PRICES, planPriceCopy } from '../config/tiers/pricing.mjs';
import { charmHtml } from '../features/homeCharms.mjs';
import { storySkyHtml } from '../ui/storyScene.js';
import { lumiSvg } from '../ui/lumiArt.mjs';

const PLANS = [
    {
        tier: 'starter',
        name: 'Starter',
        tagline: 'Turn every lesson into an adventure your students can’t wait for.',
        features: [
            'Stars for teamwork, creativity, respect and focus',
            'A Team Quest map your classes race across',
            'A monthly Ceremony your students count the days to',
            'A Mystic Market where hard-earned gold buys real rewards',
            'Projector Mode that brings your board to life',
            'Up to 3 teachers and 6 classes'
        ]
    },
    {
        tier: 'pro',
        name: 'Pro',
        tagline: 'The complete Quest for a thriving language school, with parents on board.',
        popular: true,
        features: [
            'Everything in Starter, plus:',
            'Four Guilds and a magical Sorting Ceremony',
            'Hero Classes and Skill Trees that reward real growth',
            'A class diary, calendar and attendance in one place',
            'Scholar’s Scroll for tests and dictations',
            'A Family Portal where parents follow every step',
            'Up to 6 teachers and 10 classes'
        ]
    },
    {
        tier: 'elite',
        name: 'Elite',
        tagline: 'The full magic for your whole school, with AI that gives you hours back every week.',
        features: [
            'Everything in Pro, plus:',
            'AI that writes the class diary, reports and certificates',
            'Quiz of the Week and the four Training Grounds games',
            'Familiars and a hero portrait for every student',
            'A School Office for your secretary',
            'Unlimited teachers and classes',
            'Priority support from a real person'
        ]
    }
];

const HOUSES = { starter: 'cottage', pro: 'hall', elite: 'castle' };
const TICK = '<svg class="plan-tick" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9"/><path d="M5.6 10.4 8.7 13.4 14.4 6.9"/></svg>';
const CHEVRON = '<svg class="plan-chevron" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.5 7.5 10 13l5.5-5.5"/></svg>';
const POPULAR_STAR = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M10 1.5 12.4 7l6 .6-4.5 4 1.3 5.9L10 14.4 4.800 17.5l1.3-5.9-4.5-4 6-.6Z"/></svg>';
const FURTHER = /plus:$/;

function priceBlock(tier) {
    if (!PLAN_PRICES[tier]) return '';
    return ['year', 'month'].map((interval) => {
        const copy = planPriceCopy(tier, interval);
        return `
                <div data-price-interval="${interval}" class="plan-price${interval === 'year' ? '' : ' hidden'}">
                    <p class="plan-price__line"><span class="plan-price__amount">${copy.amount}</span> <span class="plan-price__unit">${copy.unit}</span> <span class="plan-price__vat">${copy.vat}</span></p>
                    <p class="plan-price__note">${copy.note}</p>
                </div>`;
    }).join('');
}

function planCard(plan) {
    return `
        <article class="plan-lot plan-lot--${plan.tier}" aria-labelledby="plan-name-${plan.tier}">
            <div class="plan-house" aria-hidden="true"><img data-story="${HOUSES[plan.tier]}" alt="" draggable="false" decoding="async"></div>
            <div class="plan-board">
                <h2 class="plan-name" id="plan-name-${plan.tier}">${plan.name}</h2>
                ${plan.popular ? `<p class="plan-popular">${POPULAR_STAR}Most popular</p>` : ''}
                <p class="plan-tagline">${plan.tagline}</p>
                ${priceBlock(plan.tier)}
                <button type="button" id="subscribe-${plan.tier}-btn" data-plan-label="Choose ${plan.name}" class="plan-choose">Choose ${plan.name}</button>
                <ul class="plan-features">
                    ${plan.features.map((feature) => (FURTHER.test(feature)
                        ? `<li class="plan-features__lead">${feature}</li>`
                        : `<li>${TICK}<span>${feature}</span></li>`)).join('')}
                </ul>
            </div>
        </article>`;
}

const OUTCOMES = [
    ['star', 'Students who can’t wait for English', 'Stars, guilds and quests turn effort and kindness into something every child wants to earn.'],
    ['hourglass', 'Teachers with hours back', 'Diaries, reports and quizzes that used to take evenings are ready in minutes.'],
    ['heart', 'Parents who see it all', 'Families follow progress, homework and every proud moment from home.']
];

const PROMISES = [
    ['sun', 'Summer is on us', 'Monthly plans are charged September to June only, and your school stays open all summer.'],
    ['calendar', 'Made for the school year', 'Yearly renews every 1 September. Join mid-year and pay only for the months left.'],
    ['compass', 'Free to change', 'Move up a plan or cancel any time. Cancelling simply ends with the period you paid for.'],
    ['padlock', 'Safe and secure', 'Payments are handled by Stripe. Your school’s work is never deleted if a plan ends.']
];

const FAQ = [
    ['When will we be charged?', 'Yearly: today for the rest of this school year, then once every 1 September. Monthly: on the 1st of each month from September to June. Starting in July or August? Your first charge waits until 1 September.'],
    ['Do prices include VAT?', 'Prices are before VAT. Greek VAT (24%) is added at checkout, where you can also add your ΑΦΜ so your invoice is ready for your accountant.'],
    ['What happens to our work if a plan ends?', 'Nothing is lost. The app simply pauses, and the moment you renew, every star, story and diary page is exactly where you left it.'],
    ['Can we change plans later?', 'Of course. Move up when your school grows, or switch between monthly and yearly, straight from your School Office.'],
    ['Is there a founding-school offer?', 'Yes. The first schools to join receive a code for an extra discount on their first year. Enter it on the payment page.']
];

const rows = (list) => list.map(([charm, title, text]) => `
                            <li>${charmHtml(charm)}<div><h3>${title}</h3><p>${text}</p></div></li>`).join('');

export const planScreenHTML = () => `
        <div class="plan-scene" aria-hidden="true">
            ${storySkyHtml()}
            <img class="plan-realm" data-story="realm" alt="" draggable="false" decoding="async">
        </div>

        <div class="plan-page">
            <header class="plan-head">
                ${charmHtml('castle')}
                <div class="plan-head__names">
                    <p id="subscribe-school-name"></p>
                    <p class="plan-head__brand">The Great Class Quest</p>
                </div>
                <button type="button" id="subscribe-signout-btn" class="plan-signout">Sign out</button>
            </header>

            <section class="plan-title">
                <p id="subscribe-eyebrow">Choose your plan</p>
                <h1 id="subscribe-headline">Make every lesson an adventure</h1>
                <p id="subscribe-lead">Your school is ready. Choose the plan that fits and start your Quest today.</p>
            </section>

            <div id="subscribe-plans">
                <div id="subscribe-interval-switch" class="plan-switch" role="group" aria-label="How would you like to pay?">
                    <button type="button" data-billing-interval="year" aria-pressed="true">Yearly <span>save ~20%</span></button>
                    <button type="button" data-billing-interval="month" aria-pressed="false">Monthly <span>Sept–June</span></button>
                </div>

                <p id="subscribe-status" class="plan-status hidden" aria-live="polite"></p>

                <div id="subscribe-plan-cards" class="plan-street">
                    ${PLANS.map(planCard).join('')}
                </div>

                <p id="subscribe-refresh-hint" class="plan-hint hidden">Paid already? It unlocks within a minute; reload this page if it has not.</p>

                <div class="plan-book">
                    <ul class="plan-leaf">${rows(OUTCOMES)}
                    </ul>
                    <ul class="plan-leaf">${rows(PROMISES)}
                    </ul>
                </div>

                <section class="plan-faq" aria-labelledby="plan-faq-title">
                    <h2 id="plan-faq-title">Questions</h2>
                    ${FAQ.map(([question, answer]) => `
                    <details>
                        <summary>${question}${CHEVRON}</summary>
                        <p>${answer}</p>
                    </details>`).join('')}
                </section>

                <section class="plan-close">
                    <span class="plan-close__lumi" aria-hidden="true">${lumiSvg('plan-lumi')}</span>
                    <div>
                        <h2>Tomorrow’s lesson could be the first chapter</h2>
                        <p>Choose your plan in a minute and watch your students light up on their very first quest.</p>
                    </div>
                    <button type="button" id="subscribe-back-to-plans" class="plan-choose">Choose my plan</button>
                </section>
                <p class="plan-small">All prices are per school and before VAT (24%).</p>
            </div>

            <div id="subscribe-paused" class="plan-paused hidden">
                <span class="plan-paused__lumi" aria-hidden="true">${lumiSvg('plan-rest')}</span>
                <p id="subscribe-paused-text"></p>
            </div>
        </div>`;
