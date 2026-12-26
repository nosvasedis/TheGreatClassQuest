// features/heroArt/voice.js: what a hero sounds like (assets/heroes/sound). Only after a press, one at a time, and a
// hero at rest is always silent. Every hero has a small cheer of its own; words are spoken only when a voice was
// chosen for this hero, and only the newest press is heard. A missing or blocked sound is never a problem.
import { heroSound, heroVoice, heroWordsFile } from './files.js';
import { quietly } from '../../utils/runtimeMetrics.js';

let now = []; let turn = 0; let words = null;
const LINES = ['hello', 'quest', 'explore', 'show'];
function sound(src, volume) { if (!src || typeof Audio === 'undefined') return null; const a = new Audio(src); a.volume = volume; now.push(a); a.play().catch(quietly('hero sound')); return a; }
export function hushHero() { turn++; now.forEach((a) => a.pause()); now = []; }
/** What a line says, for the caption. */
export async function heroLine(id) { words ||= fetch(heroWordsFile()).then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return (await words)[id] || ''; }
/**
 * The great moment: the hero's own cheer, and its words if it has a voice. `say(text)` shows the caption.
 * preview plays the named introduction. greet rotates the regular greetings.
 */
export function cheerFor(hero, { greet = false, preview = false, say } = {}) {
    hushHero(); const mine = turn;
    if (!greet && !preview) sound(heroSound(`cheer-${hero.preset}`), hero.voice ? 0.3 : 0.55);
    if (!hero.voice) return;
    const cue = preview ? 'preview' : greet ? LINES[Math.floor(Math.random() * LINES.length)] : `cheer-${hero.preset}`;
    const line = `${hero.voice}-${cue}`; const a = sound(heroVoice(line), 0.85);
    if (say && a) void heroLine(line).then((text) => {
        if (mine !== turn || !text) return;
        say(text);
        const clear = () => setTimeout(() => mine === turn && say(''), 900);
        if (a.ended || a.error || a.paused) clear();
        else {
            a.addEventListener('ended', clear, { once: true });
            a.addEventListener('error', clear, { once: true });
        }
    });
}
/** Glass magic: the Mirror has kept a hero. */
export function mirrorSeal() { hushHero(); sound(heroSound('mirror'), 0.6); }
