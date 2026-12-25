// Hero's Boon, the wide view: the meadow of the boon window (ui/modals/heroBoonView.mjs#meadowSceneSvg) drawn for
// a whole screen, in the same light. Pure string, one still picture. Used by ui/awardMoments.js.

export function boonMeadowSvg() {
    const cloud = (x, y, k, o) => `<path transform="translate(${x} ${y}) scale(${k})" opacity="${o}" d="M-66 20q-22-2-20-19t23-16q5-26 32-26 19 0 27 15 9-9 22-7 19 3 19 21 23-1 25 15t-20 17z" fill="url(#amxm-cloud)"/>`;
    const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-3 0h6v18h-6z" fill="#7a4e33"/><circle cy="-12" r="18" fill="#3f8f5f"/><circle cx="-5" cy="-17" r="12" fill="#6cb872"/><circle cx="-7" cy="-21" r="6" fill="#a5d98a"/></g>`;
    const blooms = [[70, 690], [130, 722], [250, 676], [390, 716], [520, 690], [610, 734], [742, 700], [850, 736], [980, 690], [1100, 724], [1215, 684], [1310, 716]]
        .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${['#ff8fab', '#ffd75e', '#ffffff', '#c4a7ff'][i % 4]}"/><circle cx="${x}" cy="${y}" r="1.800" fill="${i % 4 === 1 ? '#fff' : '#ffe9a8'}"/>`).join('');
    return `<svg viewBox="0 0 1366 768" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="amxm-cloud" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffe2dc"/></linearGradient>
            <linearGradient id="amxm-far" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8fb4dc"/><stop offset="1" stop-color="#ffd8bf"/></linearGradient>
            <linearGradient id="amxm-mid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8ec58f"/><stop offset="1" stop-color="#cfe0a0"/></linearGradient>
            <linearGradient id="amxm-near" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a9d873"/><stop offset=".4" stop-color="#69b266"/><stop offset="1" stop-color="#38845a"/></linearGradient>
            <linearGradient id="amxm-river" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0d2"/><stop offset="1" stop-color="#7cc4e8"/></linearGradient>
            <linearGradient id="amxm-wall" x1="0" x2="1"><stop stop-color="#fff6e2"/><stop offset="1" stop-color="#e0b98c"/></linearGradient>
            <radialGradient id="amxm-sun"><stop stop-color="#fff9e2"/><stop offset=".22" stop-color="#fff0be" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="683" cy="430" r="330" fill="url(#amxm-sun)" opacity=".75"/>
        ${cloud(170, 214, 1.4, 0.95)}${cloud(1262, 196, 1.15, 0.9)}${cloud(420, 338, 0.8, 0.75)}${cloud(1290, 330, 0.9, 0.7)}${cloud(770, 372, 0.6, 0.6)}${cloud(70, 370, 0.8, 0.65)}
        <path d="M0 500L90 446 176 492 282 410 392 488 500 436 610 500 726 430 838 496 960 402 1086 490 1190 440 1290 494 1366 452V640H0Z" fill="url(#amxm-far)"/>
        <path d="M282 410L392 488 346 482 312 450ZM960 402L1086 490 1030 484 992 444Z" fill="#fff5ea" opacity=".65"/>
        <path d="M0 566Q180 500 400 552T860 540 1366 556V700H0Z" fill="url(#amxm-mid)"/>
        <path d="M672 536Q740 566 690 600T760 700H860Q742 628 752 594T694 536Z" fill="url(#amxm-river)"/>
        <g transform="translate(934 506) scale(1.700)"><path d="M-9 30L-6-4H6L9 30Z" fill="url(#amxm-wall)"/><path d="M-8-3Q0-15 8-3Z" fill="#c8506a"/><path d="M-3 30v-9h6v9z" fill="#8a5638"/><path d="M4-6l12-12 3 4L7-3zM3 2l9 15-4 2L0 3zM-4 0l-15 9-2-4 15-8zM-2-5L-12-21l4-2L2-7z" fill="#fffaf0"/></g>
        ${tree(110, 566, 1.5)}${tree(176, 560, 1)}${tree(560, 558, 1.05)}${tree(1210, 560, 1.5)}${tree(1274, 562, 1)}
        <path d="M0 650Q330 572 683 606T1366 634V768H0Z" fill="url(#amxm-near)"/>
        <path d="M10 648Q336 576 683 610T1360 637" fill="none" stroke="#e6f7b0" stroke-width="5" opacity=".7"/>
        ${blooms}</svg>`;
}
