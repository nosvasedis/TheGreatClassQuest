/**
 * The milestones' cards in the travelling view: a small one while a milestone is pointed at, and its page at the side
 * when it is pressed, with the camera beside it. The same for the land and the Crystal Sky (travelMilestones.mjs).
 */
import { charmSrc } from '../../homeCharms.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from '../../questArt/questCrests.mjs';
import { formatQuestStars } from '../../teamQuestRace.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { MILESTONES, milestoneInfo, milestoneLine, starsLine } from './travelMilestones.mjs';
import { onScreen } from './travelCamera.mjs';

const CHARMS = { moonstep: 'skyMoonstep', comet: 'skyComet', crown: 'skyCrown', aurora: 'skyAurora', palace: 'skyPalace' };
const art = (id) => (CHARMS[id] ? charmSrc(CHARMS[id]) : id === 'portal' ? PORTAL_SWIRL.open : REALM_CRESTS[id]);
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const where = (mark) => (mark.at === 0 ? 'Where every month begins' : mark.at === 100 ? 'The month’s goal' : `${mark.at}% of the month’s goal`);
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.500 4 6.500 10l6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** `parties()` gives the classes; `visit(mark)` brings the camera there; `closed()` runs when the page is put away. */
export function mountCards({ root, parties, visit }) {
    const layer = document.createElement('div'); layer.className = 'tv__marks';
    const card = document.createElement('div'); card.className = 'tv-card'; card.id = 'tv-card'; card.setAttribute('role', 'tooltip'); card.hidden = true;
    const page = document.createElement('section'); page.className = 'tv-page'; page.setAttribute('role', 'dialog'); page.setAttribute('aria-labelledby', 'tv-page-name'); page.hidden = true;
    root.append(layer, card, page);
    let pointed = null; let opened = null; let timer = 0; let place = 'land'; let cardBox = [0, 0];
    const spots = MILESTONES.map((mark) => {
        const el = document.createElement('button'); el.type = 'button'; el.className = `tv-mark tv-mark--${mark.place}`; el.dataset.mark = mark.id;
        el.innerHTML = mark.place === 'sky' ? `<span class="tv-mark__plate">${safe(mark.label)}<small>${mark.at}%</small></span>` : '';
        el.setAttribute('aria-label', `${mark.label}, ${where(mark)}`); el.setAttribute('aria-describedby', 'tv-card'); el.setAttribute('aria-haspopup', 'dialog');
        layer.append(el);
        return { mark, el };
    });
    const point = (id) => {
        clearTimeout(timer);
        if (id === pointed) return;
        pointed = id; card.hidden = !id;
        if (!id) return;
        const info = milestoneInfo(id, parties());
        card.innerHTML = `<img src="${art(id)}" alt=""><b>${safe(info.label)}</b><small>${where(info)}</small><p>${safe(info.tale)}</p><span class="tv-card__who">${info.here.slice(0, 4).map((p) => classLogoHtml(p.logo)).join('')}${safe(milestoneLine(info))}</span>`;
        cardBox = [card.offsetWidth, card.offsetHeight];
    };
    const row = (p, text, share) => `<li class="${p.mine ? 'is-mine' : ''}"><span class="tv-page__logo">${classLogoHtml(p.logo)}</span><b>${safe(p.name)}</b><small>${text}</small>${share === null ? '' : `<i style="--share:${share.toFixed(3)}"></i>`}</li>`;
    const list = (title, rows) => (rows.length ? `<h3>${title}</h3><ul>${rows.join('')}</ul>` : '');
    const turn = (id, side) => { const mark = MILESTONES.find((m) => m.id === id); return mark ? `<button type="button" class="tv-page__turn tv-page__turn--${side}" data-open="${id}" aria-label="${side === 'back' ? 'Before' : 'Next'}: ${safe(mark.label)}">${ARROW}<span>${safe(mark.label)}</span></button>` : '<span></span>'; };
    // What the realm itself has to show: its window, and the Portal's own (the tab opens them, ui/tabs/leaderboard.js).
    const door = (info) => (info.place === 'sky' ? '' : `<button type="button" class="tv-page__door ${info.id === 'portal' ? 'portal-trigger' : 'zone-trigger'}"${info.zone ? ` data-zone="${info.zone}"` : ''}>${info.id === 'portal' ? 'Open the Portal' : 'Open the realm'}</button>`);
    const open = (id) => {
        const info = milestoneInfo(id, parties()); if (!info) return;
        point(null); opened = id; page.hidden = false; root.classList.add('has-page');
        page.innerHTML = `<button type="button" class="tv-page__close" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>
            <header><img src="${art(id)}" alt=""><h2 id="tv-page-name" tabindex="-1">${safe(info.label)}</h2><small>${where(info)}</small></header><p>${safe(info.tale)}</p>
            <div class="tv-page__lists">${list('Here now', info.here.map((p) => row(p, `${formatQuestStars(p.stars)} stars`, null)))}${list('On the way', info.coming.map((p) => row(p, starsLine(p.starsLeft), Math.min(1, p.at / info.at))))}${list(info.id === 'portal' ? 'Up in the Crystal Sky' : 'Been here', info.passed.map((p) => row(p, `${formatQuestStars(p.stars)} stars`, null)))}</div>
            <footer>${turn(info.before, 'back')}${door(info)}${turn(info.after, 'on')}</footer>`;
        page.querySelector('h2').focus({ preventScroll: true });
        visit(info);
    };
    const close = () => { if (!opened) return; const was = opened; opened = null; page.hidden = true; root.classList.remove('has-page'); spots.find((s) => s.mark.id === was)?.el.focus({ preventScroll: true }); point(null); };
    spots.forEach(({ mark, el }) => {
        el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); timer = setTimeout(() => { if (!root.classList.contains('is-dragging') && opened !== mark.id) point(mark.id); }, pointed ? 0 : 110); });
        el.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(() => point(null), 90); });
        el.addEventListener('focus', () => { if (el.matches(':focus-visible') && opened !== mark.id) point(mark.id); });
        el.addEventListener('blur', () => point(null));
    });
    page.addEventListener('click', (e) => { if (e.target.closest('.tv-page__close')) close(); const next = e.target.closest('[data-open]'); if (next) open(next.dataset.open); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (opened) close(); else point(null); } });
    return {
        open, close, hide: () => point(null),
        layer,
        /** The milestone that should glow. */
        lit: () => MILESTONES.find((m) => m.id === pointed && m.place === place) || null,
        /** Follows the camera. */
        arrange(l, now, depthAt, reached, busy, foot = 0) {
            place = now;
            spots.forEach((s) => {
                const { mark, el } = s; const here = mark.place === place;
                const spot = here ? onScreen(l, mark.x, mark.y, depthAt(mark.x, mark.y)) : null;
                const rx = here ? mark.rx * spot.size : 0; const ry = here ? mark.ry * spot.size : 0;
                const seen = here && spot.x + rx > 0 && spot.x - rx < l.width && spot.y + ry > 0 && spot.y - ry < l.height;
                if (el.hidden === seen) el.hidden = !seen;
                if (!seen) { if (pointed === mark.id) point(null); return; }
                // On the move only its place follows (its name stays the same size); it is measured again at rest.
                if (!s.rx || (!busy && Math.abs(s.rx - rx) > 0.5)) { s.rx = rx; s.ry = ry; el.style.width = `${rx * 2}px`; el.style.height = `${ry * 2}px`; }
                el.style.transform = `translate(${(spot.x - s.rx).toFixed(1)}px, ${(spot.y + (ry - s.ry) - s.ry).toFixed(1)}px)`;
                const lit = reached >= mark.at; if (s.lit !== lit) { s.lit = lit; el.classList.toggle('is-lit', lit); }
                // A name that would slip under the buttons or the dock waits until there is room.
                const low = spot.y + ry * 0.76 + 26 > l.height - foot - 54; if (s.low !== low) { s.low = low; el.classList.toggle('is-low', low); }
                if (pointed !== mark.id) return;
                const [w, h] = cardBox; const x = Math.max(12, Math.min(l.width - w - 12, spot.x - w / 2));
                const above = spot.y - ry - h - 10; const y = above > 12 ? above : Math.min(l.height - h - 118, spot.y + ry + 10);
                card.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(12, y).toFixed(1)}px)`;
            });
        }
    };
}
