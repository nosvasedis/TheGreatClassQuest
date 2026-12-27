/**
 * The card of a spot on the road, on the land and on the Starward Way: a glimpse of the realm it lies in, the stretch between the milestone before and the
 * next with your class and this spot on it, and how many stars lead here. Markup is pure (`pinModel`, `pinHtml`).
 */
import { escapeHtml as esc } from '../../../utils/html.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { hangPlace, placeSmall } from '../places/placePictures.js';
import { placeCrest } from '../places/placeView.mjs';
import { MILESTONES } from './travelMilestones.mjs';

/** `spot` of mapJourney.mjs#describeRoadSpot or #describeWaySpot, `who` = the class in view or null; `quiet`: the youngest, told without numbers. */
export function pinModel(at, spot, who, quiet = false) {
    const up = spot.zone === 'sky'; const last = up ? 199.9 : 99.9;
    const i = Math.max(0, MILESTONES.findLastIndex((m) => m.at <= Math.min(at, last))); const from = MILESTONES[i]; const to = MILESTONES[i + 1]; const share = (v) => Math.min(1, Math.max(0, (v - from.at) / (to.at - from.at)));
    const stars = String(spot.starsLabel || '').replace('★', ''); const big = !who ? spot.realm : spot.passed ? 'Been here!' : quiet ? 'Soon!' : spot.gate && !stars ? 'Open the Portal first' : `${stars} ${stars === '1' ? 'star' : 'stars'} to here`;
    const where = !up ? spot.realm : spot.gate ? 'beyond the Portal' : 'Starward Way';
    // The first steps of the Way are taken in the sky: its picture is of the landing ahead, not of the gate behind.
    return { from: from.id, to: to.id, scene: up && from.id === 'portal' ? to.id : from.id, up, here: share(at), walked: who ? share(who.at) : 0, on: Boolean(who) && who.at >= from.at && who.at < to.at, passed: Boolean(spot.passed), big, small: who ? `${who.name} · ${where}` : `On the way to ${to.label}`, logo: who?.logo || '' };
}
export const pinHtml = (m) => `<span class="tv-pin__view" data-view><img src="${placeCrest(m.from)}" alt=""><span class="tv-pin__road" style="--here:${m.here.toFixed(3)};--walked:${m.walked.toFixed(3)}"><i></i>${m.on ? `<span class="tv-pin__who">${classLogoHtml(m.logo)}</span>` : ''}<b class="${m.passed ? 'is-lit' : ''}"></b></span><img src="${placeCrest(m.to)}" alt=""></span><span class="tv-pin__words"><b>${esc(m.big)}</b><span>${esc(m.small)}</span></span>`;

/** `air()` gives season and light. */
export function mountPin(el, { air, lite = () => false }) {
    let last = ''; let realm = ''; let sky = '';
    return {
        hide() { if (!el.hidden) el.hidden = true; },
        show(model, { x, y }, view) {
            const html = pinHtml(model);
            if (html !== last) { last = html; const kept = realm === model.scene && el.querySelector('canvas'); el.innerHTML = html; realm = model.scene; const box = el.querySelector('[data-view]'); box.classList.toggle('tv-pin__view--plain', lite() && !placeSmall(model.scene, air())); if (kept) { box.style.background = sky; box.prepend(kept); } else { hangPlace(box, model.scene, air(), { lite: lite(), up: model.up }); sky = box.style.background; } }
            el.hidden = false; const w = el.offsetWidth; const h = el.offsetHeight; const left = Math.min(view.width - w - 10, Math.max(10, x - w / 2)); const below = y - h - 20 < view.top + 6;
            // In a low window there may be no room under the road either: then it stands beside the hand.
            const aside = below && y + 22 + h > view.height - (view.foot || 0) - 74;
            if (aside) { const right = x + 24 + w < view.width - 10; const top = Math.max(view.top + 6, Math.min(view.height - (view.foot || 0) - 74 - h, y - h / 2)); el.classList.remove('tv-pin--below'); el.classList.add('tv-pin--aside'); el.style.setProperty('--tip', `${right ? -24 : w + 24}px`); el.style.setProperty('--tip-y', `${(y - top).toFixed(0)}px`); el.style.transform = `translate(${(right ? x + 24 : x - 24 - w).toFixed(0)}px, ${top.toFixed(0)}px)`; return; }
            el.classList.remove('tv-pin--aside'); el.classList.toggle('tv-pin--below', below); el.style.setProperty('--tip', `${(x - left).toFixed(0)}px`); el.style.transform = `translate(${left.toFixed(0)}px, ${(below ? y + 22 : y - h - 20).toFixed(0)}px)`;
        }
    };
}
