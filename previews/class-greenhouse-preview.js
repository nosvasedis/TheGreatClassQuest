// Served by greenhouse-chronicle-preview.vite.mjs. Dev-only preview: the real Class Chronicle with a made-up class. Nothing is saved, no AI is called.
// /class-greenhouse-preview.html?data=full|sparse|empty&tab=class|lesson|counsel&child=eleni&plan=elite|pro|starter&lang=en|el&page=1&loading=1
import { params, seedSample, ALMANAC_PAGE } from './greenhouse-chronicle-sample.js';
import { heroModalsHTML } from '../templates/modals/hero.js';
import { primeRecords } from '../ui/modals/classGreenhouseData.js';
import { openClassGreenhouse, previewAlmanacPage } from '../ui/modals/classGreenhouse.js';

seedSample();
window.__pvHerald = () => ALMANAC_PAGE;
document.body.insertAdjacentHTML('beforeend', heroModalsHTML);
if (!params.has('loading')) primeRecords('c1');
openClassGreenhouse('c1', { tab: params.get('tab') || 'class', studentId: params.get('child') || '' }).then(() => {
    if (params.has('page')) previewAlmanacPage('week', ALMANAC_PAGE, { stale: params.get('page') === 'old' });
    window.__ready = true;
});
