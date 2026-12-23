/**
 * The Quest World through the school year: every month from September to June
 * dresses the land a little differently (July and August share the high summer).
 * Colours, how much snow lies and where, what grows in the fields, what drifts in
 * the air and the name of that month's stretch of road. The things that stand
 * about (pumpkins, a lit fir, parasols…) are in land/monthProps.mjs. Pure.
 */

const LOOKS = {
    september: {
        base: 'autumn', chapter: 'The Harvest Road', accent: ['#e2912a', '#a9530f'], sprig: 'wheat',
        snow: 0, peaks: 0, dry: 0.34, grass: ['#8fae4c', '#76963f', '#b0b657'], isle: '#94b04f',
        leafy: ['#7fa348', '#94ad4c', '#6f9a42', '#c9b045', '#e0a63c', '#88a848'], fir: ['#447a55', '#4f8658', '#5d8f58'],
        bush: ['#7f9f45', '#a9a548', '#c98a3a'], flowers: ['#b48ae8', '#ffb347', '#fff3d0'], flowerCount: 300,
        crop: { kind: 'wheat', size: 0.34, tints: ['#dcb765'] }
    },
    october: {
        base: 'autumn', chapter: 'The Amber Trail', accent: ['#ec7a25', '#a83e12'], sprig: 'leaf',
        snow: 0, peaks: 0.2, dry: 0.5, grass: ['#a3ab4a', '#8b9a3f', '#c2b356'], isle: '#b0b04c',
        leafy: ['#e8862e', '#d9572b', '#f2b134', '#c93f2c', '#efa02f', '#a9a83c', '#f0c23f'], fir: ['#3d7a4c', '#55834a', '#2f6e47'],
        bush: ['#c9702c', '#a99b3e', '#dd9a35'], flowers: ['#ff9f43', '#c0504d', '#f6d365'], flowerCount: 160,
        crop: { kind: 'wheat', size: 0.3, tints: ['#b98f49'] }
    },
    november: {
        base: 'autumn', chapter: 'The Misty Road', accent: ['#8f6a4a', '#543523'], sprig: 'leaf',
        snow: 0, peaks: 0.8, dry: 0.72, grass: ['#9a9455', '#85844a', '#b1a163'], isle: '#a39b58', bare: 0.3,
        leafy: ['#a5622f', '#8f4e2b', '#b98338', '#9b7a3a', '#7e4a30'], fir: ['#33694a', '#3f7350', '#2b5f45'],
        bush: ['#94633a', '#87804a', '#a9793d'], flowers: ['#e9ddbd', '#c98d5a'], flowerCount: 60,
        crop: { kind: 'wheat', size: 0.18, tints: ['#8f7446'] }
    },
    december: {
        base: 'winter', chapter: 'The Lantern Road', accent: ['#c8323c', '#7a121f'], sprig: 'holly',
        snow: 0.86, peaks: 1, dry: 0, grass: ['#dbe8f4', '#cfdeee', '#eef5fb'], isle: '#e6eff8', bare: 0.35,
        leafy: ['#d9d2dc', '#c8c6d6', '#e4dade', '#b9bfd2'], fir: ['#256b4c', '#2f7a55', '#1f5f45'],
        bush: ['#5f8f6a', '#c4d2df', '#4f7f5c'], flowers: ['#e8455a'], flowerCount: 90,
        crop: { kind: 'wheat', size: 0.36, tints: ['#cdbf97'] }
    },
    january: {
        base: 'winter', chapter: 'The Frosted Pass', accent: ['#3f8fd6', '#1c4f94'], sprig: 'flake',
        snow: 1, peaks: 1, dry: 0, grass: ['#d3e4f5', '#c4d8ee', '#e8f3fd'], isle: '#dfecfa', bare: 0.3,
        leafy: ['#cfdcf0', '#bccde6', '#dde7f6', '#aebfdc'], fir: ['#3f7f82', '#4a8c90', '#357077'],
        bush: ['#cddcec', '#b4c9de'], flowers: ['#ffffff'], flowerCount: 10,
        crop: { kind: 'wheat', size: 0.2, tints: ['#c3cad0'] }
    },
    february: {
        base: 'winter', chapter: 'The Almond Path', accent: ['#e36a9c', '#8f2f6d'], sprig: 'blossom', drift: 'petals',
        snow: 0.4, peaks: 1, dry: 0.12, grass: ['#a9bf7c', '#94ad6c', '#c3cf97'], isle: '#b7cb95', bare: 0.22,
        leafy: ['#ffc4da', '#ffd9e6', '#ffb0cd', '#a5b573', '#fff0f4'], fir: ['#3f7a5c', '#4a8663', '#357053'],
        bush: ['#8aa865', '#ffc9dc', '#a9bd7d'], flowers: ['#a86be0', '#ffd84a', '#ffffff'], flowerCount: 420,
        crop: { kind: 'wheat', size: 0.3, tints: ['#a3b86a'] }
    },
    march: {
        base: 'spring', chapter: 'The Waking Road', accent: ['#3f9fd0', '#1f5f9c'], sprig: 'bud',
        snow: 0, peaks: 0.6, dry: 0.06, grass: ['#93c25d', '#78aa4f', '#b3cf6f'], isle: '#98c868', bare: 0.12,
        leafy: ['#a9cf6b', '#94c05c', '#c4dc84', '#ffd3e2', '#fff2f6', '#b7d676'], fir: ['#4f8a5c', '#5c9660', '#6aa166'],
        bush: ['#8fcc5e', '#a6d86c', '#ffe04f'], flowers: ['#ffe04a', '#ffffff', '#e65a86', '#8f7bea'], flowerCount: 560,
        crop: { kind: 'wheat', size: 0.42, tints: ['#8fcb52'] }
    },
    april: {
        base: 'spring', chapter: 'The Blossom Way', accent: ['#ee6fa6', '#a8307a'], sprig: 'blossom',
        snow: 0, peaks: 0.2, dry: 0.03, grass: ['#8fc659', '#74ad4c', '#aed46b'], isle: '#94cc64',
        leafy: ['#ffb9d2', '#ffc9dc', '#ffa9c8', '#ffe3ec', '#a9cf70', '#ff9cc0', '#bfe08a'], fir: ['#4f8a5c', '#5c9660', '#6aa166'],
        bush: ['#7fc455', '#96d264', '#ffb7d0', '#c7a2ff'], flowers: ['#ff9cc2', '#fff3a8', '#ffffff', '#c9a4ff', '#ff7f9f'], flowerCount: 620,
        crop: { kind: 'tulip', size: 0.8, tints: ['#ff5f7e', '#ffd84a', '#ff9ad0', '#ffffff', '#b57cf0', '#ff8a3d'] }
    },
    may: {
        base: 'spring', chapter: 'The Poppy Road', accent: ['#df3d3a', '#8f1a26'], sprig: 'poppy',
        snow: 0, peaks: 0.1, dry: 0.1, grass: ['#7fbb4e', '#669f43', '#9fca5e'], isle: '#86c057',
        leafy: ['#79b04b', '#8cbf55', '#669f43', '#a3ca62', '#6fa648'], fir: ['#477f57', '#538b5b', '#62975f'],
        bush: ['#78b14c', '#ff8fae', '#90c25a', '#fff0f4'], flowers: ['#ee3b33', '#f0483c', '#ffffff', '#ffd84a', '#7f9cff'], flowerCount: 900,
        crop: { kind: 'poppy', size: 0.72, tints: ['#a3c65a'] }
    },
    june: {
        base: 'summer', chapter: 'The Sunlit Road', accent: ['#f0a21e', '#b3570c'], sprig: 'sun',
        snow: 0, peaks: 0, dry: 0.26, grass: ['#7ba648', '#618f3f', '#9dbb58'], isle: '#82b356',
        leafy: ['#6d9f45', '#7fae4c', '#5b8c3f', '#97b858', '#6fa34a'], fir: ['#447a55', '#4f8658', '#5d8f58'],
        bush: ['#709f48', '#89b154', '#a07ae0', '#8e6ad6'], flowers: ['#ffd23f', '#ff6f61', '#ffffff', '#f79ad3', '#7fb2ff'], flowerCount: 420,
        crop: { kind: 'wheat', size: 0.95, tints: ['#edc45c', '#e3b54e'] }
    },
    summer: {
        base: 'summer', chapter: 'The Long Summer Road', accent: ['#22a3b8', '#0f5f78'], sprig: 'sun',
        snow: 0, peaks: 0, dry: 0.44, grass: ['#97a850', '#7e9444', '#b7b661'], isle: '#94ab52',
        leafy: ['#6b9443', '#7fa24a', '#5b843d', '#9bab54'], fir: ['#447a55', '#4f8658', '#5d8f58'],
        bush: ['#7a9848', '#94a852', '#d84f86'], flowers: ['#ffd23f', '#ffffff', '#ff8f61'], flowerCount: 220,
        crop: { kind: 'wheat', size: 0.3, tints: ['#dcbc6c'] }
    }
};

const BY_NUMBER = ['january', 'february', 'march', 'april', 'may', 'june', 'summer', 'summer', 'september', 'october', 'november', 'december'];

export const MONTH_LOOKS = Object.freeze(Object.fromEntries(Object.entries(LOOKS).map(([key, look]) => [key, Object.freeze({ key, ...look })])));

/** The look for a date: its month's key in MONTH_LOOKS. */
export function monthLookFor(time = Date.now()) {
    return BY_NUMBER[new Date(time instanceof Date ? time.getTime() : Number(time)).getMonth()] || 'september';
}

/** A look by key; one of the four seasons gives its fullest month. */
export function lookOf(key) {
    return MONTH_LOOKS[key] || MONTH_LOOKS[{ autumn: 'october', winter: 'january', spring: 'april', summer: 'june' }[key]] || MONTH_LOOKS.october;
}
