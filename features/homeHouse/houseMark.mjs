// features/homeHouse/houseMark.mjs: the class's house in Home's page. Only the empty place and who it is for are part
// of the markup; what is seen there is built and moved by features/homeHouse/house.js and stays through every refresh. Pure.
import { escapeHtml as esc } from '../../utils/html.mjs';
import { VILLAGE_MAP } from '../homeVillageMap.mjs';
import { placeLessons } from '../homeVillage.mjs';
import { doorOf, houseOf, roomOf } from './rooms.mjs';

const teacherOf = (c) => c?.createdBy?.uid || c?.teacherId || '';

/** Which house, door and room a class has: { classId, room, flip, door, house }. `rows` = today's lessons of the whole school. */
export function homeOf(cls, classes = [], rows = []) {
    const teacher = teacherOf(cls); const own = classes.filter((c) => teacherOf(c) === teacher).map((c) => c.id).sort();
    const signs = new Map(placeLessons(rows).placed.map((p) => [p.row.cls.id, p.house]));
    // The second class of a teacher has the same room the other way round.
    return { classId: cls.id, room: roomOf(teacher || cls.id, classes.map(teacherOf)), flip: own.indexOf(cls.id) % 2 === 1, door: doorOf(cls.id), house: houseOf(cls.id, signs, VILLAGE_MAP.wide.length) };
}

/** The place of the house in the scene; without a class it is empty. */
export const housePlaceHtml = (home = null) => `<div class="hh" data-morph-key="house" data-hh-class="${esc(home?.classId || '')}"${home ? ` data-hh-room="${home.room}" data-hh-flip="${home.flip ? 1 : 0}" data-hh-door="${home.door}" data-hh-house="${home.house}"` : ''}></div>`;
/** The room's floor under the cards, down to the page's end. */
export const houseGroundHtml = () => '<div class="hh-ground" data-morph-key="hh-ground" aria-hidden="true"></div>';

/** For domMorph's `keep`: both places look after themselves, only who lives there is brought up to date. */
export function keepHouse(from, to) {
    if (from.classList.contains('hh-ground') && to.classList.contains('hh-ground')) return true;
    if (!from.classList.contains('hh') || !to.classList.contains('hh')) return false;
    Object.keys(from.dataset).forEach((k) => { if (!(k in to.dataset)) delete from.dataset[k]; }); Object.assign(from.dataset, to.dataset); return true;
}
/** On the page while the class is at home, or when its house cannot be shown (then the class stands on the green). */
export const HOUSE_SCRIPT_CLASSES = ['is-hh-inside', 'is-hh-none'];
