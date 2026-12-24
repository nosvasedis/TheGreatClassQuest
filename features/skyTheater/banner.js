// features/skyTheater/banner.js — the words the little plane tows. Pure.
import { occasionSuffix } from '../classRosterCore.mjs';

export const CHEERS = ['QUEST ON!', 'YOU GOT THIS!', 'BRAVE HEROES!', 'KEEP SHINING!', 'BE KIND, BE BRAVE!', 'ONWARD, HEROES!'];

const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const firstName = (s) => tidy(s).split(' ')[0];
const listed = (names) => (names.length > 2 ? `${names.slice(0, 2).join(', ')} & MORE` : names.join(' & '));

/** Who in the class in view celebrates today. */
export function celebrating({ classId = null, students = [], date = new Date() } = {}) {
    if (!classId) return { birthdays: [], namedays: [] };
    const suffix = occasionSuffix(date);
    const on = (key) => students
        .filter((s) => s?.classId === classId && s.enrollmentStatus !== 'inactive' && typeof s[key] === 'string' && s[key].endsWith(suffix))
        .map((s) => firstName(s.name)).filter(Boolean);
    return { birthdays: on('birthday'), namedays: on('nameday') };
}

export function bannerText({ className = '', birthdays = [], namedays = [], date = new Date(), rng = Math.random } = {}) {
    const say = (t) => t.toLocaleUpperCase('en');
    if (birthdays.length) return say(`Happy birthday, ${listed(birthdays)}!`);
    if (namedays.length) return say(`Happy name day, ${listed(namedays)}!`);
    const m = date.getMonth(); const d = date.getDate();
    if (m === 11 && d >= 15) return 'HAPPY HOLIDAYS!';
    if (m === 0 && d <= 12) return 'HAPPY NEW YEAR!';
    const name = tidy(className);
    if (name && name.length <= 22 && rng() < 0.5) return say(`Go, ${name}!`);
    return CHEERS[Math.min(CHEERS.length - 1, Math.floor(rng() * CHEERS.length))];
}
