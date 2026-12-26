/**
 * The card of a spot on the road: a glimpse of the realm it lies in, the stretch between the milestone before and the
 * next with your class and this spot on it, and how many stars lead here. Markup is pure (`pinModel`, `pinHtml`).
 */
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { hangPlace } from '../places/placePictures.js';
import { placeCrest } from '../places/placeView.mjs';
import { MILESTONES } from './travelMilestones.mjs';

const ROAD = MILESTONES.filter((m) => m.place === 'land');
/** `spot` of mapJourney.mjs#describeRoadSpot, `who` = the class in view or null; `quiet`: the youngest, told without numbers. */
export function pinModel(at, spot, who, quiet = false) {
    const i = Math.max(0, ROAD.findLastIndex((m) => m.at <= Math.min(at, 99.9))); const from = ROAD[i]; const to = ROAD[i + 1]; const share = (v) => Math.min(1, Math.max(0, (v - from.at) / (to.at - from.at)));
    const stars = String(spot.starsLabel || '').replace('★', ''); const big = !who ? spot.realm : spot.passed ? 'Been here!' : quiet ? 'Soon!' : `${stars} ${stars === '1' ? 'star' : 'stars'} to here`;
    return { from: from.id, to: to.id, here: share(at), walked: who ? share(who.at) : 0, on: Boolean(who) && who.at >= from.at && who.at < to.at, passed: Boolean(spot.passed), big, small: who ? `${who.name} · ${spot.realm}` : `On the way to ${to.label}`, logo: who?.logo || '' };
}
export const pinHtml = (m) => `<span class="tv-pin__view" data-view><img src="${placeCrest(m.from)}" alt=""><span class="tv-pin__road" style="--here:${m.here.toFixed(3)};--walked:${m.walked.toFixed(3)}"><i></i>${m.on ? `<span class="tv-pin__who">${classLogoHtml(m.logo)}</span>` : ''}<b class="${m.passed ? 'is-lit' : ''}"></b></span><img src="${placeCrest(m.to)}" alt=""></span><span class="tv-pin__words"><b>${esc(m.big)}</b><span>${esc(m.small)}</span></span>`;

/** `air()` gives season and light. */
export function mountPin(el, { air, lite = () => false }) {
    let last = ''; let realm = ''; let sky = '';
    return {
        hide() { if (!el.hidden) el.hidden = true; },
        show(model, { x, y }, view) {
            const html = pinHtml(model);
            if (html !== last) { last = html; const kept = realm === model.from && el.querySelector('canvas'); el.innerHTML = html; realm = model.from; const box = el.querySelector('[data-view]'); if (kept) { box.style.background = sky; box.prepend(kept); } else { hangPlace(box, model.from, air(), { lite: lite() }); sky = box.style.background; } }
            el.hidden = false; const w = el.offsetWidth; const h = el.offsetHeight; const left = Math.min(view.width - w - 10, Math.max(10, x - w / 2)); const below = y - h - 20 < view.top + 6;
            el.classList.toggle('tv-pin--below', below); el.style.setProperty('--tip', `${(x - left).toFixed(0)}px`); el.style.transform = `translate(${left.toFixed(0)}px, ${(below ? y + 22 : y - h - 20).toFixed(0)}px)`;
        }
    };
}
