'use strict';

// Lesson changes the family should see on its two-week calendar: a lesson that didn't happen
// and its make-up.
// Only dates and times: never a reason note or anything naming other children.
function familyLessonChangesFrom(overrides = [], now = new Date()) {
  const dmyToIso = (value) => {
    const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(value || ''));
    return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
  };
  const dayIso = (offset) => {
    const d = new Date(now.getTime() + offset * 86400000);
    return d.toISOString().slice(0, 10);
  };
  const from = dayIso(-7);
  const to = dayIso(28);
  const cancelled = new Set(overrides.filter((o) => o.type === 'cancelled').map((o) => o.date));
  const out = [];
  overrides.forEach((o) => {
    const iso = dmyToIso(o.date);
    if (!iso || iso < from || iso > to) return;
    if (o.type === 'cancelled') {
      const makeup = overrides.find((m) => m.type === 'one-time' && m.makeupFor === o.date);
      out.push({ date: iso, kind: 'cancelled', reason: ['teacher', 'class', 'school'].includes(o.reason) ? o.reason : '', makeupDate: dmyToIso(makeup?.date) });
    } else if (o.type === 'one-time' && !cancelled.has(o.date)) {
      const makeup = o.makeupFor && cancelled.has(o.makeupFor);
      out.push({ date: iso, kind: makeup ? 'makeup' : 'extra', makeupFor: makeup ? dmyToIso(o.makeupFor) : '', timeStart: String(o.timeStart || '').slice(0, 5) });
    }
  });
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20);
}

module.exports = { familyLessonChangesFrom };
