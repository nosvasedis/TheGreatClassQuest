// Award Stars: the picture of WHY the stars were given.
// The number of stars sets how big the celebration is (features/awardFxPlan.mjs); the virtue only gives it
// a colour and one gesture of its own, the same idea as its sound and as the tap on its gem:
//   teamwork    a circle of friends, hand in hand, dancing round (a second circle turns the other way)
//   creativity  confetti and little light bulbs that pop here and there, off the beat
//   respect     a green laurel that opens calmly, without spinning
//   focus       scattered light that gathers into one bright point
// Each is one ready-painted picture (ui/awardFxSprites.js paints them while idle) used `show.sign` times.

const SIZE = 380;
const MID = SIZE / 2;

/** Colours of the ring where the stars land. */
export const VIRTUE_RING = {
    teamwork: 'rgba(139, 92, 246, 0.95)',
    creativity: 'rgba(236, 72, 153, 0.95)',
    respect: 'rgba(16, 185, 129, 0.95)',
    focus: 'rgba(245, 158, 11, 0.95)'
};

function sheet() {
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    const g = c.getContext('2d');
    // A breath of white behind every piece keeps it clear on the golden flash and on the sky.
    g.shadowColor = 'rgba(255, 255, 255, 0.95)';
    g.shadowBlur = 9;
    g.lineCap = 'round';
    return [c, g];
}

/** Eight little friends in a circle, hand in hand, their heads outward. */
function paintFriends() {
    const [c, g] = sheet();
    const count = 8;
    const step = (Math.PI * 2) / count;
    const hues = [['#c4b5fd', '#7c3aed'], ['#a5f3fc', '#0ea5e9'], ['#fde68a', '#f59e0b'], ['#fbcfe8', '#ec4899']];
    g.translate(MID, MID);
    for (let i = 0; i < count; i += 1) {
        const [light, deep] = hues[i % hues.length];
        g.save();
        g.rotate(i * step);
        const fill = g.createLinearGradient(-16, -172, 16, -84);
        fill.addColorStop(0, light);
        fill.addColorStop(0.75, deep);
        g.strokeStyle = fill;
        g.fillStyle = fill;
        // Arms up and out, to where the neighbours' hands are.
        const hand = [Math.sin(step / 2) * 142, -Math.cos(step / 2) * 142];
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(-hand[0], hand[1]);
        g.quadraticCurveTo(-20, -122, 0, -126);
        g.quadraticCurveTo(20, -122, hand[0], hand[1]);
        g.stroke();
        g.beginPath();
        g.moveTo(-9, -132);
        g.quadraticCurveTo(0, -138, 9, -132);
        g.lineTo(16, -92);
        g.quadraticCurveTo(0, -84, -16, -92);
        g.closePath();
        g.fill();
        const head = g.createRadialGradient(-5, -160, 1, 0, -154, 18);
        head.addColorStop(0, '#ffffff');
        head.addColorStop(0.5, light);
        head.addColorStop(1, deep);
        g.fillStyle = head;
        g.beginPath();
        g.arc(0, -154, 16, 0, Math.PI * 2);
        g.fill();
        g.restore();
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < count; i += 1) {
        g.rotate(i ? step : step / 2);
        g.beginPath();
        g.arc(0, -142, 5, 0, Math.PI * 2);
        g.fill();
    }
    return c;
}

function paintIdeas() {
    const [c, g] = sheet();
    const hues = ['#ec4899', '#facc15', '#22d3ee', '#a855f7', '#fb7185', '#4ade80'];
    for (let i = 0; i < 24; i += 1) {
        const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
        const d = 74 + (i % 3) * 40 + Math.random() * 14;
        g.save();
        g.translate(MID + Math.cos(a) * d, MID + Math.sin(a) * d);
        g.rotate(i % 4 === 3 ? (Math.random() - 0.5) * 0.7 : Math.random() * 6);
        g.fillStyle = hues[i % hues.length];
        g.strokeStyle = hues[i % hues.length];
        if (i % 4 === 0) {
            g.beginPath();
            g.roundRect(-10, -5, 20, 10, 3);
            g.fill();
        } else if (i % 4 === 1) {
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(-15, 0);
            g.bezierCurveTo(-8, -15, -3, 13, 3, 0);
            g.bezierCurveTo(7, -9, 11, 5, 15, -3);
            g.stroke();
        } else if (i % 4 === 2) {
            g.beginPath();
            g.arc(0, 0, 7, 0, Math.PI * 2);
            g.fill();
        } else {
            const glow = g.createRadialGradient(-4, -7, 1, 0, -3, 15);
            glow.addColorStop(0, '#ffffff');
            glow.addColorStop(0.45, '#fde047');
            glow.addColorStop(1, '#f59e0b');
            g.fillStyle = glow;
            g.beginPath();
            g.arc(0, -4, 14, Math.PI * 0.78, Math.PI * 2.22);
            g.lineTo(6, 14);
            g.lineTo(-6, 14);
            g.closePath();
            g.fill();
            g.fillStyle = '#94a3b8';
            g.beginPath();
            g.roundRect(-6, 14, 12, 7, 3);
            g.fill();
        }
        g.restore();
    }
    return c;
}

function paintLaurel() {
    const [c, g] = sheet();
    [-1, 1].forEach((side) => {
        for (let i = 0; i < 11; i += 1) {
            // From the foot of the wreath up both sides, open at the top.
            const a = Math.PI / 2 + side * (0.2 + i * 0.235);
            [-1, 1].forEach((edge) => {
                const long = 46 - i * 1.6;
                g.save();
                g.translate(MID + Math.cos(a) * 138, MID + Math.sin(a) * 138);
                g.rotate(a + side * (Math.PI / 2 - edge * 0.62));
                const fill = g.createLinearGradient(0, -9, long, 9);
                fill.addColorStop(0, edge > 0 ? '#047857' : '#10b981');
                fill.addColorStop(0.55, edge > 0 ? '#10b981' : '#34d399');
                fill.addColorStop(1, '#d1fae5');
                g.fillStyle = fill;
                g.beginPath();
                g.moveTo(0, 0);
                g.quadraticCurveTo(long * 0.45, -13, long, 0);
                g.quadraticCurveTo(long * 0.45, 13, 0, 0);
                g.fill();
                g.restore();
            });
        }
    });
    return c;
}

function paintGather() {
    const [c, g] = sheet();
    for (let i = 0; i < 28; i += 1) {
        g.save();
        g.translate(MID, MID);
        g.rotate((Math.PI * 2 * i) / 28);
        const near = i % 2 ? 84 : 112;
        const far = i % 2 ? 150 : 184;
        const fill = g.createLinearGradient(near, 0, far, 0);
        fill.addColorStop(0, '#fff7d6');
        fill.addColorStop(0.35, i % 2 ? '#fbbf24' : '#f59e0b');
        fill.addColorStop(1, 'rgba(249, 115, 22, 0)');
        g.fillStyle = fill;
        // A needle of light, its bright head towards the middle.
        g.beginPath();
        g.moveTo(near, 0);
        g.quadraticCurveTo(near + 9, -6, far, 0);
        g.quadraticCurveTo(near + 9, 6, near, 0);
        g.fill();
        g.restore();
    }
    return c;
}

function paintPoint() {
    const [c, g] = sheet();
    g.shadowBlur = 0;
    g.translate(MID, MID);
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, 96);
    halo.addColorStop(0, 'rgba(255, 251, 235, 1)');
    halo.addColorStop(0.3, 'rgba(252, 211, 77, 0.8)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    g.fillStyle = halo;
    g.fillRect(-96, -96, 192, 192);
    [[186, 0], [186, 90], [100, 45], [100, 135]].forEach(([long, turn]) => {
        g.save();
        g.rotate(turn * Math.PI / 180);
        const fill = g.createRadialGradient(0, 0, 0, 0, 0, long);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(0.3, '#fde68a');
        fill.addColorStop(1, 'rgba(245, 158, 11, 0)');
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(-long, 0);
        g.quadraticCurveTo(0, -3, 0, -13);
        g.quadraticCurveTo(0, -3, long, 0);
        g.quadraticCurveTo(0, 3, 0, 13);
        g.quadraticCurveTo(0, 3, -long, 0);
        g.fill();
        g.restore();
    });
    return c;
}

/** Pictures to paint while idle: [name, painter]. */
export const VIRTUE_JOBS = [
    ['sign-teamwork', paintFriends], ['sign-creativity', paintIdeas], ['sign-respect', paintLaurel],
    ['sign-focus', paintGather], ['sign-point', paintPoint]
];

const move = (x, y, scale, turn = 0) => `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${scale}) rotate(${turn}deg)`;

/** Each entry: one picture, its width, its path and its timing (ms, before the show's pace). */
const GESTURES = {
    teamwork: (size, i) => {
        const turn = i % 2 ? -64 : 64;
        return {
            // The last circle is a second wave: it opens as the flying stars land.
            size: size * [1.08, 0.55, 1.22][i], delay: [0, 70, 460][i], duration: 1180, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            frames: [
                { transform: move(0, 0, 0.25), opacity: 0 },
                { transform: move(0, 0, 0.94, turn * 0.5), opacity: 1, offset: 0.28 },
                { transform: move(0, 0, 1, turn * 0.85), opacity: 1, offset: 0.68 },
                { transform: move(0, 0, 1.08, turn), opacity: 0 }
            ]
        };
    },
    creativity: (size, i) => {
        const [x, y] = [[0, 0], [-0.42, -0.3], [0.42, -0.4]][i];
        const lean = [18, -26, 30][i];
        return {
            // The xylophone hops off the beat, and so do the ideas.
            size: size * [1, 0.72, 0.72][i], delay: [0, 150, 340][i], duration: 1080, easing: 'ease-out',
            frames: [
                { transform: move(x * size * 0.4, y * size * 0.4, 0.1, -lean), opacity: 0 },
                { transform: move(x * size, y * size, 1.14, lean * 0.6), opacity: 1, offset: 0.24 },
                { transform: move(x * size, y * size, 0.98, lean), opacity: 1, offset: 0.4 },
                { transform: move(x * size, y * size + 8, 1.02, lean * 1.2), opacity: 1, offset: 0.7 },
                { transform: move(x * size, y * size + 46, 1.04, lean * 1.7), opacity: 0 }
            ]
        };
    },
    respect: (size, i) => ({
        size: size * [1, 0.66, 1.34][i], delay: i * 170, duration: 1420, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)',
        frames: [
            { transform: move(0, 12, 0.55), opacity: 0 },
            { transform: move(0, 0, 0.96), opacity: 1, offset: 0.36 },
            { transform: move(0, 0, 1), opacity: 1, offset: 0.72 },
            { transform: move(0, -10, 1.04), opacity: 0 }
        ]
    }),
    focus: (size, i, count) => {
        // Two and three stars end in the point of light; it opens as the needles arrive.
        if (i && i === count - 1) {
            return {
                sprite: 'sign-point', size: size * 0.95, delay: 400, duration: 820, easing: 'ease-out',
                frames: [
                    { transform: move(0, 0, 0.1), opacity: 0 },
                    { transform: move(0, 0, 1.1, 8), opacity: 1, offset: 0.24 },
                    { transform: move(0, 0, 0.9, 14), opacity: 1, offset: 0.5 },
                    { transform: move(0, 0, 0.3, 24), opacity: 0 }
                ]
            };
        }
        return {
            size: size * [1.3, 1.75][i], delay: i * 110, duration: 700, easing: 'cubic-bezier(0.45, 0, 0.5, 1)',
            frames: [
                { transform: move(0, 0, 1.12, i ? -14 : 14), opacity: 0 },
                { transform: move(0, 0, 0.98, i ? -10 : 10), opacity: 1, offset: 0.25 },
                { transform: move(0, 0, 0.5, i ? -4 : 4), opacity: 1, offset: 0.72 },
                { transform: move(0, 0, 0.14), opacity: 0 }
            ]
        };
    }
};

export const hasGesture = (virtue) => Object.hasOwn(GESTURES, virtue || '');

/** The pieces of one virtue's gesture for this show, ready to animate. `room` is the width of the screen. */
export function virtueGesturePieces(virtue, show, room = 1366) {
    if (!hasGesture(virtue)) return [];
    const size = Math.min([0, 200, 270, 350][show.tier], room * 0.7);
    return Array.from({ length: show.sign }, (_, i) => {
        const piece = GESTURES[virtue](size, i, show.sign);
        return { sprite: `sign-${virtue}`, ...piece, size: Math.round(piece.size), delay: piece.delay * show.pace, duration: piece.duration * show.pace };
    });
}
