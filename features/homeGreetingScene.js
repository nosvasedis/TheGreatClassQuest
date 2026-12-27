// features/homeGreetingScene.js
// The live sky behind Home's village (the land itself is features/homeVillage.mjs).
// The sundial round the class's logo is features/homeSundial.js.
import { heavensHtml } from '../ui/heavens.js';
import { getSkyScene } from './skyWeatherStage.js';
import { sceneLayoutKey } from './skyWeather.mjs';
import { buildCloudsHtml, buildWeatherFxHtml } from './skyWeatherArt.js';

/**
 * Home's whole sky: the live weather's clouds and weather layer (the stage keeps
 * them in step with the header, see skyWeatherStage.js), the glow, the sun, moon and stars (ui/heavens.js), then the land.
 */
export function getGreetingSkyHtml({ landHtml = '' } = {}) {
    const scene = getSkyScene();
    const key = scene ? sceneLayoutKey(scene, 'greeting') : '';
    const clouds = scene ? buildCloudsHtml(scene, 'greeting') : '';
    const fx = scene ? buildWeatherFxHtml(scene, 'greeting') : '';
    const keyAttr = (prefix) => (scene ? ` data-wx-key="${prefix}:${key}"` : '');
    return `
    <div class="greeting-sky" aria-hidden="true">
        <span class="greeting-sky__glow"></span>
        ${heavensHtml()}
        <div class="wx-clouds wx-clouds--greeting"${keyAttr('c')}>${clouds}</div>
        ${landHtml}
        <div class="wx-stage wx-stage--greeting"${keyAttr('f')}>${fx}</div>
    </div>`;
}
