// features/guildAnthemExcerpt.js — plays the short instrumental of a guild's anthem (the chorus, voices taken out).
// Used by the Guild of the Month (features/ceremonyGuildCrown.js) and by the Sorting Ceremony, when a guild wins
// a new hero (ui/modals/sortingCeremony.js). One anthem at a time.

import { GUILD_ANTHEM_EXCERPTS } from './guildCrownCore.mjs';

let anthemAudio = null;
let anthemFade = 0;
let anthemQueue = [];
let anthemDone = null;

function fadeTo(audio, to, ms, then) {
    cancelAnimationFrame(anthemFade);
    const from = audio.volume;
    const start = performance.now();
    const step = (now) => {
        const t = Math.min(1, (now - start) / Math.max(1, ms));
        try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * t)); } catch (_) { /* gone */ }
        if (t < 1) anthemFade = requestAnimationFrame(step);
        else then?.();
    };
    anthemFade = requestAnimationFrame(step);
}

function playNextExcerpt(volume) {
    const gid = anthemQueue.shift();
    const url = gid && GUILD_ANTHEM_EXCERPTS[gid];
    if (!url) { const done = anthemDone; anthemDone = null; anthemAudio = null; done?.(); return; }
    const audio = new Audio(url);
    anthemAudio = audio;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.addEventListener('ended', () => { if (anthemAudio === audio) playNextExcerpt(volume); }, { once: true });
    audio.addEventListener('error', () => { if (anthemAudio === audio) playNextExcerpt(volume); }, { once: true });
    audio.play().then(() => fadeTo(audio, volume, 900)).catch(() => { if (anthemAudio === audio) playNextExcerpt(volume); });
}

/** Play the winners' anthem excerpts one after another; `onEnd` runs when the last one ends. */
export function playGuildAnthemExcerpt(guildIds = [], { volume = 0.85, onEnd = null } = {}) {
    stopGuildAnthemExcerpt({ fade: 0 });
    anthemQueue = guildIds.filter((gid) => GUILD_ANTHEM_EXCERPTS[gid]);
    anthemDone = onEnd;
    playNextExcerpt(volume);
}

/** Warm the browser cache so the excerpt starts on the crown, not a beat later. */
export function preloadGuildAnthemExcerpt(guildIds = []) {
    guildIds.forEach((gid) => {
        const url = GUILD_ANTHEM_EXCERPTS[gid];
        if (!url) return;
        try { const a = new Audio(); a.preload = 'auto'; a.src = url; } catch (_) { /* no audio */ }
    });
}

export function stopGuildAnthemExcerpt({ fade = 700 } = {}) {
    const audio = anthemAudio;
    anthemQueue = [];
    anthemDone = null;
    anthemAudio = null;
    if (!audio) return;
    const end = () => { try { audio.pause(); audio.src = ''; } catch (_) { /* gone */ } };
    if (fade > 0) fadeTo(audio, 0, fade, end);
    else { cancelAnimationFrame(anthemFade); end(); }
}
