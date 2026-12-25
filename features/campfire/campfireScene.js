// Hero Campfire projector scene (lazy). Four teacher-paced steps under a painted night: Today, Talk,
// Promises, Good night. Nothing is spoken, everything is visual; no timers or admin text on the projector.
import { quietly } from '../../utils/runtimeMetrics.js';
import './campfire.css';
import { CAMPFIRE_STAGES, campfireWordHint } from '../heroCampfireCore.mjs';
import { evaluateOathEvidence, emberStory, CATEGORY_META } from '../emberOathCore.mjs';
import { goodNightLine, lessonForMoment } from '../oathCalendar.mjs';
import { campfireMoon, fireflyMarkup, constellationMarkup, constellationKinds, flameMark, escapeCampfire as esc } from './campfireArt.js';
import { NIGHT_MARKUP, LAND_MARKUP, HEARTH_MARKUP, paintNight } from './nightArt.js';
import { detectDevicePerformance } from '../../utils/devicePerformance.mjs';
import { SKY_ZOOM_REST, SKY_ZOOM_LOOK, zoomSky } from '../campfireSkyCamera.mjs';
import { createCampfireFire } from './campfireFire.js';
import { FIRE_H, FIRE_BASE } from './fireParticlesCore.mjs';
import { createCampfireAudio } from './campfireAudio.js';
import { checkInEmberOath, keepEmberOath, getOathFacts, completeClassFigure } from '../../db/actions/emberOaths.js';
import { figureCompletedBy, FIGURE_TEAM_QUEST_BONUS } from '../campfireConstellation.mjs';
import { oathPerkFor } from '../oathStarPath.mjs';
import { personalSkyMarkup, perkMarkup, countUpGifts } from './oathStarPathView.js';
import { getGuildById } from '../guilds.js';
import { keptStarMarkup } from './keptStarArt.js';
import { powerOfMoment } from '../campfireDay.mjs';
import { powerIconHtml } from '../../ui/powerIcons.mjs';
import { heroFaceAttr } from '../../ui/core/heroFace.mjs';

const MOODS = [['flame', '🔥', 'We shone', 1.2], ['candle', '🕯️', 'Still growing', 0.8], ['moon', '🌙', 'A quiet day', 0.5]];
// The circle asks each child one question: "Did you keep your promise today?" Only 🔥 lights an ember.
const SEAT_MOODS = [['flame', '🔥', 'Yes, I tried'], ['candle', '🕯️', 'A little'], ['moon', '🌙', 'Not today']];
const EARLY_MOODS = [['flame', '😄', 'Happy', 1.2], ['candle', '🙂', 'Okay', 0.8], ['moon', '😴', 'Sleepy', 0.5]];
const STAGE_NAMES = { today: 'Today', talk: 'Talk', promises: 'Promises', night: 'Good night' };
const [TODAY, TALK, PROMISES, NIGHT] = [0, 1, 2, 3];
/** Names the guidebook and older links use for the moments inside the four steps. */
const STAGE_ALIAS = { kindling: 'today', words: 'today', question: 'talk', circle: 'promises', kept: 'promises', glow: 'night', sleep: 'night' };
const SPARKLE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0C21.6 12 28 18.4 40 20C28 21.6 21.6 28 20 40C18.4 28 12 21.6 0 20C12 18.4 18.4 12 20 0Z" fill="#fff6d6"/><circle cx="20" cy="20" r="4" fill="#fff"/></svg>';
let activeClose = null;

export function openCampfireScene({ session, students = [], oaths = [], oathFacts = {}, factsReady = null, day = null, onSave = async () => {}, onComplete = async () => {}, preview = false, performance = {} }) {
    activeClose?.();
    const previousFocus = document.activeElement, app = document.getElementById('app-screen'), oldInert = app?.inert;
    if (app) app.inert = true;
    const reducedMotion = performance.reducedMotion ?? Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const tier = performance.tier || detectDevicePerformance().tier, lite = tier === 'low';
    const moon = campfireMoon();
    const root = document.createElement('section');
    root.id = 'hero-campfire-scene'; root.className = 'cf-scene';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Hero Campfire');
    root.style.setProperty('--cf-moonlight', moon.light.toFixed(3));
    const tool = (action, icon, label, extra = '') => '<button type="button" class="cf-tool" data-action="' + action + '" aria-label="' + label + '" title="' + label + '"' + extra + '><i class="fas ' + icon + '" aria-hidden="true"></i></button>';
    root.innerHTML = NIGHT_MARKUP + '</div>' + moon.markup + '<div class="cf-sky-stars">' + constellationMarkup(oaths, { students }) + '</div>' + LAND_MARKUP +
        (lite || reducedMotion ? '' : fireflyMarkup()) + HEARTH_MARKUP + '<div class="cf-tint" aria-hidden="true"></div>' +
        '<header class="cf-top"><div class="cf-brand">' + flameMark + '<h1>Hero Campfire</h1></div><nav class="cf-progress" aria-label="Steps of the evening"></nav>' +
        '<div class="cf-tools">' + tool('telescope', 'fa-binoculars', 'Look up at our sky (L)', ' aria-pressed="false"') + tool('audio', 'fa-volume-high', 'Mute the fire (M)') + tool('fullscreen', 'fa-expand', 'Full screen (F)') + tool('close', 'fa-xmark', 'Close campfire') + '</div></header>' +
        '<div class="cf-ring" hidden></div><div class="cf-content" aria-live="polite"></div><p class="cf-star-plaque" hidden></p><div class="cf-fx" aria-hidden="true"></div><div class="cf-moment" hidden></div>' +
        '<aside class="cf-star-peek" hidden><b></b><p></p></aside>' +
        '<div class="cf-gaze-hint" hidden inert><span>Our sky of promises</span>' + tool('zoom-out', 'fa-minus', 'Draw back') + tool('zoom-in', 'fa-plus', 'Draw closer') + '<button type="button" class="gcq-btn cf-night-btn" data-action="telescope">Back to the fire</button></div>' +
        // Every picture-letter of the evening, drawn once under the veil, so no step waits for its font.
        '<span class="cf-warm" aria-hidden="true">🔥🕯️🌙✨⭐😄🙂😴🤲💬🎭</span>' +
        '<div class="cf-error" role="alert" hidden></div>' +
        '<footer class="cf-footer"><button type="button" data-action="skip" class="cf-quiet">Not today</button>' +
        '<div class="cf-nav"><button type="button" data-action="back" class="gcq-btn cf-night-btn"><i class="fas fa-arrow-left" aria-hidden="true"></i><span>Back</span></button><button type="button" data-action="next" class="gcq-btn cf-next"></button></div></footer>';
    document.body.append(root);
    if (reducedMotion) root.classList.add('cf-still');
    if (lite) root.classList.add('cf-lite');

    const hearth = root.querySelector('.cf-hearth');
    const painting = paintNight(root, { lite });
    // Firelight touches only the few warm layers, by opacity, about ten times a second.
    const litLayers = [...root.querySelectorAll('[data-lit]')];
    const fire = createCampfireFire(root.querySelector('canvas.cf-fire'), { ...performance, reducedMotion, startIntensity: 0,
        onLight: value => { const o = Math.min(1, value).toFixed(2); litLayers.forEach(layer => { layer.style.opacity = o; }); } });
    const fitHearth = () => root.style.setProperty('--cf-scale', Math.max(0.62, Math.min(1.6, innerHeight / 760, innerWidth / 760)).toFixed(3));
    fitHearth(); addEventListener('resize', fitHearth);

    let audio = null, step = 0, disposed = false, busy = false, moving = false, kindle = 'dark'; // dark → falling → lit
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); if (!disposed) fn(); }, ms); timeouts.add(id); return id; };
    const wait = ms => new Promise(resolve => later(resolve, ms));
    const checkedInIds = new Set(session.checkedInIds || []), keptOathIds = new Set(session.keptOathIds || []);
    let selfCheck = session.selfCheck || null, localOaths = [...oaths], wordsBurnt = 0;
    const burntWords = new Set(); // stays burnt when the teacher steps back to Word Embers
    const early = session.band === 'early', script = session.script;
    // Everyone here tonight who is growing a promise has a seat (Hero of the Day first). Their embers show how far it has come.
    const factsById = new Map(Object.entries(oathFacts || {}));
    const resultOf = oath => evaluateOathEvidence(oath, factsById.get(oath.id) || { today: session.date });
    const activeOathOf = id => localOaths.find(o => o.studentId === id && o.status === 'active');
    const momentDate = oath => (day && lessonForMoment(oath, day)) || session.date;
    const moodOf = oath => oath?.checkIns?.find(c => c.date === momentDate(oath))?.mood || '';
    const heroFirst = (a, b) => Number(b.id === session.heroStudentId) - Number(a.id === session.heroStudentId);
    const keptTonight = id => localOaths.some(o => o.studentId === id && o.status === 'kept' && keptOathIds.has(o.id));
    const seated = () => early ? [] : students.filter(s => activeOathOf(s.id) || keptTonight(s.id)).sort(heroFirst);
    const emberRow = (r, fresh = -1) => '<span class="cf-embers" role="img" aria-label="' + Math.min(r.count, r.target) + ' of ' + r.target + ' embers lit">' +
        Array.from({ length: Math.max(1, Math.min(12, r.target)) }, (_, i) => '<i class="' + (i < r.count ? 'is-lit' : '') + (i === fresh ? ' is-new' : '') + '"></i>').join('') + '</span>';
    let focusId = '', asleep = false; // the child whose promise is on the card; Good night: has the fire gone to sleep?
    const starCount = Math.max(6, Math.min(30, Number(session.stars) || 18));
    const starsToday = Number(session.starsToday) || 0;
    const content = root.querySelector('.cf-content'), ring = root.querySelector('.cf-ring'), fx = root.querySelector('.cf-fx');
    const moment = root.querySelector('.cf-moment'), error = root.querySelector('.cf-error'), nextBtn = root.querySelector('[data-action="next"]');
    const plaque = root.querySelector('.cf-star-plaque');
    const skyEl = root.querySelector('.cf-sky-stars');
    addShimmer();
    const peek = root.querySelector('.cf-star-peek');
    const extras = Object.fromEntries((script.embellishments || []).map(e => [String(e.word).toLowerCase(), e]));
    let gazing = false, zoom = 1, panX = 0, panY = 0, dragging = null;
    // "Who speaks first?": a fair spark that visits everyone present before anyone is picked twice.
    const spokeIds = new Set();
    let lastSpeaker = null, picking = false;

    // Warm sound starts with the scene (the teacher's click allows it); the 🔊 button mutes it.
    createCampfireAudio().then(created => { if (disposed) { created.dispose(); return; } audio = created; audio.setIntensity(0.1); syncAudioButton(); }).catch(() => { root.querySelector('[data-action="audio"]').hidden = true; });
    function syncAudioButton() {
        const b = root.querySelector('[data-action="audio"]');
        const label = audio?.muted ? 'Turn the fire sound on (M)' : 'Mute the fire (M)';
        b.firstElementChild.className = 'fas ' + (audio?.muted ? 'fa-volume-xmark' : 'fa-volume-high'); b.title = label; b.setAttribute('aria-label', label);
    }
    const setFire = value => { fire.setIntensity(value); audio?.setIntensity(value); };

    function writePlaque({ counting = false, lit = false, landed = 0 } = {}) {
        const total = starsToday || starCount, stars = n => '<b>' + n + '</b> ' + (n === 1 ? 'star' : 'stars');
        plaque.hidden = false;
        plaque.classList.toggle('is-lit', lit);
        const copy = lit ? stars(total) + ' lit our fire' : counting ? '<b>' + landed + '</b> of ' + stars(total) : 'Today we earned ' + stars(total);
        // Counting changes the number in place: no new nodes while stars are falling.
        const number = counting && plaque.querySelector('.is-counting b');
        if (number) { number.textContent = landed; return; }
        plaque.innerHTML = '<span class="cf-star-plaque__mark">' + SPARKLE + '</span><span class="' + (counting ? 'is-counting' : '') + '">' + copy + '</span>';
    }
    function skyKey() {
        const kinds = constellationKinds(localOaths);
        if (!kinds.length) return '';
        return '<ul class="cf-sky-key" aria-label="Each colour is a kind of promise">' + kinds.map(cat => {
            const meta = CATEGORY_META[cat] || CATEGORY_META.virtue;
            return '<li class="cf-sky-key--' + cat.replace('/', '-') + '"><i aria-hidden="true"></i>' + esc(meta.label) + '</li>';
        }).join('') + '</ul>';
    }
    function paintSky(highlightId = '') {
        skyEl.innerHTML = constellationMarkup(localOaths, { highlightId, students: early ? [] : students });
        addShimmer(highlightId);
    }
    /** Two sheets of light over the drawn stars: the sky twinkles without ever being drawn again. */
    function addShimmer(skipId = '') {
        const drawn = skyEl.querySelector('.cf-constellation');
        const marks = [...drawn.querySelectorAll('.cf-star')].filter(star => star.dataset.star !== skipId);
        if (!marks.length || reducedMotion) return;
        [0, 1].forEach(odd => {
            const sheet = drawn.cloneNode(false);
            sheet.setAttribute('class', 'cf-shimmer'); sheet.setAttribute('aria-hidden', 'true'); sheet.removeAttribute('role'); sheet.removeAttribute('aria-label');
            sheet.innerHTML = marks.filter((_, i) => i % 2 === odd).map(star => '<g transform="' + star.getAttribute('transform') + '">' + star.querySelector('.cf-star-aura').outerHTML + '<path d="' + star.querySelector('.cf-star-glint').getAttribute('d') + '" fill="#fff" opacity=".8"/></g>').join('');
            skyEl.append(sheet);
        });
    }
    function clampPan() {
        const w = skyEl.clientWidth || innerWidth;
        const h = skyEl.clientHeight || innerHeight;
        const maxX = Math.max(120, w * 0.46 * zoom);
        const maxY = Math.max(90, h * 0.4 * zoom);
        panX = Math.max(-maxX, Math.min(maxX, panX));
        panY = Math.max(-maxY, Math.min(maxY, panY));
    }
    function applyGazeTransform({ animate = false } = {}) {
        skyEl.classList.toggle('is-gaze-animate', !!animate);
        skyEl.style.setProperty('--cf-zoom', String(zoom));
        skyEl.style.setProperty('--cf-pan-x', panX + 'px');
        skyEl.style.setProperty('--cf-pan-y', panY + 'px');
        if (animate) later(() => skyEl.classList.remove('is-gaze-animate'), 900);
    }
    function hidePeek() { peek.hidden = true; }
    function showPeek(star, x, y) {
        if (!gazing || !star || dragging?.moved) return hidePeek();
        peek.querySelector('b').textContent = early ? '' : (star.getAttribute('data-name') || '');
        peek.querySelector('p').textContent = star.getAttribute('data-line') || 'A promise kept';
        peek.hidden = false;
        const box = peek.getBoundingClientRect();
        const w = box.width || 180, h = box.height || 72;
        const left = Math.min(innerWidth - w / 2 - 12, Math.max(w / 2 + 12, x));
        const flip = y < h + 28;
        peek.classList.toggle('is-below', flip);
        peek.style.left = left + 'px';
        peek.style.top = (flip ? y + 18 : y) + 'px';
    }
    function setGaze(on) {
        gazing = !!on;
        root.classList.toggle('is-sky-gaze', gazing);
        root.classList.remove('is-panning');
        fx.querySelectorAll('.cf-star-name').forEach(tag => tag.remove());
        fire.setIdle(gazing || !moment.hidden);
        root.querySelectorAll('[data-action="telescope"]').forEach(b => {
            b.setAttribute('aria-pressed', String(gazing));
        });
        const hint = root.querySelector('.cf-gaze-hint');
        hint.hidden = !gazing;
        hint.inert = !gazing;
        if (gazing) {
            zoom = SKY_ZOOM_LOOK; panX = 0; panY = 0; dragging = null;
            applyGazeTransform({ animate: !reducedMotion });
            audio?.twinkle();
        } else {
            zoom = SKY_ZOOM_REST; panX = 0; panY = 0; dragging = null; hidePeek();
            applyGazeTransform({ animate: !reducedMotion });
        }
    }
    function nudgeZoom(delta, clientX, clientY) {
        if (!gazing) return;
        const prev = zoom;
        zoom = zoomSky(zoom, delta);
        if (clientX != null && prev !== zoom) {
            const rect = skyEl.getBoundingClientRect();
            const ox = clientX - (rect.left + rect.width / 2);
            const oy = clientY - (rect.top + rect.height / 2);
            panX += ox * (1 - zoom / prev);
            panY += oy * (1 - zoom / prev);
        }
        clampPan();
        applyGazeTransform({ animate: clientX == null && !reducedMotion });
    }
    async function hydrateWordArt() {
        const chips = [...content.querySelectorAll('[data-word-art]')];
        if (!chips.length || !session.classId) return;
        try {
            const { getCampfireWordImage } = await import('./campfireWordArt.js');
            await Promise.all(chips.map(async img => {
                const url = await getCampfireWordImage(session.classId, img.dataset.wordArt);
                if (url && img.isConnected) {
                    img.src = url;
                    img.closest('.cf-ember-word')?.classList.add('has-art');
                }
            }));
        } catch { /* pictures are optional */ }
    }
    const heading = (text, body = '') => '<h2>' + esc(text) + '</h2>' + (body ? '<p class="cf-subtitle">' + esc(body) + '</p>' : '');
    const goldButton = (label, icon = 'fa-arrow-right') => '<span>' + label + '</span><i class="fas ' + icon + '" aria-hidden="true"></i>';
    const avatar = student => student?.avatar ? '<img src="' + esc(student.avatar) + '" alt="" loading="lazy">' : '<span' + heroFaceAttr(student?.id) + '>' + esc((student?.name || '✦').charAt(0).toUpperCase()) + '</span>';
    function coalPoint() {
        const r = hearth.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * (FIRE_BASE / FIRE_H) - 10 };
    }
    /** Move a fixed element along a gentle arc (Web Animations; resolves when it lands). */
    function fly(el, from, to, duration, { arc = -80, endScale = 0.45, easing = 'cubic-bezier(.45,.05,.7,.4)', trail = false } = {}) {
        el.style.left = '0px'; el.style.top = '0px';
        fx.append(el);
        if (reducedMotion || !el.animate) { el.remove(); return Promise.resolve(); }
        const mid = { x: (from.x + to.x) / 2 + (to.x > from.x ? -arc / 2 : arc / 2) * 0.4, y: Math.min(from.y, to.y) + arc };
        const stops = [[0, from], [0.08, from], [0.55, mid], [1, to]];
        const anim = el.animate([
            { transform: 'translate(' + from.x + 'px,' + from.y + 'px) scale(1)', opacity: 0 },
            { transform: 'translate(' + from.x + 'px,' + from.y + 'px) scale(1)', opacity: 1, offset: 0.08 },
            { transform: 'translate(' + mid.x + 'px,' + mid.y + 'px) scale(' + ((1 + endScale) / 2) + ')', opacity: 1, offset: 0.55 },
            { transform: 'translate(' + to.x + 'px,' + to.y + 'px) scale(' + endScale + ')', opacity: 0.85 }
        ], { duration, easing, fill: 'forwards' });
        let trailTimer = 0;
        if (trail) {
            // Where the traveller is comes from the animation's own progress: no layout reads per dot.
            const at = p => {
                for (let i = 1; i < stops.length; i++) {
                    const [o1, a] = stops[i - 1], [o2, b] = stops[i];
                    if (p <= o2) { const k = (p - o1) / Math.max(0.0001, o2 - o1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
                }
                return to;
            };
            trailTimer = setInterval(() => {
                const p = anim.effect?.getComputedTiming?.().progress;
                if (p == null || disposed) return;
                const point = at(p), dot = document.createElement('span');
                dot.className = 'cf-trail'; dot.style.left = point.x + 'px'; dot.style.top = point.y + 'px';
                fx.append(dot); later(() => dot.remove(), 900);
            }, lite ? 70 : 40);
        }
        return anim.finished.catch(quietly('features/campfire/campfireScene.js')).then(() => { clearInterval(trailTimer); el.remove(); });
    }

    // ─── 0 · Kindling: today's stars fall into the sleeping coals ──────────────────
    async function lightTheFire() {
        if (kindle !== 'dark') return;
        kindle = 'falling'; paintNext();
        const total = starsToday || starCount;
        writePlaque({ counting: true, landed: 0 });
        if (reducedMotion) { writePlaque({ lit: true }); return ignite(); }
        let landed = 0;
        const flights = [];
        for (let i = 0; i < starCount; i++) {
            flights.push(wait(i * Math.max(70, 2600 / starCount)).then(() => {
                if (kindle !== 'falling') return;
                const star = document.createElement('span'); star.className = 'cf-kindle-star'; star.innerHTML = SPARKLE;
                star.style.setProperty('--size', (18 + Math.random() * 16).toFixed(0) + 'px');
                const target = coalPoint();
                const from = { x: innerWidth * (0.08 + Math.random() * 0.84), y: innerHeight * (0.04 + Math.random() * 0.22) };
                return fly(star, from, { x: target.x + (Math.random() - 0.5) * 60, y: target.y }, 1200 + Math.random() * 500, { arc: -60 - Math.random() * 80, endScale: 0.35 }).then(() => {
                    if (kindle !== 'falling') return;
                    landed++;
                    writePlaque({ counting: true, landed: Math.round(landed / starCount * total) });
                    fire.flare('#ffe6a8', 0.22); setFire(0.08 + 0.5 * landed / starCount); audio?.tink();
                });
            }));
        }
        await Promise.all(flights);
        if (kindle === 'falling') { await wait(250); ignite(); }
    }
    function ignite({ quiet = false } = {}) {
        if (kindle === 'lit') return;
        kindle = 'lit';
        fx.querySelectorAll('.cf-kindle-star').forEach(s => s.remove());
        fire.ignite(); audio?.ignite(); setFire(1);
        root.classList.add('is-ignited');
        if (step === TODAY) {
            writePlaque({ lit: true });
            if (!quiet) showStage(TODAY, { force: true });
        }
    }

    /** A word lands in the fire: the fire roars, sparks shoot up, the word rises as light, and the fire stays a little stronger. */
    const burnLine = total => wordsBurnt >= total ? 'All our words are in the fire!' : wordsBurnt + ' of ' + total + ' in the fire';
    function feedTheFire(word) {
        const total = (script.words || []).length || (script.pattern ? 1 : 0);
        wordsBurnt++;
        const hue = ['#ffd27a', '#ffb86b', '#ffe39a', '#ff9d5c', '#fff0b3', '#ffc36e'][wordsBurnt % 6];
        fire.feed(hue); audio?.feed(); audio?.setIntensity(Math.min(1.3, 1 + wordsBurnt * 0.05));
        const at = coalPoint();
        const ghost = document.createElement('span'); ghost.className = 'cf-word-ghost'; ghost.textContent = word;
        ghost.style.left = at.x + 'px'; ghost.style.top = (at.y - 60) + 'px';
        fx.append(ghost); later(() => ghost.remove(), 2600);
        const ring = document.createElement('span'); ring.className = 'cf-feed-ring'; ring.style.left = at.x + 'px'; ring.style.top = at.y + 'px';
        fx.append(ring); later(() => ring.remove(), 1200);
        const count = content.querySelector('.cf-word-count');
        if (count) {
            count.textContent = burnLine(total);
            count.classList.remove('is-bumping'); void count.offsetWidth; count.classList.add('is-bumping');
        }
        if (wordsBurnt >= total && total) later(() => { fire.feed('#fff6d6'); fire.flare('#fff6d6', 0.6); audio?.chime(); }, 700);
    }

    // ─── The circle of children round the fire ───────────────────────────────────
    const faceOf = id => ring.querySelector('[data-student="' + CSS.escape(id) + '"]');
    function faceMarkup(student, i) {
        const oath = step === PROMISES ? activeOathOf(student.id) : null, guild = getGuildById(student.guildId);
        const mood = moodOf(oath), kept = step === PROMISES && !oath, ready = oath && isReady(oath);
        const inside = '<span class="cf-face-pic">' + avatar(student) + (student.id === session.heroStudentId ? '<i class="fas fa-crown cf-crown" aria-hidden="true"></i>' : '') +
            '<b class="cf-face-mark" aria-hidden="true">' + (kept ? '⭐' : ready ? '✨' : mood ? MOODS.find(m => m[0] === mood)[1] : '') + '</b></span>' +
            '<span class="cf-face-name">' + esc(String(student.name || '').split(' ')[0]) + '</span>';
        const cls = 'cf-face' + (mood ? ' is-' + mood : '') + (ready ? ' is-ready' : '') + (kept ? ' is-kept' : '') + (student.id === session.heroStudentId ? ' is-crowned' : '');
        const attrs = ' data-student="' + esc(student.id) + '" style="--i:' + i + (guild?.primary ? ';--guild:' + esc(guild.primary) : '') + '"';
        return step === PROMISES && oath
            ? '<button type="button" class="' + cls + '"' + attrs + ' data-focus="' + esc(student.id) + '" aria-label="' + esc(student.name) + ': show the promise">' + inside + '</button>'
            : '<span class="' + cls + '"' + attrs + '>' + inside + '</span>';
    }
    function renderRing() {
        const circle = step === TODAY ? [] : step === PROMISES && !early ? seated() : [...students].sort(heroFirst);
        ring.hidden = !circle.length;
        root.classList.toggle('has-ring', circle.length > 0);
        if (!circle.length) { ring.innerHTML = ''; ring.dataset.for = ''; return; }
        // The same children stay where they sit when the evening moves on.
        const key = step + ':' + circle.map(s => s.id).join();
        if (ring.dataset.for === key) { circle.forEach((s, i) => { const el = faceOf(s.id); if (el) el.outerHTML = faceMarkup(s, i); }); }
        else {
            const half = Math.ceil(circle.length / 2);
            ring.dataset.for = key;
            ring.classList.toggle('is-big', circle.length <= 8);
            ring.classList.toggle('is-crowd', circle.length > 16);
            ring.innerHTML = '<div class="cf-side is-left">' + circle.slice(0, half).map(faceMarkup).join('') + '</div><div class="cf-side is-right">' + circle.slice(half).map(faceMarkup).join('') + '</div>';
        }
        markFocus();
    }
    const markFocus = () => ring.querySelectorAll('.cf-face').forEach(el => el.classList.toggle('is-focus', step === PROMISES && el.dataset.student === focusId));
    /** A check-in: the face by the fire reacts at once, with a burst in the mood's colour. */
    function reactFace(studentId, mood) {
        const face = faceOf(studentId); if (!face) return;
        const student = students.find(s => s.id === studentId), i = Number(face.style.getPropertyValue('--i')) || 0;
        face.outerHTML = faceMarkup(student, i); markFocus();
        const pic = faceOf(studentId).querySelector('.cf-face-pic');
        if (reducedMotion || !mood) return;
        pic.parentElement.classList.add('is-reacting');
        const burst = document.createElement('span'); burst.className = 'cf-react'; burst.setAttribute('aria-hidden', 'true');
        burst.innerHTML = '<i class="cf-react-ring"></i>' + Array.from({ length: lite ? 6 : 12 }, (_, k, n = lite ? 60 : 30) => '<i class="cf-react-dot" style="--a:' + (k * n + Math.random() * 14).toFixed(0) + 'deg;--d:' + (46 + Math.random() * 30).toFixed(0) + 'px"></i>').join('');
        pic.append(burst); later(() => burst.remove(), 1300);
    }

    // ─── Talk: who speaks first? ─────────────────────────────────────────────────
    /** A fair spark hops round the real faces and lands on one of them. */
    async function passTheSpark(btn) {
        if (picking || students.length < 2) return;
        picking = true; btn.disabled = true;
        let pool = students.filter(st => !spokeIds.has(st.id));
        if (!pool.length) { spokeIds.clear(); pool = students.filter(st => st.id !== lastSpeaker?.id); }
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        const light = (student, final) => {
            ring.querySelectorAll('.is-lit-up,.is-chosen').forEach(el => el.classList.remove('is-lit-up', 'is-chosen'));
            faceOf(student.id)?.classList.add(final ? 'is-chosen' : 'is-lit-up');
        };
        content.querySelector('.cf-speaker')?.classList.remove('is-in');
        const hops = reducedMotion ? 0 : 11 + Math.floor(Math.random() * 5);
        let previous = lastSpeaker?.id;
        for (let i = 0; i < hops; i++) {
            let next = students[Math.floor(Math.random() * students.length)];
            if (next.id === previous) next = students[(students.indexOf(next) + 1) % students.length];
            previous = next.id;
            light(next, false); audio?.tink();
            await wait(50 + Math.pow(i / hops, 2.2) * 340);
            if (disposed || step !== TALK) { picking = false; return; }
        }
        spokeIds.add(chosen.id); lastSpeaker = chosen;
        light(chosen, true);
        fire.flare(getGuildById(chosen.guildId)?.primary || '#ffe6a8', 0.45); audio?.glow(); audio?.twinkle();
        const said = content.querySelector('.cf-speaker');
        if (said) { said.innerHTML = '<b>' + esc(chosen.name) + '</b>'; void said.offsetWidth; said.classList.add('is-in'); }
        const button = content.querySelector('[data-pick]');
        if (button) { button.disabled = false; button.querySelector('span').textContent = 'Pass the spark on'; }
        picking = false;
    }

    // ─── Promises: one child at a time on a big card, everyone else round the fire ───
    const isReady = oath => resultOf(oath).ready || Boolean(script.readyOathIds?.includes(oath.id) && !factsById.has(oath.id));
    const waiting = () => seated().filter(s => { const o = activeOathOf(s.id); return o && (!moodOf(o) || isReady(o)); });
    const nextChild = afterId => { const list = seated(), at = list.findIndex(s => s.id === afterId), open = new Set(waiting().map(s => s.id)); return [...list.slice(at + 1), ...list.slice(0, at + 1)].find(s => open.has(s.id) && s.id !== afterId)?.id || ''; };
    function promiseCard(student) {
        const oath = activeOathOf(student.id), mood = moodOf(oath), ready = isReady(oath), guild = getGuildById(student.guildId);
        return '<article class="cf-promise' + (ready ? ' is-ready' : '') + '" data-card="' + esc(oath.id) + '"' + (guild?.primary ? ' style="--guild:' + esc(guild.primary) + '"' : '') + '>' +
            '<div class="cf-promise-pic">' + avatar(student) + '</div><div class="cf-promise-words"><h3>' + esc(student.name) + emberRow(resultOf(oath)) + '</h3>' +
            '<p>' + esc(oath.text || oath.projectorText) + '</p></div>' +
            '<div class="cf-moods" role="group" aria-label="' + esc(student.name) + ': did you keep your promise today?">' + SEAT_MOODS.map(([m, icon, label]) =>
                '<button type="button" class="cf-mood cf-mood--' + m + '" data-mood="' + m + '" data-oath="' + esc(oath.id) + '" aria-pressed="' + (mood === m) + '"><span aria-hidden="true">' + icon + '</span>' + label + '</button>').join('') + '</div>' +
            (ready ? '<button type="button" class="gcq-btn gcq-btn--gold cf-rise" data-keep="' + esc(oath.id) + '"><i class="fas fa-star" aria-hidden="true"></i><span>The promise is kept. Let it rise</span></button>' : '') + '</article>';
    }
    function promisesMarkup() {
        const circle = seated(), kept = keptCount(), student = circle.find(s => s.id === focusId && activeOathOf(s.id));
        if (student) return heading('Did you keep your promise today?') + promiseCard(student);
        const line = kept ? (kept === 1 ? 'One promise shines in our sky.' : kept + ' promises shine in our sky.') : circle.length ? 'Every promise has its light tonight.' : 'Our sky is waiting for its first star.';
        const sub = kept ? 'Every star up there was once a small promise.' : circle.length ? 'Keep a promise, and it becomes a star.' : 'A promise can be chosen in Ember Oaths. Kept, it shines here.';
        return '<div class="cf-sky-words">' + heading(line, sub) + (kept ? skyKey() : '') + '</div>';
    }
    /** Turn the big card to another child (or to the sky, when everyone has answered). */
    function focusChild(id) {
        focusId = id;
        root.classList.toggle('is-sky-featured', !id);
        content.innerHTML = promisesMarkup(); markFocus();
        const card = content.firstElementChild.nextElementSibling || content.firstElementChild;
        if (!reducedMotion) card.animate([{ opacity: 0, transform: 'translateY(22px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
    }

    // ─── A promise kept ──────────────────────────────────────────────────────────
    const keptCount = () => localOaths.filter(o => o.status === 'kept').length;
    function storyLine(oath) {
        if (!oath) return '';
        const day = iso => { const d = new Date(iso + 'T12:00:00'); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
        const lines = emberStory(evaluateOathEvidence(oath, factsById.get(oath.id) || { today: session.date }).days);
        return lines.length ? '<p class="cf-moment-story">' + lines.map(l => '<span>' + esc(l.icons) + ' ' + esc(day(l.date)) + '</span>').join('') + '</p>' : '';
    }
    /** Promises this child had kept before this one (their Star Path count). */
    const keptBeforeOf = studentId => localOaths.filter(o => o.studentId === studentId && o.status === 'kept').length;
    /**
     * A promise kept. The ember leaves the fire the moment the teacher taps (the save runs underneath),
     * blooms into the Star-Ember, then the child's own constellation lights star by star and the Star
     * Path's gifts arrive. "Place it in our sky" waits only if the save is somehow still on its way.
     */
    async function keptMoment(oath, saving, keptBefore) {
        const student = students.find(s => s.id === oath.studentId);
        const who = { name: student?.name || '', heroClass: student?.heroClass || '', studentId: oath.studentId };
        let perk = oathPerkFor(keptBefore + 1, { studentId: oath.studentId }), saved = null, failed = null;
        const settled = saving.then(k => { saved = k; return k; }, e => { failed = e; return null; });
        moment.hidden = false;
        moment.className = 'cf-moment';
        // The star is drawn for the kind of promise kept. The page scrolls if a small screen needs it,
        // and the button lives in its own bar at the bottom so it is always in reach.
        moment.innerHTML = '<div class="cf-moment-glow"></div><div class="cf-moment-rays" aria-hidden="true"></div>' +
            '<div class="cf-moment-scroll"><div class="cf-moment-stage">' +
            keptStarMarkup(oath, { className: 'cf-moment-star' }) +
            '<div class="cf-moment-avatar">' + avatar(student) + '</div>' +
            '<div class="cf-moment-burst" aria-hidden="true">' + Array.from({ length: 22 }, (_, i) => '<i style="--i:' + i + '"></i>').join('') + '</div></div>' +
            '<div class="cf-moment-text"><h2>' + esc(student?.name || 'A hero') + ' kept a promise!</h2>' +
            '<p class="cf-moment-quote">' + esc(oath.text || oath.projectorText || '') + '</p>' +
            // The days they kept their word, not a score.
            storyLine(oath) +
            '<section class="cf-moment-path" aria-label="' + esc((student?.name || 'Their') + ' Star Path') + '"><div class="cf-moment-sky"></div><div class="cf-moment-perks"></div></section></div></div>' +
            '<div class="cf-moment-actions"><button type="button" class="gcq-btn cf-next cf-moment-continue" data-moment-continue disabled>Sealing it in the stars…</button></div>';
        root.classList.add('has-moment', 'is-sky-featured');
        fire.setIdle(true);
        // The ember leaves the fire at once and climbs to the centre of the sky, while the promise is saved.
        const stage = moment.querySelector('.cf-moment-stage').getBoundingClientRect();
        const box = moment.getBoundingClientRect();
        moment.style.setProperty('--cf-star-x', (stage.left + stage.width / 2 - box.left) + 'px');
        moment.style.setProperty('--cf-star-y', (stage.top + stage.height / 2 - box.top) + 'px');
        const ember = document.createElement('span'); ember.className = 'cf-rising-ember';
        audio?.whoosh(); fire.flare('#fff0c2', 0.7); setFire(1.35);
        await fly(ember, coalPoint(), { x: stage.left + stage.width / 2, y: stage.top + stage.height * 0.42 }, reducedMotion ? 0 : 1200, { arc: -40, endScale: 1.6, easing: 'cubic-bezier(.3,.1,.3,1)', trail: !lite });
        if (disposed) return;
        if (failed) return undoMoment(failed);
        if (saved?.perk) perk = saved.perk;
        const paintPath = () => {
            moment.querySelector('.cf-moment-sky').innerHTML = personalSkyMarkup(perk.n, who, { animate: !reducedMotion });
            moment.querySelector('.cf-moment-perks').innerHTML = perkMarkup(perk, { name: student?.name, pending: !saved });
            countUpGifts(moment.querySelector('.cf-moment-perks'), { reduced: reducedMotion });
        };
        paintPath();
        moment.classList.add('is-bloomed'); audio?.chime(); setFire(1);
        // A tink as each gift lands; a milestone rank sings a little longer.
        if (!reducedMotion) [700, 920, 1140].slice(0, perk.keepsake ? 3 : 2).forEach(ms => later(() => audio?.tink(), ms + 400));
        if (perk.milestone) later(() => audio?.twinkle(), 900);
        const continueBtn = moment.querySelector('[data-moment-continue]');
        const result = await settled;
        if (disposed) return;
        if (!result) return undoMoment(failed);
        if (result.perk && result.perk.n !== perk.n) { perk = result.perk; paintPath(); }
        else moment.querySelector('.sp-perks')?.classList.remove('is-pending');
        continueBtn.disabled = false; continueBtn.innerHTML = goldButton('Place it in our sky', 'fa-star');
        continueBtn.focus({ preventScroll: true });
        await new Promise(resolve => continueBtn.addEventListener('click', resolve, { once: true }));
        if (disposed) return;
        // The star flies to ITS place in the constellation (measured after the sky is laid out), leaving a trail.
        paintSky(oath.id);
        const target = skyEl.querySelector('.cf-star.is-new');
        target?.classList.add('is-waiting');
        const imgRect = moment.querySelector('.cf-moment-star').getBoundingClientRect();
        moment.classList.add('is-leaving');
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = target?.getBoundingClientRect();
        if (r && !reducedMotion) {
            const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            const traveller = document.createElement('span'); traveller.className = 'cf-traveller'; traveller.innerHTML = SPARKLE;
            audio?.whoosh();
            await fly(traveller, { x: imgRect.left + imgRect.width / 2, y: imgRect.top + imgRect.height / 2 }, to, 1500, { arc: -140, endScale: 0.16, easing: 'cubic-bezier(.55,0,.25,1)', trail: true });
            if (disposed) return;
            const land = document.createElement('span'); land.className = 'cf-land'; land.style.left = to.x + 'px'; land.style.top = to.y + 'px';
            land.innerHTML = '<i></i><i></i>' + Array.from({ length: 8 }, (_, i) => '<b style="--a:' + (i * 45) + 'deg"></b>').join('');
            fx.append(land); later(() => land.remove(), 1600);
            const tag = document.createElement('span'); tag.className = 'cf-star-name'; tag.textContent = student?.name || '';
            tag.style.left = to.x + 'px'; tag.style.top = (to.y > 70 ? to.y - 44 : to.y + 18) + 'px';
            fx.append(tag); later(() => tag.remove(), 4200);
            audio?.twinkle();
        }
        target?.classList.remove('is-waiting'); target?.classList.add('is-landed');
        moment.hidden = true; moment.className = 'cf-moment'; root.classList.remove('has-moment');
        fire.setIdle(gazing);
        const next = nextChild(oath.studentId);
        focusId = ''; renderRing(); content.innerHTML = ''; root.classList.add('is-sky-featured');
        celebrateFigure(result);
        // A breath under the open sky, so everyone sees where the new star lives. Then the next child.
        const turn = ++turning;
        await wait(reducedMotion ? 600 : 2600);
        if (!disposed && turn === turning && step === PROMISES && moment.hidden) focusChild(next);
    }
    /** The save failed: the ember sinks back, the medallion returns, and the teacher sees why. */
    function undoMoment(e) {
        moment.hidden = true; moment.className = 'cf-moment'; moment.innerHTML = ''; root.classList.remove('has-moment');
        fire.setIdle(gazing); setFire(1);
        showStage(step, { animate: false });
        error.textContent = e?.message || 'That promise could not be kept just now. Please try again.'; error.hidden = false;
    }
    /** The class drew a whole figure of one kind: it shines gold, and the Team Quest gains bonus stars. */
    function celebrateFigure(keptOath) {
        const fig = figureCompletedBy(localOaths, keptOath);
        if (!fig) return;
        if (!preview && keptOath.perkPaid !== false) completeClassFigure(session.classId, fig.kind, fig.completions, { name: fig.name }).catch(quietly('features/campfire/campfireScene.js'));
        if (early) return;
        const lines = skyEl.querySelector('.cf-star-lines--' + fig.kind.replace('/', '-'));
        lines?.classList.add('is-celebrating');
        const banner = document.createElement('div');
        banner.className = 'cf-figure-banner'; banner.setAttribute('role', 'status');
        banner.innerHTML = '<span class="cf-figure-banner__mark" aria-hidden="true">✦</span><div><small>A constellation is drawn whole</small><b>' + esc(fig.name) + '</b><em>Seven promises kept together · +' + FIGURE_TEAM_QUEST_BONUS + ' Team Quest stars this month</em></div>';
        root.append(banner); audio?.chime(); later(() => audio?.twinkle(), 500);
        later(() => banner.classList.add('is-leaving'), 6000); later(() => banner.remove(), 6800);
    }
    /** Let it rise: everything starts on the tap; the save happens underneath the moment. */
    function keepPromise(b) {
        if (busy || !moment.hidden || moving) return;
        const oath = localOaths.find(o => o.id === b.dataset.keep); if (!oath) return;
        error.hidden = true;
        b.disabled = true; b.closest('.cf-promise')?.classList.add('is-rising');
        const keptBefore = keptBeforeOf(oath.studentId);
        const saving = (preview
            ? new Promise(r => setTimeout(r, 300)).then(() => ({ ...oath, status: 'kept', legendLine: 'Kept a promise: ' + (oath.text || ''), keptAt: { seconds: Date.now() / 1000 }, perk: oathPerkFor(keptBefore + 1, { studentId: oath.studentId }) }))
            : Promise.resolve(checkInQueue.get(oath.id)).then(() => keepEmberOath(oath.id, { confirmed: true, oath, facts: factsById.get(oath.id) || null, keptBefore })))
            .then(kept => {
                if (disposed) return kept;
                localOaths = localOaths.map(o => o.id === kept.id ? kept : o); keptOathIds.add(kept.id);
                if (!preview) onSave({ keptOathIds: [...keptOathIds] }).catch(quietly('features/campfire/campfireScene.js'));
                return kept;
            });
        return keptMoment(oath, saving, keptBefore).catch(e => { if (!disposed) undoMoment(e); });
    }

    // ─── Render ──────────────────────────────────────────────────────────────────
    function paintNext() {
        const label = step === TODAY ? (kindle === 'dark' ? ['Light our fire', 'fa-fire'] : kindle === 'falling' ? ['Light it now', 'fa-fire'] : ['Let’s talk'])
            : step === TALK ? ['Our promises'] : step === PROMISES ? ['Good night'] : asleep ? ['Finish', 'fa-check'] : ['Let the fire sleep', 'fa-moon'];
        nextBtn.innerHTML = goldButton(...label);
        root.querySelector('[data-action="back"]').hidden = step === TODAY;
    }
    function paint() {
        root.dataset.stage = CAMPFIRE_STAGES[step]; root.dataset.early = String(early);
        root.querySelector('.cf-progress').innerHTML = CAMPFIRE_STAGES.map((name, i) => {
            const label = STAGE_NAMES[name];
            return '<button type="button" data-stage-jump="' + i + '" class="cf-lantern' + (i <= step && kindle === 'lit' ? ' is-lit' : '') + (i === step ? ' is-now' : '') + '"' + (i === step ? ' aria-current="step"' : '') + '><i aria-hidden="true"></i><span>' + label + '</span></button>';
        }).join('');
        root.dataset.glow = step === NIGHT ? selfCheck || '' : '';
        root.classList.toggle('is-asleep', step === NIGHT && asleep);
        plaque.hidden = step !== TODAY;
        paintNext(); renderRing();
        if (step === TODAY) paintToday();
        else if (step === TALK) {
            setFire(0.9);
            content.innerHTML = '<div class="cf-question">' + heading(script.question, script.followUp) + '</div>' +
                ((script.starters || []).length ? '<div class="cf-starters" aria-label="Ways to begin">' + script.starters.map((s, i) => '<span style="--i:' + i + '">' + esc(s) + '</span>').join('') + '</div>' : '') +
                (students.length > 1 ? '<div class="cf-pick"><button type="button" class="gcq-btn cf-night-btn" data-pick><i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>' + (lastSpeaker ? 'Pass the spark on' : 'Who speaks first?') + '</span></button>' +
                    '<p class="cf-speaker' + (lastSpeaker ? ' is-in' : '') + '" aria-live="polite">' + (lastSpeaker ? '<b>' + esc(lastSpeaker.name) + '</b>' : '') + '</p></div>' : '');
            if (lastSpeaker) faceOf(lastSpeaker.id)?.classList.add('is-chosen');
        } else if (step === PROMISES) {
            setFire(1);
            if (early) content.innerHTML = '<div class="cf-question">' + heading(script.classPromise || 'We listen, we help, and we try together.', 'Hands near the fire… and say it together!') + '</div><button type="button" class="gcq-btn gcq-btn--gold cf-hands" data-hands><span aria-hidden="true">🤲</span><span>Warm our hands together</span></button>';
            else {
                if (!activeOathOf(focusId)) focusId = waiting()[0]?.id || '';
                root.classList.toggle('is-sky-featured', !focusId);
                content.innerHTML = promisesMarkup(); markFocus();
            }
        } else paintNightStage();
        if (step !== PROMISES && !gazing) root.classList.remove('is-sky-featured');
    }
    function paintToday() {
        const lit = kindle === 'lit', moments = session.day?.moments || [];
        writePlaque({ lit, counting: kindle === 'falling' });
        if (!lit) { content.innerHTML = heading(early ? 'Come closer, little heroes.' : 'Come closer, heroes.', script.fireTale); return; }
        setFire(1);
        const words = script.words || [], pattern = script.pattern;
        const chip = (w, i, extra = {}) => {
            const [icon, label] = extra.pattern ? ['✨', early ? 'Say it' : 'An example'] : campfireWordHint(w, session.band, i);
            const meta = extras[String(w).toLowerCase()] || {}, example = extra.example || meta.example || '';
            const gone = burntWords.has(String(w).toLowerCase());
            return '<button type="button" class="cf-wood' + (gone ? ' is-burnt' : '') + '" data-word' + (gone ? ' disabled' : '') + ' style="--i:' + i + '">' +
                (meta.depict ? '<span class="cf-wood-pic"><img data-word-art="' + esc(w) + '" alt=""></span>' : '') +
                '<span class="cf-wood-text">' + esc(w) + '</span><small><span aria-hidden="true">' + icon + '</span> ' + label + '</small>' + (example ? '<em>' + esc(example) + '</em>' : '') + '</button>';
        };
        const chips = words.length ? words.map((w, i) => chip(w, i)) : pattern?.label ? [chip(pattern.label, 0, { example: pattern.example, pattern: true })] : [];
        const half = Math.ceil(chips.length / 2), total = words.length || 1;
        // What the words are, truthfully: words the app saw this class use, or words of its league to warm up with.
        const from = !words.length ? '' : session.day?.wordsFrom === 'today' ? 'Our words today' : session.day?.wordsFrom === 'met' ? 'Words we have met' : session.day?.wordTopic ? 'Words to warm us up: ' + session.day.wordTopic : 'Words for the fire';
        content.innerHTML = heading(moments.length ? (early ? 'Look what we did today!' : 'This is what we did today.') : (early ? 'Our fire is shining!' : 'Our fire is lit.'), moments.length ? '' : 'What was the best part of today?') +
            (moments.length ? '<ul class="cf-lamps">' + moments.map((m, i) => '<li style="--i:' + i + '"><span aria-hidden="true">' + (powerIconHtml(powerOfMoment(m)) || esc(m.icon)) + '</span>' + esc(m.text) + '</li>').join('') + '</ul>' : '') +
            (chips.length ? '<div class="cf-kindling"><p class="cf-kindling-title">' + esc(from) + '<small>' + (early ? 'Say it together, then throw it into the fire' : 'Say it, act it or use it. Then throw it into the fire') + '</small></p>' +
                '<div class="cf-pile is-left">' + chips.slice(0, half).join('') + '</div><div class="cf-pile is-right">' + chips.slice(half).join('') + '</div><p class="cf-word-count" aria-live="polite">' + (wordsBurnt ? burnLine(total) : '') + '</p></div>' : '');
        hydrateWordArt();
    }
    function paintNightStage() {
        if (asleep) {
            fire.dim(); audio?.setIntensity(0.3);
            const until = goodNightLine(day);
            content.innerHTML = '<div class="cf-question cf-goodnight">' + heading(script.closingLine, script.tomorrowSpark) + (until ? '<p class="cf-until"><i class="fas fa-calendar-day" aria-hidden="true"></i>' + esc(until) + '</p>' : '') + '</div>';
            return;
        }
        const moods = early ? EARLY_MOODS : MOODS;
        // Coming back from the sleeping fire wakes it again.
        setFire(moods.find(m => m[0] === selfCheck)?.[3] || 1);
        content.innerHTML = '<div class="cf-question">' + heading(early ? 'How does our circle feel?' : 'How brightly did we shine today?', 'Show it with your hands. Every answer is welcome.') + '</div>' +
            '<div class="cf-jars" role="group" aria-label="Class glow">' + moods.map(([m, icon, label], i) =>
                '<button type="button" data-mood="' + m + '" class="cf-jar cf-jar--' + m + '" style="--i:' + i + '" aria-pressed="' + (selfCheck === m) + '"><span class="cf-jar-glass"><span aria-hidden="true">' + icon + '</span></span><small>' + label + '</small></button>').join('') + '</div>';
    }
    async function showStage(nextStep, { animate = true, force = false } = {}) {
        if (disposed || moving) return;
        const previous = step;
        step = nextStep;
        if (previous !== nextStep) fx.querySelectorAll('.cf-star-name').forEach(tag => tag.remove());
        const shouldAnimate = animate && !reducedMotion && (force || previous !== nextStep);
        if (!shouldAnimate) {
            content.classList.remove('is-leaving', 'is-entering');
            paint();
            return;
        }
        moving = true;
        try {
            content.classList.remove('is-entering');
            content.classList.add('is-leaving');
            await wait(320);
            if (disposed) return;
            paint();
            content.classList.remove('is-leaving');
            void content.offsetWidth;
            content.classList.add('is-entering');
        } finally { moving = false; }
    }

    function close() {
        if (disposed) return; disposed = true;
        timeouts.forEach(clearTimeout); fire.dispose(); painting.dispose(); audio?.dispose();
        document.removeEventListener('keydown', keydown, true);
        window.removeEventListener('gcq:campfire-close', close);
        window.removeEventListener('gcq:campfire-art', onArt);
        removeEventListener('resize', fitHearth);
        if (document.fullscreenElement === root) document.exitFullscreen?.().catch(quietly('features/campfire/campfireScene.js'));
        if (app) app.inert = oldInert;
        // The night fades back into the classroom instead of vanishing.
        if (reducedMotion) root.remove();
        else { root.removeAttribute('id'); root.inert = true; root.classList.add('is-closing'); setTimeout(() => root.remove(), 480); }
        if (previousFocus?.isConnected) previousFocus.focus();
        if (activeClose === close) activeClose = null;
    }
    async function guard(work) {
        if (busy || disposed) return;
        busy = true; error.hidden = true; root.setAttribute('aria-busy', 'true');
        try { await work(); }
        catch (e) { if (!disposed) { error.textContent = e.message || 'That action could not be saved. Please try again.'; error.hidden = false; } }
        finally { busy = false; root.removeAttribute('aria-busy'); }
    }
    function goBack() {
        if (step === NIGHT && asleep) { asleep = false; return showStage(NIGHT, { force: true }); }
        return showStage(step - 1);
    }
    async function next() {
        if (moving || !moment.hidden) return;
        if (gazing) return setGaze(false);
        if (step === TODAY && kindle === 'dark') return lightTheFire();
        if (step === TODAY && kindle === 'falling') return ignite();
        if (step < NIGHT) { audio?.glow(); return showStage(step + 1); }
        if (!asleep) { asleep = true; audio?.twinkle(); return showStage(NIGHT, { force: true }); }
        await guard(async () => { await Promise.all(checkInQueue.values()); await onComplete({ selfCheck, checkedInIds: [...checkedInIds], keptOathIds: [...keptOathIds] }); close(); });
    }

    root.addEventListener('click', async event => {
        const b = event.target.closest('button'); if (!b) return;
        const action = b.dataset.action;
        if (action === 'close') return close();
        if (action === 'telescope') return setGaze(!gazing);
        if (action === 'zoom-in') return nudgeZoom(0.22);
        if (action === 'zoom-out') return nudgeZoom(-0.22);
        if (action === 'moon') { const told = b.classList.toggle('is-told'); if (told) audio?.twinkle(); return; }
        if (busy) return;
        if (b.dataset.stageJump != null) { if (!moment.hidden || moving) return; if (gazing) setGaze(false); return goTo(Number(b.dataset.stageJump), { animate: true }); }
        if (action === 'next') return next();
        if (action === 'back') { if (!moment.hidden || moving || step === 0) return; return goBack(); }
        if (action === 'fullscreen') { try { if (document.fullscreenElement === root) await document.exitFullscreen(); else await root.requestFullscreen?.(); } catch {} return; }
        if (action === 'skip') return guard(async () => { await onSave({ status: 'skipped', selfCheck, checkedInIds: [...checkedInIds], keptOathIds: [...keptOathIds] }); close(); });
        if (action === 'audio') { if (audio) { audio.toggle(); syncAudioButton(); } return; }
        if (b.hasAttribute('data-word')) {
            b.disabled = true; b.classList.add('is-burnt');
            const r = b.getBoundingClientRect(), flying = document.createElement('span');
            flying.className = 'cf-flying-word'; flying.textContent = b.querySelector('.cf-wood-text')?.textContent || '';
            audio?.whoosh();
            const word = flying.textContent;
            if (burntWords.has(word.toLowerCase())) return;
            burntWords.add(word.toLowerCase());
            await fly(flying, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, coalPoint(), 900, { arc: -70, endScale: 0.3 });
            if (disposed) return;
            feedTheFire(word);
            return;
        }
        if (b.hasAttribute('data-pick')) return passTheSpark(b);
        if (b.hasAttribute('data-hands')) { b.disabled = true; setFire(1.4); fire.flare('#ffe6a8', 0.8); audio?.ignite(); later(() => { if (step === PROMISES) setFire(1); }, 2500); ring.classList.remove('is-warm'); void ring.offsetWidth; ring.classList.add('is-warm'); later(() => { b.disabled = false; }, 2600); return; }
        if (b.dataset.focus) { if (b.dataset.focus !== focusId && !moving) focusChild(b.dataset.focus); return; }
        if (b.dataset.mood && b.dataset.oath) return checkIn(b);
        if (b.dataset.mood) return guard(async () => {
            const mood = b.dataset.mood;
            selfCheck = mood; root.dataset.glow = mood;
            setFire((early ? EARLY_MOODS : MOODS).find(m => m[0] === mood)?.[3] || 1);
            if (mood === 'flame') fire.flare('#ffe6a8', 0.5);
            audio?.glow(); content.querySelectorAll('.cf-jar').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mood === mood)));
            if (!preview) await onSave({ selfCheck });
        });
        if (b.dataset.keep) return keepPromise(b);
    });
    // Oath circle check-ins never wait for each other: the teacher can go round every seat at once.
    // Taps on the same seat queue, so the last mood tapped is the one saved.
    const checkInQueue = new Map(), latestTap = new Map();
    const putOath = oath => { localOaths = localOaths.map(o => o.id === oath.id ? oath : o); };
    let turning = 0;
    function checkIn(b) {
        const oathId = b.dataset.oath, mood = b.dataset.mood;
        const before = localOaths.find(o => o.id === oathId); if (!before) return;
        const student = students.find(st => st.id === before.studentId), date = momentDate(before);
        // Feel instant: react first, then save. A failed save puts everything back.
        const litBefore = resultOf(before).count, wasReady = isReady(before);
        putOath({ ...before, checkIns: [...(before.checkIns || []).filter(c => c.date !== date), { date, mood }] });
        const now = resultOf(localOaths.find(o => o.id === oathId));
        content.querySelectorAll('.cf-mood').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        const row = content.querySelector('.cf-embers'); if (row) row.outerHTML = emberRow(now, now.count > litBefore ? now.count - 1 : -1);
        reactFace(student.id, mood);
        fire.flare(mood === 'flame' ? getGuildById(student?.guildId)?.primary || '#ffc777' : mood === 'moon' ? '#b9ccff' : '#ffe0a8', mood === 'flame' ? 0.45 : 0.18);
        if (mood === 'flame') audio?.whoosh(); else if (mood === 'moon') audio?.twinkle(); else audio?.glow();
        const tap = {}; latestTap.set(oathId, tap); error.hidden = true;
        // The card turns to the next child by itself; a promise that is now kept stays for its big moment.
        const turn = ++turning;
        later(() => { if (turn === turning && step === PROMISES && focusId === student.id && moment.hidden && !gazing) focusChild(now.ready ? student.id : nextChild(student.id)); }, now.ready && wasReady ? 0 : 950);
        const save = async () => {
            if (preview) { checkedInIds.add(student.id); return; }
            const oath = await checkInEmberOath(oathId, mood, { date });
            if (disposed) return;
            if (latestTap.get(oathId) === tap) putOath(oath);
            checkedInIds.add(oath.studentId);
            if (!factsById.has(oath.id)) {
                try { factsById.set(oath.id, await getOathFacts(oath)); } catch { /* the seat still counts its check-ins */ }
                if (disposed) return;
            }
            const ready = resultOf(oath).ready, known = Boolean(script.readyOathIds?.includes(oath.id));
            script.readyOathIds = ready ? [...new Set([...(script.readyOathIds || []), oath.id])] : (script.readyOathIds || []).filter(id => id !== oath.id);
            if (ready !== known) refreshPromises();
            await onSave({ checkedInIds: [...checkedInIds], script });
        };
        const run = (checkInQueue.get(oathId) || Promise.resolve()).then(save).catch(e => {
            if (disposed || latestTap.get(oathId) !== tap) return;
            putOath(before); reactFace(student.id, '');
            if (step === PROMISES && moment.hidden) focusChild(student.id);
            error.textContent = e?.message || 'That check-in could not be saved. Please try again.'; error.hidden = false;
        });
        checkInQueue.set(oathId, run);
        run.finally(() => { if (checkInQueue.get(oathId) === run) checkInQueue.delete(oathId); });
    }
    /** New evidence arrived: the faces and the card on screen follow, without moving anything else. */
    function refreshPromises() {
        if (step !== PROMISES || early || !moment.hidden || moving) return;
        renderRing();
        const oath = activeOathOf(focusId);
        if (oath) content.querySelector('.cf-promise')?.replaceWith(document.createRange().createContextualFragment(promiseCard(students.find(s => s.id === focusId))));
    }
    function keydown(event) {
        if (disposed) return;
        if (event.key === 'Escape') {
            event.preventDefault(); event.stopImmediatePropagation();
            if (gazing) { setGaze(false); return; }
            close(); return;
        }
        if (event.key === 'Tab') {
            const items = [...root.querySelectorAll('button:not(:disabled)')].filter(el => el.offsetParent !== null);
            const first = items[0], last = items.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
        if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest?.('input,textarea,select')) {
            const key = event.key.toLowerCase();
            if (key === 'm') { event.preventDefault(); root.querySelector('[data-action="audio"]')?.click(); return; }
            if (key === 'f') { event.preventDefault(); root.querySelector('[data-action="fullscreen"]')?.click(); return; }
            if (key === 'l' && moment.hidden) { event.preventDefault(); setGaze(!gazing); return; }
        }
        if (event.target.closest?.('button,input,textarea,select') || busy || moving || gazing) return;
        if ([' ', 'Enter', 'ArrowRight'].includes(event.key)) {
            event.preventDefault(); event.stopPropagation();
            if (!moment.hidden) { moment.querySelector('[data-moment-continue]')?.click(); return; }
            next();
        }
        if (event.key === 'ArrowLeft' && step > 0 && moment.hidden) { event.preventDefault(); goBack(); }
    }
    function onArt(event) {
        if (event.detail?.classId !== session.classId || step !== TODAY) return;
        hydrateWordArt();
    }
    document.addEventListener('keydown', keydown, true);
    window.addEventListener('gcq:campfire-close', close);
    window.addEventListener('gcq:campfire-art', onArt);
    root.addEventListener('wheel', event => {
        if (!gazing) return;
        event.preventDefault();
        nudgeZoom(event.deltaY > 0 ? -0.16 : 0.16, event.clientX, event.clientY);
    }, { passive: false });
    skyEl.addEventListener('pointerdown', event => {
        if (!gazing || event.button) return;
        dragging = { x: event.clientX, y: event.clientY, panX, panY, id: event.pointerId, moved: false };
        skyEl.setPointerCapture?.(event.pointerId);
    });
    skyEl.addEventListener('pointermove', event => {
        if (dragging && event.pointerId === dragging.id) {
            const dx = event.clientX - dragging.x, dy = event.clientY - dragging.y;
            if (!dragging.moved && dx * dx + dy * dy < 36) {
                const star = event.target.closest?.('.cf-star');
                if (star) showPeek(star, event.clientX, event.clientY);
                return;
            }
            dragging.moved = true;
            hidePeek();
            root.classList.add('is-panning');
            panX = dragging.panX + dx;
            panY = dragging.panY + dy;
            clampPan();
            applyGazeTransform();
            return;
        }
        const star = event.target.closest?.('.cf-star');
        if (star) showPeek(star, event.clientX, event.clientY);
        else hidePeek();
    });
    const endPan = () => { dragging = null; root.classList.remove('is-panning'); };
    skyEl.addEventListener('pointerup', endPan);
    skyEl.addEventListener('pointercancel', endPan);
    skyEl.addEventListener('pointerleave', hidePeek);
    // The year's evidence for each promise arrives a moment after the fire opens: refresh the embers
    // under the seats and who is ready to rise, without disturbing whatever moment is on screen.
    factsReady?.then(facts => {
        if (disposed || !facts) return;
        Object.entries(facts).forEach(([id, value]) => factsById.set(id, value));
        const before = (script.readyOathIds || []).join();
        script.readyOathIds = localOaths.filter(o => o.status === 'active' && (factsById.has(o.id) ? resultOf(o).ready : script.readyOathIds?.includes(o.id))).map(o => o.id);
        refreshPromises();
        if (before === script.readyOathIds.join()) return;
        if (!preview) onSave({ script }).catch(quietly('features/campfire/campfireScene.js'));
    }).catch(quietly('features/campfire/campfireScene.js'));
    activeClose = close; paint();
    if (!reducedMotion) content.classList.add('is-entering');
    root.tabIndex = -1; root.focus();
    /** Jump to a named stage (preview / guidebook capture). Lights the fire if we skip kindling. */
    function goTo(name, { animate = false } = {}) {
        const i = typeof name === 'number' ? name : CAMPFIRE_STAGES.indexOf(STAGE_ALIAS[name] || name);
        if (i < 0 || i > NIGHT || disposed || (animate && i === step)) return;
        asleep = name === 'sleep';
        if ((i > 0 || name === 'words') && kindle !== 'lit') ignite({ quiet: true });
        return showStage(i, { animate });
    }
    return { close, element: root, goTo };
}
