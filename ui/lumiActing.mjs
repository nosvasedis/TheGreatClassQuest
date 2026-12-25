// ui/lumiActing.mjs
// How Lumi acts out the news once she sits on a ribbon: one gesture of her whole body per mood, played when
// she lands (ui/lumiErrand.js). Her eyes, brows and mouth, and the way she sits there afterwards, are in
// styles/notifications.css under .herald-lumi[data-mood]. Her faces: ui/heraldLumi.mjs.

const step = (offset, transform) => ({ offset, transform });

export const LUMI_GESTURES = {
    // It worked: a firm, happy nod, and a second small one.
    smile: { ms: 820, frames: [
        step(0, 'none'), step(0.2, 'translateY(-7%) rotate(-5deg)'), step(0.42, 'translateY(5%) scale(1.05, .93)'),
        step(0.62, 'translateY(-3%) rotate(3deg)'), step(0.8, 'translateY(2%) scale(1.02, .97)'), step(1, 'none')
    ] },
    // Hooray: one jump with a whole turn, then a smaller one.
    cheer: { ms: 1250, frames: [
        step(0, 'none'), step(0.1, 'scale(1.12, .84)'), step(0.3, 'translateY(-9%) scale(.96, 1.06) rotate(200deg)'), step(0.46, 'rotate(360deg)'),
        step(0.53, 'scale(1.12, .86) rotate(360deg)'), step(0.7, 'translateY(-8%) scale(.97, 1.04) rotate(350deg)'),
        step(0.85, 'scale(1.06, .93) rotate(360deg)'), step(1, 'rotate(360deg)')
    ] },
    // Amazed: she leans back, holds her breath, and then grows with joy.
    wow: { ms: 1150, frames: [
        step(0, 'none'), step(0.16, 'scale(.86) rotate(-8deg)'), step(0.36, 'scale(.86) rotate(-8deg)'), step(0.52, 'scale(1.17) rotate(6deg)'),
        step(0.68, 'scale(1.06) rotate(-4deg)'), step(0.84, 'scale(1.09) rotate(2deg)'), step(1, 'none')
    ] },
    // Touched: she snuggles from side to side.
    love: { ms: 1300, frames: [
        step(0, 'none'), step(0.22, 'rotate(-12deg) translateX(-3%)'), step(0.46, 'rotate(11deg) translateX(3%)'),
        step(0.7, 'rotate(-7deg) scale(1.04)'), step(1, 'none')
    ] },
    // Sorry: she sinks a little and slowly shakes her head.
    sorry: { ms: 1300, frames: [
        step(0, 'none'), step(0.18, 'translateY(5%) scale(1.03, .94)'), step(0.36, 'translateY(5%) rotate(-10deg)'),
        step(0.56, 'translateY(5%) rotate(8deg)'), step(0.76, 'translateY(4%) rotate(-5deg)'), step(1, 'none')
    ] },
    // Careful!: she starts, trembles, and is all attention.
    alert: { ms: 900, frames: [
        step(0, 'none'), step(0.14, 'translateY(-8%) scale(.92, 1.12)'), step(0.3, 'scale(1.07, .94)'), step(0.4, 'rotate(-7deg)'),
        step(0.5, 'rotate(7deg)'), step(0.6, 'rotate(-6deg)'), step(0.7, 'rotate(5deg)'), step(0.82, 'rotate(-2deg)'), step(1, 'none')
    ] },
    // Listen: she leans over to the words, and back.
    tell: { ms: 1100, frames: [
        step(0, 'none'), step(0.28, 'rotate(11deg) translateX(3%)'), step(0.62, 'rotate(9deg) translateX(3%)'), step(0.82, 'rotate(-3deg)'), step(1, 'none')
    ] },
    // Between us: a tilt of the head with the wink.
    wink: { ms: 950, frames: [
        step(0, 'none'), step(0.25, 'rotate(-4deg)'), step(0.48, 'rotate(13deg) translateY(-2%)'), step(0.72, 'rotate(13deg) translateY(-2%)'), step(1, 'none')
    ] }
};
