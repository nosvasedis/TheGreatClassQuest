// Addresses of the village pictures (Vite gives each its own file name in the build).
/** `view` is 'wide' (computer) or 'tall' (phone); `name` comes from homeVillage.mjs#villagePicture. */
export const villageSrc = (view, name) => new URL(`../assets/home-village/${view}-${name}.avif`, import.meta.url).href;
