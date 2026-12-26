import { teacherFaceHtml, teacherPortraitOf } from '../teacherHero/teacherFace.mjs';
import * as state from '../../state.js';
import {
    getLastLessonDate,
    getNextLessonDate,
    parseDDMMYYYY
} from '../../utils.js';
import { getGuildBadgeHtml, getGuildHouseDisplay } from '../guilds.js';
import { canUseFeature } from '../../utils/subscription.js';
import { escapeHtml, formatFlexibleDate } from '../roles/shared.js';
import { renderGradesBoard } from './gradesBoard.js';
import { formatClassSchedule, getStudentScoreMap, renderOfficeAvatar } from './helpers.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { powerIconHtml } from '../../ui/powerIcons.mjs';
import { navIconSvg } from '../../ui/navIcons.mjs';
import { classEmblem, emptyNote, glyph, leagueTag, officeObject } from './parts.js';

const PULSE_TABS = [
    { key: 'overview', label: 'Overview', object: 'desk', hint: 'The class at a glance' },
    { key: 'stars', label: 'Award Stars', nav: 'award-stars-tab', hint: 'Stars by virtue' },
    { key: 'team', label: 'Team Quest', nav: 'class-leaderboard-tab', hint: 'The league race' },
    { key: 'challenge', label: "Hero's Challenge", nav: 'student-leaderboard-tab', hint: 'Top heroes' },
    { key: 'market', label: 'Mystic Market', nav: 'shop-tab', hint: 'Gold purses' },
    { key: 'guilds', label: 'Guild Hall', nav: 'guilds-tab', hint: 'Guild houses' },
    { key: 'log', label: 'Adventure Log', nav: 'adventure-log-tab', hint: 'Class diary' },
    { key: 'calendar', label: 'Quest Calendar', nav: 'calendar-tab', hint: 'Lessons and breaks' },
    { key: 'attendance', label: 'Attendance', object: 'person', hint: 'Absences' },
    { key: 'grades', label: 'Grades', nav: 'scholars-scroll-tab', hint: 'Tests and homework' }
];

const VIRTUES = [
    { key: 'teamwork', label: 'Teamwork' },
    { key: 'creativity', label: 'Creativity' },
    { key: 'respect', label: 'Respect' },
    { key: 'focus', label: 'Focus' }
];

function classStudents(classId) {
    return (state.get('allStudents') || [])
        .filter((student) => student.classId === classId && student.enrollmentStatus !== 'inactive')
        .slice()
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

function formatLessonLabel(dateKey) {
    if (!dateKey) return 'Not set';
    const parsed = parseDDMMYYYY(dateKey) || (typeof dateKey === 'string' && dateKey.includes('-') ? new Date(`${dateKey}T12:00:00`) : null);
    if (!parsed || Number.isNaN(parsed.getTime())) return formatFlexibleDate(dateKey);
    return parsed.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function nextAndLast(classId) {
    const classes = state.get('allSchoolClasses') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    return {
        next: getNextLessonDate(classId, classes, overrides, holidays, {}),
        last: getLastLessonDate(classId, classes, overrides, holidays, {})
    };
}

function scoreFor(studentId) {
    return getStudentScoreMap().get(studentId) || {};
}

function classStarTotals(students) {
    return students.reduce((acc, student) => {
        const score = scoreFor(student.id);
        acc.monthly += Number(score.monthlyStars || 0);
        acc.total += Number(score.totalStars || 0);
        acc.gold += getLiveYearGoldFromAppState(score, state);
        return acc;
    }, { monthly: 0, total: 0, gold: 0 });
}

function latestAssignment(classId) {
    return (state.get('allQuestAssignments') || [])
        .filter((item) => item.classId === classId)
        .slice()
        .sort((a, b) => {
            const aMs = a.createdAt?.toMillis?.() || 0;
            const bMs = b.createdAt?.toMillis?.() || 0;
            return bMs - aMs;
        })[0] || null;
}

function latestLog(classId) {
    return (state.get('allAdventureLogs') || [])
        .filter((item) => item.classId === classId)
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0] || null;
}

function attendanceForClass(classId, students) {
    const ids = new Set(students.map((student) => student.id));
    return (state.get('allAttendanceRecords') || []).filter((item) => (
        item.classId === classId || ids.has(item.studentId)
    ));
}

const round1 = (value) => Math.round(Number(value || 0) * 10) / 10;

function renderPulseStat(label, value, object, note = '', power = '') {
    return `<div class="so-stat">${power ? powerIconHtml(power) : officeObject(object)}<span><small>${escapeHtml(label)}</small><strong>${value}</strong>${note ? `<em>${escapeHtml(note)}</em>` : ''}</span></div>`;
}

function renderEmpty(object, text) {
    return emptyNote({ object, title: text });
}

function renderSection(title, content, aside = '') {
    return `<section class="so-part"><header class="so-part__head"><h4>${escapeHtml(title)}</h4>${aside}</header>${content}</section>`;
}

function renderMeter(value, max, tone) {
    const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
    return `<span class="so-meter so-meter--${tone}" aria-hidden="true"><span style="width:${value > 0 ? pct : 0}%"></span></span>`;
}

function renderOverview(classData, students) {
    const totals = classStarTotals(students);
    const lessons = nextAndLast(classData.id);
    const assignment = latestAssignment(classData.id);
    const log = latestLog(classData.id);
    const absences = attendanceForClass(classData.id, students);
    const maxMonthly = Math.max(0, ...students.map((student) => Number(scoreFor(student.id).monthlyStars || 0)));
    return `
        <div class="so-stats">
            ${renderPulseStat('Heroes', students.length, 'family')}
            ${renderPulseStat('Stars this month', round1(totals.monthly), 'star')}
            ${renderPulseStat('Gold', Math.round(totals.gold), 'coin')}
            ${renderPulseStat('Absences', absences.length, 'hourglass', 'Last 30 days')}
        </div>
        <div class="so-trio">
            <article>${officeObject('calendar')}<span><small>Next lesson</small><strong>${escapeHtml(formatLessonLabel(lessons.next))}</strong><em>Last: ${escapeHtml(formatLessonLabel(lessons.last))}</em></span></article>
            <article>${officeObject('pencil')}<span><small>Quest Assignment</small><strong>${escapeHtml(assignment?.text || assignment?.testData?.title || 'None yet')}</strong></span></article>
            <article>${officeObject('book')}<span><small>Adventure Log</small><strong>${escapeHtml(log?.title || log?.diary?.title || (log ? formatFlexibleDate(log.date) : 'None yet'))}</strong></span></article>
        </div>
        ${renderSection('Heroes in this class', students.length ? `
            <div class="so-people">
                ${students.map((student) => {
                    const score = scoreFor(student.id);
                    const monthly = Number(score.monthlyStars || 0);
                    const house = getGuildHouseDisplay(student.guildId);
                    return `
                        <button type="button" class="so-person" data-secretary-card="${escapeHtml(student.id)}">${renderOfficeAvatar(student)}<span class="so-person__copy">
                                <strong>${escapeHtml(student.name)}</strong>
                                <small>${escapeHtml(house.assigned ? house.name : 'No guild yet')}</small>
                                <span class="so-person__stars">${officeObject('star')}${round1(monthly)} ${renderMeter(monthly, maxMonthly, 'gold')}</span></span>
                        </button>
                    `;
                }).join('')}
            </div>
        ` : renderEmpty('chair', 'No students seated in this class yet.'))}
    `;
}

function renderStars(classData, students) {
    const logs = (state.get('allAwardLogs') || []).filter((item) => item.classId === classData.id);
    const virtueTotals = Object.fromEntries(VIRTUES.map((virtue) => [virtue.key, 0]));
    for (const student of students) {
        const byReason = scoreFor(student.id).starsByReason || {};
        for (const virtue of VIRTUES) {
            virtueTotals[virtue.key] += Number(byReason[virtue.key] || 0);
        }
    }
    const maxMonthly = Math.max(0, ...students.map((student) => Number(scoreFor(student.id).monthlyStars || 0)));
    return `
        <div class="so-stats">
            ${VIRTUES.map((virtue) => renderPulseStat(virtue.label, round1(virtueTotals[virtue.key]), 'star', '', virtue.key)).join('')}
        </div>
        ${renderSection('Stars per hero', students.length ? `
            <div class="so-lines">
                ${students.map((student) => {
                    const score = scoreFor(student.id);
                    const byReason = score.starsByReason || {};
                    const monthly = Number(score.monthlyStars || 0);
                    return `
                        <article class="so-line">
                            ${renderOfficeAvatar(student)}
                            <div class="so-line__copy">
                                <strong>${escapeHtml(student.name)}</strong>
                                <span class="so-virtues">
                                    ${VIRTUES.map((virtue) => `<span title="${escapeHtml(virtue.label)}">${powerIconHtml(virtue.key)}${round1(byReason[virtue.key])}</span>`).join('')}
                                </span>
                            </div>
                            <div class="so-line__value">
                                <strong>${round1(monthly)}</strong>
                                <small>${round1(score.totalStars)} all year</small>
                                ${renderMeter(monthly, maxMonthly, 'gold')}
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
        ` : renderEmpty('star', 'No stars yet.'), `<span class="so-part__aside">${logs.length} award${logs.length === 1 ? '' : 's'} this month</span>`)}
    `;
}

function renderTeamQuest(classData, students) {
    const totals = classStarTotals(students);
    const peers = (state.get('allSchoolClasses') || [])
        .filter((item) => item.status !== 'archived' && item.questLevel === classData.questLevel)
        .map((item) => {
            const roster = classStudents(item.id);
            return { id: item.id, name: item.name, logo: item.logo, monthly: classStarTotals(roster).monthly };
        })
        .sort((a, b) => b.monthly - a.monthly);
    const rank = peers.findIndex((item) => item.id === classData.id) + 1;
    const events = (state.get('allQuestEvents') || []).filter((item) => item.classId === classData.id);
    const leader = peers[0]?.monthly || 0;
    return `
        <div class="so-stats">
            ${renderPulseStat('Monthly stars', round1(totals.monthly), 'star')}
            ${renderPulseStat('League place', rank ? `${rank}<small> of ${peers.length}</small>` : '—', 'scroll')}
            ${renderPulseStat('Quest Events', events.length, 'gem')}
        </div>
        ${renderSection(`${classData.questLevel ? `${classData.questLevel} league` : 'League'} race this month`, peers.length ? `
            <ol class="so-race">
                ${peers.map((item, index) => `
                    <li class="so-race__lane${item.id === classData.id ? ' is-self' : ''}">
                        <span class="so-place so-place--${index < 3 ? index + 1 : 'n'}">${index + 1}</span>
                        ${classEmblem(item)}
                        <span class="so-race__name">${escapeHtml(item.name)}</span>
                        <span class="so-race__track">${renderMeter(item.monthly, leader, item.id === classData.id ? 'blue' : 'green')}</span>
                        <strong>${round1(item.monthly)}</strong>
                    </li>
                `).join('')}
            </ol>
        ` : renderEmpty('star', 'No league peers yet.'))}
    `;
}

function renderChallenge(students) {
    const ranked = students
        .map((student) => ({ student, monthly: Number(scoreFor(student.id).monthlyStars || 0), total: Number(scoreFor(student.id).totalStars || 0) }))
        .sort((a, b) => b.monthly - a.monthly || b.total - a.total || a.student.name.localeCompare(b.student.name));
    if (!ranked.length) return renderEmpty('cap', 'No heroes to rank yet.');
    const podium = ranked.slice(0, 3);
    const order = [podium[1], podium[0], podium[2]].filter(Boolean);
    return `
        <div class="so-podium">
            ${order.map((row) => {
                const place = ranked.indexOf(row) + 1;
                return `
                    <div class="so-podium__spot so-podium__spot--${place}">
                        ${place === 1 ? officeObject('star', 'so-podium__crown') : ''}
                        ${renderOfficeAvatar(row.student, { size: 'lg' })}
                        <strong>${escapeHtml(row.student.name)}</strong>
                        <small>${round1(row.monthly)} stars</small>
                        <span class="so-podium__step font-title">${place}</span>
                    </div>
                `;
            }).join('')}
        </div>
        ${ranked.length > 3 ? renderSection('Everyone else', `
            <div class="so-lines">
                ${ranked.slice(3).map((row, index) => `
                    <article class="so-line">
                        <span class="so-place so-place--n">${index + 4}</span>
                        ${renderOfficeAvatar(row.student)}
                        <div class="so-line__copy"><strong>${escapeHtml(row.student.name)}</strong><small>${round1(row.total)} stars all year</small></div>
                        <div class="so-line__value"><strong>${round1(row.monthly)}</strong><small>this month</small></div>
                    </article>
                `).join('')}
            </div>
        `) : ''}
        <p class="so-hint">Ranked by stars this month, then all year. Spending Gold never lowers a place.</p>
    `;
}

function renderMarket(students) {
    const ranked = students
        .map((student) => ({ student, gold: getLiveYearGoldFromAppState(scoreFor(student.id), state) }))
        .sort((a, b) => b.gold - a.gold);
    const total = ranked.reduce((sum, row) => sum + row.gold, 0);
    const richest = ranked[0]?.gold || 0;
    return `
        <div class="so-stats">
            ${renderPulseStat('Class gold', Math.round(total), 'coin')}
            ${renderPulseStat('Average purse', ranked.length ? Math.round(total / ranked.length) : 0, 'coin')}
        </div>
        ${renderSection('Purses', ranked.length ? `
            <div class="so-lines">
                ${ranked.map((row) => `
                    <article class="so-line">
                        ${renderOfficeAvatar(row.student)}
                        <div class="so-line__copy"><strong>${escapeHtml(row.student.name)}</strong>${renderMeter(row.gold, richest, 'gold')}</div>
                        <div class="so-line__value so-line__value--gold"><strong>${Math.round(row.gold)}</strong><small>Gold</small></div>
                    </article>
                `).join('')}
            </div>
        ` : renderEmpty('coin', 'No gold recorded yet.'))}
    `;
}

function renderGuilds(students) {
    const groups = new Map();
    for (const student of students) {
        const key = student.guildId || 'unassigned';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(student);
    }
    if (!groups.size) return renderEmpty('seal', 'No guild houses in this class yet.');
    return `
        <div class="so-guilds">
            ${[...groups.entries()].map(([guildId, members]) => {
                const house = getGuildHouseDisplay(guildId);
                return `
                    <article class="so-guild">
                        <header class="so-guild__head">
                            ${getGuildBadgeHtml(guildId, 'w-12 h-12') || '<span class="so-guild__empty" aria-hidden="true">🛡️</span>'}
                            <div>
                                <strong>${escapeHtml(house.label)}</strong>
                                <small>${members.length} ${members.length === 1 ? 'hero' : 'heroes'}</small>
                            </div>
                        </header>
                        <ul class="so-guild__members">
                            ${members.map((student) => `<li>${renderOfficeAvatar(student)}<span>${escapeHtml(student.name)}</span></li>`).join('')}
                        </ul>
                    </article>
                `;
            }).join('')}
        </div>
    `;
}

function renderLog(classData) {
    const logs = (state.get('allAdventureLogs') || [])
        .filter((item) => item.classId === classData.id)
        .slice()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    if (!logs.length) return renderEmpty('book', 'No Adventure Log entries in the last 30 days.');
    return `
        <div class="so-journal">
            ${logs.map((log) => `
                <article class="so-entry">
                    ${log.imageUrl ? `<img src="${escapeHtml(log.imageUrl)}" alt="" class="so-entry__art" loading="lazy">` : `<span class="so-entry__art so-entry__art--blank" aria-hidden="true">${officeObject('book')}</span>`}
                    <div class="so-entry__copy">
                        <p class="so-entry__date">${escapeHtml(formatFlexibleDate(log.date))}</p>
                        <strong>${escapeHtml(log.title || log.diary?.title || 'Adventure Log')}</strong>
                        <p>${escapeHtml(log.entry || log.diary?.entry || '')}</p>
                        <span class="so-entry__hero">${officeObject('star')} Hero of the Day: ${escapeHtml(log.hero || log.heroOfTheDay || 'The class')}</span>
                    </div>
                </article>
            `).join('')}
        </div>
    `;
}

function renderDateLeaf(dateKey, label, tone) {
    const text = formatLessonLabel(dateKey);
    const parts = text === 'Not set' ? null : text.split(' ');
    return `
        <article class="so-leaf so-leaf--${tone}">
            <span class="so-leaf__page" aria-hidden="true">
                <span class="so-leaf__month">${escapeHtml(parts ? parts[2] || '' : '—')}</span>
                <span class="so-leaf__day font-title">${escapeHtml(parts ? parts[1] || '' : '?')}</span>
            </span>
            <div><small>${escapeHtml(label)}</small><strong>${escapeHtml(text)}</strong></div>
        </article>
    `;
}

function renderCalendar(classData) {
    const lessons = nextAndLast(classData.id);
    const todayIso = new Date().toLocaleDateString('en-CA');
    const holidays = (state.get('schoolHolidayRanges') || []).filter((range) => String(range.end || '') >= todayIso).slice(0, 6);
    return `
        <div class="so-when">${officeObject('hourglass')}${escapeHtml(formatClassSchedule(classData))}</div>
        <div class="so-leaves">
            ${renderDateLeaf(lessons.next, 'Next lesson', 'sky')}
            ${renderDateLeaf(lessons.last, 'Last lesson', 'violet')}
        </div>
        ${renderSection('Coming breaks and holidays', holidays.length ? `
            <div class="so-breaks">
                ${holidays.map((range) => `
                    <article class="so-break">
                        <strong>${range.icon ? `${escapeHtml(range.icon)} ` : ''}${escapeHtml(range.name || 'Holiday')}</strong>
                        <small>${escapeHtml(formatFlexibleDate(range.start || range.startDate))} – ${escapeHtml(formatFlexibleDate(range.end || range.endDate))}</small>
                    </article>
                `).join('')}
            </div>
        ` : renderEmpty('weather', 'No more breaks on the school calendar this year.'))}
    `;
}

function renderAttendance(classData, students) {
    const records = attendanceForClass(classData.id, students);
    const byStudent = new Map();
    for (const record of records) {
        byStudent.set(record.studentId, (byStudent.get(record.studentId) || 0) + 1);
    }
    const perfect = students.filter((student) => !byStudent.get(student.id)).length;
    return `
        <div class="so-stats">
            ${renderPulseStat('Absences', records.length, 'hourglass', 'Last 30 days')}
            ${renderPulseStat('Never missed', `${perfect}<small> of ${students.length}</small>`, 'tick')}
        </div>
        ${renderSection('Each hero', students.length ? `
            <div class="so-people">
                ${students.map((student) => {
                    const absences = byStudent.get(student.id) || 0;
                    return `
                        <button type="button" class="so-person" data-secretary-card="${escapeHtml(student.id)}">${renderOfficeAvatar(student)}<span class="so-person__copy">
                                <strong>${escapeHtml(student.name)}</strong>
                                <span class="so-person__away${absences ? ' has-any' : ''}">${absences ? `${absences} ${absences === 1 ? 'absence' : 'absences'}` : `${glyph('check')} Always here`}</span></span>
                        </button>
                    `;
                }).join('')}
            </div>
        ` : renderEmpty('person', 'No roster to show.'))}
        <p class="so-hint">Only absences are stored, so a day without one means the hero was there.</p>
    `;
}

function renderPulseBody(classData, students, subTab) {
    if (subTab === 'stars') return renderStars(classData, students);
    if (subTab === 'team') return renderTeamQuest(classData, students);
    if (subTab === 'challenge') return renderChallenge(students);
    if (subTab === 'market') return renderMarket(students);
    if (subTab === 'guilds') return renderGuilds(students);
    if (subTab === 'log') return renderLog(classData);
    if (subTab === 'calendar') return renderCalendar(classData);
    if (subTab === 'attendance') return renderAttendance(classData, students);
    if (subTab === 'grades') return renderGradesBoard({ classId: classData.id });
    return renderOverview(classData, students);
}

function renderPulseNav(activeKey) {
    return `
        <nav class="so-views" role="tablist" aria-label="Class views">
            ${PULSE_TABS.map((tab) => `
                <button type="button" class="so-view${tab.key === activeKey ? ' is-active' : ''}" data-secretary-class-pulse="${tab.key}" role="tab" aria-selected="${tab.key === activeKey}">
                    ${tab.nav ? navIconSvg(tab.nav) : officeObject(tab.object)}<span>${escapeHtml(tab.label)}</span>
                </button>`).join('')}
        </nav>`;
}

export function renderClassCockpit(classData) {
    const students = classStudents(classData.id);
    const view = state.get('secretaryView') || {};
    const active = PULSE_TABS.find((tab) => tab.key === view.classPulseSubTab) || PULSE_TABS[0];

    return `
        <header class="so-head so-head--class">
            <button type="button" class="so-back" data-secretary-class-back>${glyph('back')} All classes</button>
            ${classEmblem(classData)}
            <div class="so-head__copy">
                <h2 class="so-head__title">${escapeHtml(classData.name)}</h2>
                <p class="so-head__line">${teacherFaceHtml(teacherPortraitOf(classData), 'so-teacher')}${escapeHtml(classData.createdBy?.name || 'Teacher')} · ${escapeHtml(formatClassSchedule(classData))} · ${students.length} ${students.length === 1 ? 'hero' : 'heroes'} ${leagueTag(classData.questLevel)}</p>
            </div>
            ${canUseFeature('secretaryAccess') ? `
                <div class="so-head__actions">
                    <button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-open-class-desk="${escapeHtml(classData.id)}">${officeObject('pencil')}Edit class</button>
                </div>` : ''}
        </header>
        <div class="so-look">
            ${renderPulseNav(active.key)}
            <section class="so-sheet so-look__page" data-secretary-file="${active.key}">
                <h3 class="so-h3">${escapeHtml(active.label)}<small>${escapeHtml(active.hint)}</small></h3>
                ${renderPulseBody(classData, students, active.key)}
            </section>
        </div>`;
}
