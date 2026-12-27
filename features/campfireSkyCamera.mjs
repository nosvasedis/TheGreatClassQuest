/**
 * Optical camera over the rest-state constellation band.
 * Looking up / zooming must scale that same 1000×260 map — never change the layout box.
 */

export const SKY_ZOOM_REST = 1;
export const SKY_ZOOM_LOOK = 1.28;
export const SKY_ZOOM_MIN = 1;
export const SKY_ZOOM_MAX = 4.6;

export function clampSkyZoom(z) {
    const n = Number(z);
    if (!Number.isFinite(n)) return SKY_ZOOM_LOOK;
    return Math.max(SKY_ZOOM_MIN, Math.min(SKY_ZOOM_MAX, +n.toFixed(3)));
}

export function zoomSky(current, delta) {
    return clampSkyZoom(Number(current) + Number(delta));
}

