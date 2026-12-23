/**
 * The cord that ties the rolled-up Team Quest map: wound twice round the two
 * rolls and tied in a bow under the wax seal. To open the map its right end is
 * pulled: the bow slips through, the turns come off one after the other and the
 * loose string drops away as the rolls begin to part.
 *
 * It is one length of string (a chain of points with weight), so it moves like
 * one. Pure: worldMap.js advances it on the scroll's own clock and draws what it
 * says as SVG. Lengths are thousandths of the map's width, from the seal's middle.
 */
import { ROLLED_RADIUS } from './scrollGeometry.mjs';

const EDGE = ROLLED_RADIUS * 2000;
const STEP = 8;          // milliseconds of one small move
const GAP = 7;           // how far apart the points lie on the string
const GRAVITY = 1900;
/** Milliseconds from the pull until the string is out of sight. */
export const CORD_TIME = Object.freeze({ slip: 620, fade: 900, gone: 1424 });

const bezier = (a, b, c, d) => (t) => {
    const u = 1 - t;
    return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
};
/** Even points along a line of curves. */
const along = (curves, gap = GAP) => {
    const fine = curves.flatMap((curve) => Array.from({ length: 41 }, (_, i) => curve(i / 40)));
    const far = [0];
    for (let i = 1; i < fine.length; i += 1) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const count = Math.max(2, Math.round(far.at(-1) / gap));
    let at = 0;
    return Array.from({ length: count + 1 }, (_, i) => {
        const want = (far.at(-1) * i) / count;
        while (at < fine.length - 2 && far[at + 1] < want) at += 1;
        const k = Math.min(1, (want - far[at]) / (far[at + 1] - far[at] || 1));
        return [fine[at][0] + (fine[at + 1][0] - fine[at][0]) * k, fine[at][1] + (fine[at + 1][1] - fine[at][1]) * k];
    });
};
/** One turn across the front of both rolls, dipping into the crease between them. */
const turn = (y, slant) => along([
    bezier([-EDGE - 1, y - slant - 4], [-EDGE * 0.82, y - slant + 4], [-EDGE * 0.22, y + 4], [0, y - 1]),
    bezier([0, y - 1], [EDGE * 0.22, y + 4], [EDGE * 0.82, y + slant + 4], [EDGE + 1, y + slant - 4])
]);
const loop = (side) => along([
    bezier([0, 0], [side * 34, -46], [side * 104, -52], [side * 100, -8]),
    bezier([side * 100, -8], [side * 97, 28], [side * 40, 24], [0, 0])
]);
const tail = (side, x, y) => along([bezier([0, 0], [side * 18, 26], [x + side * 16, y - 46], [x, y])]);

/** The pieces in the order the string runs, from its left end to the end that is pulled. */
const PIECES = [
    ['tail-l', tail(-1, -38, 96).reverse()],
    ['loop-l', loop(-1)],
    ['turn-a', turn(-11, 2)],
    ['turn-b', turn(11, 2)],
    ['loop-r', loop(1).reverse()],
    ['tail-r', tail(1, 44, 108)]
];
/** Drawn from the back: the turns, the bow's loops, its ends. */
export const CORD_PIECES = Object.freeze(['turn-a', 'turn-b', 'tail-l', 'tail-r', 'loop-l', 'loop-r']);

const n1 = (v) => Math.round(v * 10) / 10;
/** A soft line through the points. */
export function cordPath(points) {
    if (points.length < 2) return '';
    let d = `M${n1(points[0][0])} ${n1(points[0][1])}`;
    for (let i = 1; i < points.length - 1; i += 1) {
        const [x, y] = points[i];
        d += `Q${n1(x)} ${n1(y)} ${n1((x + points[i + 1][0]) / 2)} ${n1((y + points[i + 1][1]) / 2)}`;
    }
    const end = points.at(-1);
    return `${d}L${n1(end[0])} ${n1(end[1])}`;
}

/** A tied cord. `advance(ms)` plays the pull up to that moment (only ever forward). */
export function createCord() {
    const points = [];
    const spans = {};
    PIECES.forEach(([name, shape]) => {
        spans[name] = [points.length, points.length + shape.length];
        shape.forEach(([x, y]) => points.push({ x, y, px: x, py: y, free: false }));
    });
    // Between two pieces the string runs behind the scroll or through the knot: next to no length to show.
    const rest = points.slice(1).map((p, i) => Math.min(GAP * 1.3, Math.hypot(p.x - points[i].x, p.y - points[i].y)));
    const last = points.length - 1;
    const hand = { x: points[last].x, y: points[last].y };
    let clock = 0;

    const move = () => {
        clock += STEP;
        const s = STEP / 1000;
        // The hand draws the end down and out, quicker and quicker, then lets go.
        const pull = Math.min(1, clock / CORD_TIME.slip);
        const held = pull < 1;
        const reach = pull * pull * (1.7 - 0.7 * pull);
        if (held) {
            const end = points[last];
            end.px = end.x; end.py = end.y;
            end.x = hand.x + 205 * reach; end.y = hand.y + 84 * reach;
        }
        // The knot gives from the pulled end back: loop, turns, loop, then the far end whips out.
        const loose = last - Math.floor((last + 1) * Math.min(1, Math.max(0, (clock - 60) / (CORD_TIME.slip - 60))) ** 1.25);
        for (let i = 0; i <= last; i += 1) {
            const p = points[i];
            if (i >= loose && !p.free) { p.free = true; p.px = p.x; p.py = p.y; }
            if (!p.free || (i === last && held)) continue;
            const vx = (p.x - p.px) * 0.985;
            const vy = (p.y - p.py) * 0.985;
            p.px = p.x; p.py = p.y;
            p.x += vx; p.y += vy + GRAVITY * s * s;
        }
        for (let pass = 0; pass < 10; pass += 1) {
            // Cord is a little stiff: it bends in curves, not corners.
            for (let i = 1; i < last; i += 1) {
                const p = points[i];
                if (!p.free) continue;
                const a = points[i - 1];
                const b = points[i + 1];
                p.x += ((a.x + b.x) / 2 - p.x) * 0.09;
                p.y += ((a.y + b.y) / 2 - p.y) * 0.09;
            }
            for (let i = last - 1; i >= 0; i -= 1) {
                const a = points[i];
                const b = points[i + 1];
                const aHeld = !a.free;
                const bHeld = !b.free || (i + 1 === last && held);
                if (aHeld && bHeld) continue;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const far = Math.hypot(dx, dy) || 0.001;
                // A string only pulls: slack is left alone.
                if (far <= rest[i]) continue;
                const k = (far - rest[i]) / far;
                const mine = aHeld ? 0 : bHeld ? 1 : 0.5;
                a.x += dx * k * mine; a.y += dy * k * mine;
                b.x -= dx * k * (1 - mine); b.y -= dy * k * (1 - mine);
            }
        }
    };

    return {
        advance(ms) {
            const until = Math.min(ms, CORD_TIME.gone);
            while (clock + STEP <= until) move();
        },
        piece: (name) => {
            const [from, to] = spans[name];
            // Once a piece runs free it is joined to the next one, as one string.
            const joined = to <= last && points[to - 1].free ? to + 1 : to;
            return points.slice(from, joined).map(({ x, y }) => [x, y]);
        },
        /** Where an end's tassel hangs and which way (degrees from straight down). */
        end(side) {
            const [tip, inner] = side === 'l' ? [points[0], points[2]] : [points[last], points[last - 2]];
            return { x: tip.x, y: tip.y, turn: (Math.atan2(-(tip.x - inner.x), tip.y - inner.y) * 180) / Math.PI };
        },
        get alpha() { return Math.min(1, Math.max(0, 1 - (clock - CORD_TIME.fade) / (CORD_TIME.gone - CORD_TIME.fade))); }
    };
}

const TASSEL = '<path class="tq-cord__fringe" d="M-6 7Q-9 20-7 29L-3 27 0 30 3 27 7 29Q9 20 6 7Z"/><path class="tq-cord__threads" d="M-3 11L-4 26M0 11V27M3 11L4 26"/><rect class="tq-cord__cap" x="-6" y="-1" width="12" height="9" rx="3.5"/>';
const tasselAt = ({ x, y, turn: angle }) => `translate(${n1(x)} ${n1(y)}) rotate(${n1(angle)})`;

/** The tied cord as it waits on the sealed scroll. */
export function cordSvg() {
    const cord = createCord();
    const piece = (name) => {
        const d = cordPath(cord.piece(name));
        return `<g data-cord="${name}">${['edge', 'core', 'twist'].map((part) => `<path class="tq-cord__${part}" d="${d}"/>`).join('')}</g>`;
    };
    const tassel = (side) => `<g data-cord-end="${side}" transform="${tasselAt(cord.end(side))}">${TASSEL}</g>`;
    const pick = (names) => names.map(piece).join('');
    return `<svg class="tq-cord" viewBox="-500 -281.25 1000 562.5" aria-hidden="true" focusable="false">
        <g class="tq-cord__hang"><path class="tq-cord__edge" d="M0 0V142"/><path class="tq-cord__core" d="M0 0V142"/><path class="tq-cord__twist" d="M0 0V142"/></g>
        <g class="tq-cord__turns">${pick(CORD_PIECES.slice(0, 2))}</g>
        <g class="tq-cord__bow">${pick(CORD_PIECES.slice(2, 4))}${tassel('l')}${tassel('r')}${pick(CORD_PIECES.slice(4))}</g>
        <g class="tq-cord__knot"><ellipse rx="11" ry="9"/><path d="M-6-5Q0 0-5 6M1-7Q6 0 1 7"/></g>
    </svg>`;
}

/** Keeps the drawn cord in step with the show: `play(ms since the pull)`, `tie()` puts it back. */
export function mountCord(root) {
    const svg = root.querySelector('.tq-cord');
    if (!svg) return null;
    const parts = CORD_PIECES.map((name) => [name, [...svg.querySelectorAll(`[data-cord="${name}"] path`)]]);
    const ends = ['l', 'r'].map((side) => [side, svg.querySelector(`[data-cord-end="${side}"]`)]);
    let cord = null;
    const draw = (from) => {
        parts.forEach(([name, paths]) => {
            const d = cordPath(from.piece(name));
            paths.forEach((path) => path.setAttribute('d', d));
        });
        ends.forEach(([side, el]) => el.setAttribute('transform', tasselAt(from.end(side))));
        svg.style.opacity = from.alpha.toFixed(3);
    };
    return {
        play(ms) {
            if (ms < 0 || (cord && cord.alpha === 0)) return;
            cord ||= createCord();
            cord.advance(ms);
            svg.classList.add('is-pulled');
            draw(cord);
        },
        tie() {
            if (!cord) return;
            cord = null;
            svg.classList.remove('is-pulled');
            draw(createCord());
            svg.style.opacity = '';
        }
    };
}
