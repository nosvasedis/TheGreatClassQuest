// Dev-only: hear every everyday sound (utils/sound/) and see what the engine is doing.
import { playSound } from '../audio.js';
import { EVERYDAY_SOUNDS } from '../utils/sound/cues.mjs';
import { soundEngineState } from '../utils/sound/engine.js';
import { installTapSounds } from '../utils/sound/taps.js';

installTapSounds();
const el = (id) => document.getElementById(id);
const add = (parent, text, attrs = {}) => {
    const button = document.createElement('button');
    button.textContent = text;
    Object.entries(attrs).forEach(([key, value]) => button.setAttribute(key, value));
    parent.appendChild(button);
    return button;
};
for (let i = 1; i <= 8; i += 1) add(el('taps'), `Button ${i}`).addEventListener('click', () => playSound('click'));
for (let i = 1; i <= 8; i += 1) add(el('tabs'), `Tab ${i}`, { role: 'tab', 'aria-selected': 'false' });
for (const name of EVERYDAY_SOUNDS) add(el('names'), name).addEventListener('click', () => playSound(name));
el('switch').addEventListener('click', ({ currentTarget }) => currentTarget.setAttribute('aria-pressed', String(currentTarget.getAttribute('aria-pressed') !== 'true')));
el('busy').addEventListener('click', () => { const end = performance.now() + 800; while (performance.now() < end); });
setInterval(() => { el('state').textContent = JSON.stringify(soundEngineState()); }, 250);
window.soundEngineState = soundEngineState;
