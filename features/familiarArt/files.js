// Where a species' pictures are. The build gives every file its own versioned name, so each species' list is a
// little module of its own and a class only loads the lists of the species it has.
const LISTS = {
    emberfang: () => import('./files/emberfang.js'), frostpaw: () => import('./files/frostpaw.js'), thornback: () => import('./files/thornback.js'), veilshade: () => import('./files/veilshade.js'), sparkling: () => import('./files/sparkling.js'),
    tidefin: () => import('./files/tidefin.js'), stormwing: () => import('./files/stormwing.js'), gemshell: () => import('./files/gemshell.js'), starfoal: () => import('./files/starfoal.js'), cloverhop: () => import('./files/cloverhop.js')
};
const whole = (url) => new URL(url, document.baseURI).href;

/** The addresses one picture needs, by name: its species' book of places and its sheets. */
export async function addressesFor(species, names) {
    const list = (await LISTS[species]()).default;
    return Object.fromEntries([species, ...names].map((name) => [name, whole(list[`../../../assets/familiars/${name}.${name === species ? 'json' : 'webp'}`] || 'missing')]));
}
