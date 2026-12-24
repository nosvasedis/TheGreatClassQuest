import { joint, f } from './sceneKit.js';

// Wing roots sit at the shoulder. The primaries bend at the wrist with a
// delayed stroke, overlapping the coverts so the two sections stay joined.
export function wing(id, src, width, height, pivotY, overlay) {
    const x = -width + 16;
    const wrist = -width * .48;
    return `<defs>
        <g id="${id}-art">
            <image id="${id}-paint" href="${src}" x="${x}" y="${pivotY}" width="${width}" height="${height}" preserveAspectRatio="none"/>
            ${overlay?.(id) ?? ''}
        </g>
        <clipPath id="${id}-tips"><rect x="${x}" y="-400" width="${wrist - x + 24}" height="800"/></clipPath>
        <clipPath id="${id}-root"><rect x="${wrist - 24}" y="-400" width="${width}" height="800"/></clipPath>
    </defs>
    <g class="${id}">
        <g class="${id}-wrist"><use href="#${id}-art" clip-path="url(#${id}-tips)"/></g>
        <use href="#${id}-art" clip-path="url(#${id}-root)"/>
    </g>`;
}

export function wingMotion(root, id, width, lite) {
    const shoulder = joint(root, '.' + id);
    const wrist = joint(root, '.' + id + '-wrist');
    return (phase, lift, angle, reach = 1) => {
        const sweep = Math.sin(phase);
        const fold = .5 - .5 * Math.cos(phase);
        shoulder(`rotate(${f(angle + lift * sweep)}) scale(${f(reach * (1 - .16 * fold), 3)} ${f(1 - .22 * fold, 3)})`);
        if (!lite) wrist(`rotate(${f(-.38 * lift * Math.cos(phase))} ${-width * .48} 0)`);
    };
}

export function bird(id, body, feathers, width, height, extra = '', overlay) {
    const owl = id === 'ow';
    const art = `<image id="${id}-body-art" href="${body}" x="-66" y="-128" width="132" height="242"/>`;
    return `<g class="${id}-path avs-mover"><g class="${id}-flight">
        ${extra}
        ${[-1, 1].map(side => `<g transform="translate(${side * 31} -41) scale(${-side} 1)">
            ${wing(id + (side < 0 ? '-left' : '-right'), feathers, width, height, -42, overlay)}
        </g>`).join('')}
        <defs>${art}
            <clipPath id="${id}-face"><rect x="-70" y="-130" width="140" height="80"/></clipPath>
            <clipPath id="${id}-chest"><rect x="-70" y="-59" width="140" height="180"/></clipPath>
        </defs>
        <use href="#${id}-body-art" clip-path="url(#${id}-chest)"/>
        <g class="${id}-face">
            <use href="#${id}-body-art" clip-path="url(#${id}-face)"/>
            ${owl ? `<g class="ow-lids" fill="#432b1a"><ellipse cx="-13" cy="-85" rx="7.5" ry="6"/><ellipse cx="17" cy="-85" rx="7.5" ry="6"/></g>` : ''}
        </g>
    </g></g>`;
}

export function birdMotion(root, id, width, lite) {
    const left = wingMotion(root, id + '-left', width, lite);
    const right = wingMotion(root, id + '-right', width, lite);
    const body = joint(root, '.' + id + '-flight');
    const head = joint(root, '.' + id + '-face');
    return (phase, spread, bank, look, perch = 0) => {
        const altitude = spread * (Math.cos(phase - .4) * 13 + 4);
        body(`translate(0 ${f(perch - altitude)}) rotate(${f(bank)})`);
        head(`rotate(${f(look - bank * .7 + Math.sin(phase - .6) * 2)} 0 -57)`);
        const rest = -64 + 78 * spread;
        const reach = .26 + .74 * spread;
        left(phase, 32 * spread, rest - bank * .5, reach);
        right(phase, 32 * spread, rest + bank * .5, reach);
    };
}
