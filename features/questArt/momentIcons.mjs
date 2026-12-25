/**
 * The small signs on the buttons and cards of a class's big moments (the arrival cards, the Road
 * story, the Portal story): drawn here in the colour of their words, with a paler second tone for
 * depth. Decoration only: every button also says its name. Pure.
 */
const icon = (body) => `<svg class="mi" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, width = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const soft = (d) => `<path d="${d}" fill="currentColor" opacity=".28"/>`;
const full = (d) => `<path d="${d}" fill="currentColor"/>`;

export const MOMENT_ICONS = Object.freeze({
    play: icon(full('M7.6 4.9Q7.600 3 9.300 3.900L20 10.500Q21.500 12 20 13.500L9.300 20.100Q7.600 21 7.600 19.100Z')),
    again: icon(line('M19.300 12A7.300 7.300 0 1 1 16.800 6.500') + full('M17.900 2.600L18.500 8.700L12.900 6.700Z')),
    /** The folded map with the road on it. */
    map: icon(soft('M9 4.500L15 7V19.500L9 17Z') + line('M3.500 6.500L9 4.500L15 7L20.500 5V17.500L15 19.500L9 17L3.500 19Z', 2) + line('M6 14.500Q8 11.500 11 12.500T17.500 9.500', 1.9)),
    /** The Map Journal: a book with a star on its cover. */
    journal: icon(soft('M6.500 3.500H18.500V20.500H6.500Z') + line('M8 3.500H18.500V20.500H8Q5.500 20.500 5.500 18V6Q5.500 3.500 8 3.500ZM5.500 18Q5.500 15.800 8 15.800H18.500', 2) + full('M12.400 5.900L13.500 8.200L16 8.500L14.200 10.200L14.600 12.700L12.400 11.500L10.200 12.700L10.600 10.200L8.800 8.500L11.300 8.200Z')),
    /** The great stone gate. */
    gate: icon(soft('M7.500 20V11.500A4.500 4.500 0 0 1 16.500 11.500V20Z') + line('M4 20.500H20M5.500 20V11A6.500 6.500 0 0 1 18.500 11V20', 2.200) + full('M12 9.200L13.100 12.200L16 13.300L13.100 14.400L12 17.400L10.900 14.400L8 13.300L10.900 12.200Z')),
    rune: icon(soft('M12 3L19 9.500L12 21Z') + line('M12 3L19 9.500L12 21L5 9.500ZM5 9.500H19M12 3L9.300 9.500L12 21L14.700 9.500Z', 1.900)),
    onward: icon(line('M4.500 12H18.500M12.700 5.700L19 12L12.700 18.300', 2.900)),
    skip: icon(full('M4 6.200Q4 5 5.100 5.700L12 10.700Q13 12 12 13.300L5.100 18.300Q4 19 4 17.800Z') + full('M12.500 6.200Q12.500 5 13.600 5.700L20.500 10.700Q21.500 12 20.500 13.300L13.600 18.300Q12.500 19 12.500 17.800Z')),
    close: icon(line('M6.500 6.500L17.500 17.500M17.500 6.500L6.500 17.500', 2.900)),
    star: icon(full('M12 2.800L14.800 8.700L21.200 9.500L16.500 13.900L17.700 20.300L12 17.200L6.300 20.300L7.500 13.900L2.800 9.500L9.200 8.700Z')),
    together: icon(soft('M2.500 19.500Q2.500 13.500 7 13.500T11.500 19.500Z') + soft('M12.500 19.500Q12.500 13.500 17 13.500T21.500 19.500Z') + full('M7 6.200A2.900 2.900 0 1 1 6.990 6.200ZM17 6.200A2.900 2.900 0 1 1 16.990 6.200Z') + full('M6.500 21Q6.500 14.500 12 14.500T17.500 21Z') + full('M12 6.500A3.500 3.500 0 1 1 11.990 6.500Z'))
});
