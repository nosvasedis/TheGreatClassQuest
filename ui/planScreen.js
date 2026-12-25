// ui/planScreen.js — the plan screen: a school without a running plan chooses one here (or reads
// that it is paused). app.js#showSubscribeScreen opens it; the words and the drawing are in
// templates/subscribe.js, the look in styles/plan_screen.css. Prices and payment rules live in
// config/tiers/pricing.mjs and utils/billing.js; this file only shows them.
import '../styles/plan_screen.css';
import { planScreenHTML } from '../templates/subscribe.js';
import { familySpeaksGreek } from '../utils/familyLang.js';
import { HEADER_ICON_EXIT } from './headerIcons.mjs';
import { authSpinner } from './authIcons.mjs';
import { dressStoryScene } from './storyScene.js';

// What the plan screen says for each situation. Families never see prices.
const PLAN_SCREEN_COPY = {
    pending: {
        eyebrow: 'Your adventure starts here',
        headline: 'Make every lesson an adventure',
        lead: 'Your school is ready. Choose the plan that fits and start your Quest today.'
    },
    expired: {
        eyebrow: 'Welcome back',
        headline: 'Your Quest is waiting for you',
        lead: 'Renew your plan and pick up exactly where you left off. Every star, story and diary page is safe and waiting.'
    },
    suspended: {
        eyebrow: 'A short pause',
        paused: 'Your school’s access is paused for now, and everything you have created is safe. Get in touch with us and we will have you back on your Quest in no time.'
    },
    family: {
        eyebrow: 'A short pause',
        paused: 'Your child’s school has paused The Great Class Quest for a little while. Every star and story is safe. Please contact the school office for more.'
    },
    familyGreek: {
        eyebrow: 'Μια μικρή παύση',
        paused: 'Το σχολείο του παιδιού σας έχει σταματήσει για λίγο το The Great Class Quest. Όλα τα αστέρια και οι ιστορίες είναι ασφαλή. Για περισσότερα, επικοινωνήστε με τη γραμματεία.'
    }
};

const byId = (id) => document.getElementById(id);

function build() {
    const screen = byId('subscribe-screen');
    if (screen && !screen.firstElementChild) screen.innerHTML = planScreenHTML();
    return screen;
}

function say(message) {
    const status = byId('subscribe-status');
    status.textContent = message || '';
    status.classList.toggle('hidden', !message);
    // The message sits above the plans; on a phone the pressed button can be far below it.
    if (message) status.scrollIntoView({ block: 'nearest' });
}

/** The three buildings are fetched before the screen shows, so none of them pops in late. */
const picturesReady = (screen) => Promise.race([
    Promise.allSettled([...screen.querySelectorAll('.plan-realm, .plan-house img')].map((img) => img.decode())),
    new Promise((done) => { setTimeout(done, 1200); })
]);

export async function showPlanScreen({ audience = 'staff', accessState, schoolName, onlineBilling, requestCheckout, onSignOut }) {
    const screen = build();
    if (!screen) return;
    const situation = audience === 'family' ? 'family' : (accessState === 'suspended' ? 'suspended' : accessState === 'expired' ? 'expired' : 'pending');
    const canBuy = situation === 'pending' || situation === 'expired';
    const familyGreek = situation === 'family' && familySpeaksGreek();
    const copy = PLAN_SCREEN_COPY[familyGreek ? 'familyGreek' : situation];

    screen.dataset.planMode = canBuy ? 'plans' : 'paused';
    screen.lang = familyGreek ? 'el' : 'en';
    dressStoryScene(screen);
    screen.dataset.planGround = /-snow/.test(screen.querySelector('[data-story="cottage"]').src) ? 'snow' : 'green';

    const eyebrow = byId('subscribe-eyebrow');
    eyebrow.textContent = copy.eyebrow;
    // With no headline on the page, this line is the page's title.
    if (canBuy) { eyebrow.removeAttribute('role'); eyebrow.removeAttribute('aria-level'); }
    else { eyebrow.setAttribute('role', 'heading'); eyebrow.setAttribute('aria-level', '1'); }
    byId('subscribe-headline').classList.toggle('hidden', !canBuy);
    byId('subscribe-lead').classList.toggle('hidden', !canBuy);
    if (canBuy) {
        byId('subscribe-headline').textContent = copy.headline;
        byId('subscribe-lead').textContent = copy.lead;
    }
    byId('subscribe-school-name').textContent = schoolName;
    byId('subscribe-plans').classList.toggle('hidden', !canBuy);
    byId('subscribe-paused').classList.toggle('hidden', canBuy);
    byId('subscribe-paused-text').textContent = copy.paused || '';
    byId('subscribe-refresh-hint').classList.toggle('hidden', !canBuy);
    say('');

    const signOutBtn = byId('subscribe-signout-btn');
    signOutBtn.innerHTML = `${HEADER_ICON_EXIT}<span>${familyGreek ? 'Αποσύνδεση' : 'Sign out'}</span>`;
    signOutBtn.onclick = onSignOut;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    byId('subscribe-back-to-plans').onclick = () => byId('subscribe-interval-switch').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });

    // Yearly / Monthly switch: shows that price on every plan and is what checkout uses.
    let billingInterval = 'year';
    const intervalSwitch = byId('subscribe-interval-switch');
    const intervalButtons = intervalSwitch.querySelectorAll('[data-billing-interval]');
    const showInterval = (interval) => {
        billingInterval = interval === 'month' ? 'month' : 'year';
        intervalSwitch.dataset.interval = billingInterval;
        intervalButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.billingInterval === billingInterval)));
        screen.querySelectorAll('[data-price-interval]').forEach((block) => {
            block.classList.toggle('hidden', block.dataset.priceInterval !== billingInterval);
        });
    };
    intervalButtons.forEach((button) => { button.onclick = () => showInterval(button.dataset.billingInterval); });
    showInterval('year');

    const planButtons = ['starter', 'pro', 'elite'].map((tier) => byId(`subscribe-${tier}-btn`));
    // Back to rest: this screen can open again after a payment page or another sign-in.
    const rest = () => planButtons.forEach((button) => {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.textContent = button.dataset.planLabel;
    });
    rest();
    planButtons.forEach((button) => button.classList.toggle('hidden', !(canBuy && onlineBilling)));
    if (canBuy && onlineBilling) {
        planButtons.forEach((button) => {
            const tier = button.id.replace('subscribe-', '').replace('-btn', '');
            button.onclick = async () => {
                say('');
                planButtons.forEach((other) => { other.disabled = true; });
                button.setAttribute('aria-busy', 'true');
                button.innerHTML = `${authSpinner()}<span>Opening secure payment…</span>`;
                try {
                    const data = await requestCheckout({
                        tier,
                        interval: billingInterval,
                        successUrl: window.location.href,
                        cancelUrl: window.location.href
                    });
                    window.location.assign(data.url);
                } catch (e) {
                    console.error(e);
                    rest();
                    say(e.message || 'Could not open checkout right now.');
                }
            };
        });
    } else if (canBuy) {
        // Only the founding school cannot pay online, and it never reaches this screen.
        say('Online payment is not available for this school. Please contact us to choose a plan.');
    }

    await picturesReady(screen);
    screen.classList.remove('hidden');
    screen.scrollTop = 0;
}
