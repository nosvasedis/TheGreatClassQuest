import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { absentIdsOn } from '../features/attendancePending.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Training Grounds bonus passes by heroes marked absent today', () => {
    const today = '04-12-2026';
    const away = absentIdsOn([
        { studentId: 'morena', classId: 'c1', date: today },
        { studentId: 'alex', classId: 'c1', date: today, status: 'absent' },
        { studentId: 'eleni', classId: 'c1', date: '03-12-2026' }
    ], today);
    assert.deepEqual([...away].sort(), ['alex', 'morena']);

    const src = read('../db/actions/trainingBonus.js');
    assert.match(src, /export function trainingBonusRoll\(classId\)/);
    assert.match(src, /absentIdsOn\(state\.get\('allAttendanceRecords'\)/);
    assert.match(src, /const \{ here: studentsInClass \} = trainingBonusRoll\(classId\);/, 'only heroes here today are paid');
    assert.match(src, /HEROES_PER_WRITE = 5/, 'five heroes per write, inside the rules lookup limit');
    const card = read('../ui/modals/trainingMilestone.js');
    assert.match(card, /actions\.trainingBonusRoll\(classId\)/, 'the card counts only heroes here');
    assert.doesNotMatch(card, /awayNames|Away today/, 'absent heroes are never named on the card');
});
