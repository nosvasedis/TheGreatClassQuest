// features/teacherHero/makerView.mjs: the Quest Master's workshop as HTML. Pure.
// Four pages, a few choices on each: a teacher should be done in a minute.
import { FACES, HAIRS, MOODS } from '../../functions/livingHero/catalogue.mjs';
import { GM_BEARD_STYLES, GM_MOUSTACHE_STYLES, GM_CLOTHS, GM_EYES, GM_GLASSES, GM_HAIRS, GM_HAIR_COLOURS, GM_MOODS, GM_OUTFITS, GM_PLACES, GM_READY, GM_SKINS, GM_THINGS, normalizeTeacher, withLook } from '../../functions/livingHero/teacher.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { forgeIcon } from '../heroForge/forgeIcons.mjs';
import { ICONS } from '../heroForge/forgeView.mjs';

const from = (o) => Object.entries(o).map(([id, x]) => ({ id, name: x.name }));
const of = (ids, names) => ids.map((id) => ({ id, name: names[id].name }));
const none = (name) => ({ id: '', name });
/** One group on a page. `live`: how the small pictures of the teacher's own figure are taken; `dots`: colours. */
export const GROUPS = {
    ready: { name: 'Start with one of these', live: 'whole', big: true, list: () => GM_READY.map(({ id, name }) => ({ id, name })) },
    skin: { name: 'Skin', dots: GM_SKINS, words: 'Skin tone' }, eye: { name: 'Eyes', dots: GM_EYES, words: 'Eye colour' },
    lash: { name: 'Lashes', words2: true, list: () => [{ id: false, name: 'Soft' }, { id: true, name: 'Long' }] },
    hair: { name: 'Hair', live: 'head', list: () => [...of(GM_HAIRS, HAIRS), none('No hair')] }, hairColour: { name: 'Hair colour', dots: GM_HAIR_COLOURS, words: 'Hair colour' },
    beard: { name: 'Beard', live: 'head', list: () => [none('None'), ...from(GM_BEARD_STYLES)] },
    moustache: { name: 'Moustache', live: 'head', list: () => [none('None'), ...from(GM_MOUSTACHE_STYLES)] },
    beardColour: { name: 'Facial hair colour', dots: GM_HAIR_COLOURS, words: 'Facial hair colour' },
    glasses: { name: 'Glasses', live: 'head', list: () => [none('None'), ...of(GM_GLASSES, FACES)] },
    outfit: { name: 'Clothes', live: 'body', list: () => from(GM_OUTFITS) }, cloth: { name: 'Colours', cloths: true, list: () => from(GM_CLOTHS) },
    thing: { name: 'In the hand', live: 'body', list: () => [none('Nothing'), ...from(GM_THINGS)] },
    place: { name: 'The place', live: 'whole', big: true, list: () => from(GM_PLACES) }, mood: { name: 'The mood', live: 'head', list: () => of(GM_MOODS, MOODS) }
};
export const PAGES = [
    { id: 'ready', name: 'Start', icon: 'ready', groups: ['ready'] }, { id: 'face', name: 'Hair and face', icon: 'hair', groups: ['hair', 'hairColour', 'skin', 'eye', 'lash', 'glasses', 'beard', 'moustache', 'beardColour'] },
    { id: 'clothes', name: 'Clothes', icon: 'outfit', groups: ['outfit', 'cloth', 'thing'] }, { id: 'place', name: 'Place and mood', icon: 'scene', groups: ['place', 'mood'] }
];
/** The figure with one choice changed; a ready-made one replaces them all. */
export const chosen = (t, group, id) => (group === 'ready' ? normalizeTeacher(GM_READY.find((r) => r.id === id)) : withLook(t, group, id));
export const readyIdOf = (t) => GM_READY.find((r) => JSON.stringify(normalizeTeacher(r).look) === JSON.stringify(t.look))?.id || '';
const nowIn = (t, group) => (group === 'ready' ? readyIdOf(t) : t.look[group]);
export const slotOf = (group, id) => `${group}|${id}`;
/** The small pictures a page needs. */
export const picturesFor = (t, page) => PAGES.find((p) => p.id === page).groups.filter((g) => GROUPS[g].live).flatMap((g) => GROUPS[g].list().map((x) => ({ slot: slotOf(g, x.id), hero: chosen(t, g, x.id), frame: GROUPS[g].live, bare: GROUPS[g].live !== 'whole' })));

const value = (id) => `data-tmk-value="${escapeHtml(JSON.stringify(id))}"`;
function groupHtml(t, group, urlOf) {
    const G = GROUPS[group]; const now = nowIn(t, group); let inner;
    if (G.dots) inner = `<div class="tmk-dots">${group === 'beardColour' ? `<button type="button" class="dk-pick" data-tmk-key="beardColour" ${value(-1)} aria-pressed="${now === -1}">Match hair</button>` : ''}${G.dots.map((c, i) => `<button type="button" class="tmk-dot" style="--c:${c}" data-tmk-key="${group}" ${value(i)} aria-pressed="${i === now}" aria-label="${G.words} ${i + 1}"></button>`).join('')}</div>`;
    else if (G.cloths) inner = `<div class="tmk-dots">${G.list().map((x) => { const [a, b, c] = GM_CLOTHS[x.id].wear; return `<button type="button" class="tmk-cloth" style="--a:${a};--b:${b};--c:${c}" data-tmk-key="${group}" ${value(x.id)} aria-pressed="${x.id === now}"><i></i>${x.name}</button>`; }).join('')}</div>`;
    else if (G.words2) inner = `<div class="tmk-dots">${G.list().map((x) => `<button type="button" class="dk-pick" data-tmk-key="${group}" ${value(x.id)} aria-pressed="${x.id === now}">${x.name}</button>`).join('')}</div>`;
    else inner = `<div class="tmk-cards${G.big ? ' tmk-cards--big' : ''}">${G.list().map((x) => { const url = urlOf(slotOf(group, x.id)); return `<button type="button" class="tmk-card tmk-card--${G.live}" data-morph-key="${group}-${x.id || 'none'}" data-tmk-key="${group}" ${value(x.id)} aria-pressed="${x.id === now}"><span class="tmk-card__pic"><img data-tmk-live="${slotOf(group, x.id)}"${url ? ` src="${url}"` : ''} alt="" draggable="false"></span><span class="tmk-card__name">${escapeHtml(x.name)}</span></button>`; }).join('')}</div>`;
    return `<section class="tmk-group tmk-group--${group}" data-morph-key="g-${group}" role="group" aria-label="${G.name}"><h3>${G.name}</h3>${inner}</section>`;
}
export const pageHtml = (t, page, urlOf = () => '') => PAGES.find((p) => p.id === page).groups.map((g) => groupHtml(t, g, urlOf)).join('');
export const tabsHtml = (open) => PAGES.map((p) => `<button type="button" class="tmk-tab" role="tab" id="tmk-tab-${p.id}" aria-controls="tmk-page" data-tmk-page="${p.id}" aria-selected="${p.id === open}" tabindex="${p.id === open ? 0 : -1}"><img src="${forgeIcon(p.icon)}" alt="" draggable="false"><span>${p.name}</span></button>`).join('');

export const makerHtml = ({ name, canRemove }) => `
    <div class="tmk-win dk-win">
        <header class="dk-win__head"><div class="dk-win__copy"><h2 id="tmk-title" class="dk-win__title">Your Quest Master</h2><p class="dk-win__sub">The figure your classes and their families see beside your name.</p></div><button type="button" class="dk-win__close" data-tmk-act="close" aria-label="Close">&times;</button></header>
        <div class="tmk-body">
            <div class="tmk-left">
                <button type="button" class="qmr-arch" data-tmk-act="greet" aria-label="Say hello"><living-hero scene></living-hero></button>
                <p class="qmr-plate">${escapeHtml(name || 'Quest Master')}</p>
                <div class="tmk-steps"><button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-tmk-act="undo" aria-label="Undo">${ICONS.back}</button><button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-tmk-act="surprise">${ICONS.dice}<span>Surprise me</span></button><button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-tmk-act="redo" aria-label="Redo">${ICONS.ahead}</button></div>
            </div>
            <div class="tmk-right"><div class="tmk-tabs" role="tablist" aria-label="Parts of your figure"></div><div class="tmk-page" id="tmk-page" role="tabpanel" tabindex="-1"></div></div>
        </div>
        <footer class="dk-win__foot">${canRemove ? '<button type="button" class="dk-btn dk-btn--text is-danger" data-tmk-act="remove">Remove my figure</button>' : ''}<button type="button" class="dk-btn dk-btn--gold" data-tmk-act="save"><span>Save my figure</span></button></footer>
    </div>`;
