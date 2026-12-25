// features/familiarStations.mjs — what each species eats and says. Pure. The pictures of its bowl, its bites and
// its ball are sculpted ahead of time (tools/familiar-art/things.mjs).

const WORDS = {
    emberfang: { food: 'ember peppers', sound: 'Rawr!' },
    frostpaw: { food: 'fish', sound: 'Yip yip!' },
    thornback: { food: 'berries', sound: 'Ribbit!' },
    veilshade: { food: 'moon cookies', sound: 'Purrr...' },
    sparkling: { food: 'sweet nectar', sound: 'Tweet tweet!' },
    tidefin: { food: 'shrimp', sound: 'Splish splash!' },
    stormwing: { food: 'acorns', sound: 'Hoo-hoo!' },
    gemshell: { food: 'crystal candy', sound: 'Clink clink!' },
    starfoal: { food: 'star cookies', sound: 'Neigh!' },
    cloverhop: { food: 'carrots', sound: 'Boing boing!' }
};

/** Words a familiar uses: its voice word and its favourite food. */
export function familiarWords(typeId) {
    return WORDS[typeId] || WORDS.cloverhop;
}

export const STATION_BITES = 3;
