/** Written by tools/sky-art/render.mjs: every sculpted cloud by family, as [width, height, address]. */
export const CLOUD_FILES = {
    puff: [
        [463, 250, new URL('../assets/sky-clouds/puff-0.avif', import.meta.url).href],
        [479, 250, new URL('../assets/sky-clouds/puff-1.avif', import.meta.url).href],
        [451, 250, new URL('../assets/sky-clouds/puff-2.avif', import.meta.url).href],
        [547, 250, new URL('../assets/sky-clouds/puff-3.avif', import.meta.url).href]
    ],
    cumulus: [
        [516, 250, new URL('../assets/sky-clouds/cumulus-0.avif', import.meta.url).href],
        [640, 238, new URL('../assets/sky-clouds/cumulus-1.avif', import.meta.url).href],
        [425, 250, new URL('../assets/sky-clouds/cumulus-2.avif', import.meta.url).href],
        [573, 250, new URL('../assets/sky-clouds/cumulus-3.avif', import.meta.url).href],
        [640, 226, new URL('../assets/sky-clouds/cumulus-4.avif', import.meta.url).href]
    ],
    twin: [
        [594, 250, new URL('../assets/sky-clouds/twin-0.avif', import.meta.url).href],
        [626, 250, new URL('../assets/sky-clouds/twin-1.avif', import.meta.url).href],
        [618, 250, new URL('../assets/sky-clouds/twin-2.avif', import.meta.url).href]
    ],
    long: [
        [640, 156, new URL('../assets/sky-clouds/long-0.avif', import.meta.url).href],
        [640, 138, new URL('../assets/sky-clouds/long-1.avif', import.meta.url).href],
        [640, 156, new URL('../assets/sky-clouds/long-2.avif', import.meta.url).href],
        [640, 136, new URL('../assets/sky-clouds/long-3.avif', import.meta.url).href]
    ],
    tower: [
        [401, 250, new URL('../assets/sky-clouds/tower-0.avif', import.meta.url).href],
        [400, 257, new URL('../assets/sky-clouds/tower-1.avif', import.meta.url).href],
        [400, 258, new URL('../assets/sky-clouds/tower-2.avif', import.meta.url).href]
    ],
    anvil: [
        [510, 250, new URL('../assets/sky-clouds/anvil-0.avif', import.meta.url).href],
        [510, 250, new URL('../assets/sky-clouds/anvil-1.avif', import.meta.url).href],
        [534, 250, new URL('../assets/sky-clouds/anvil-2.avif', import.meta.url).href]
    ],
    fractus: [
        [603, 250, new URL('../assets/sky-clouds/fractus-0.avif', import.meta.url).href],
        [602, 250, new URL('../assets/sky-clouds/fractus-1.avif', import.meta.url).href],
        [600, 250, new URL('../assets/sky-clouds/fractus-2.avif', import.meta.url).href],
        [601, 250, new URL('../assets/sky-clouds/fractus-3.avif', import.meta.url).href]
    ],
    wisp: [
        [640, 178, new URL('../assets/sky-clouds/wisp-0.avif', import.meta.url).href],
        [640, 214, new URL('../assets/sky-clouds/wisp-1.avif', import.meta.url).href],
        [640, 160, new URL('../assets/sky-clouds/wisp-2.avif', import.meta.url).href],
        [640, 188, new URL('../assets/sky-clouds/wisp-3.avif', import.meta.url).href]
    ]
};
