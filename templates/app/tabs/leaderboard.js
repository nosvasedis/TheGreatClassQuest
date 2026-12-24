// templates/app/tabs/leaderboard.js

import { questHeaderHtml, questSwitchHtml } from '../../../ui/tabs/questHeader.mjs';

// The crown on the Hero's Challenge board: five points, three jewels.
const HERO_CROWN = '<svg viewBox="0 0 64 44" focusable="false"><path class="qh-crown__band" d="M8 35h48v5a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z"/><path class="qh-crown__gold" d="M8 34 3 12l14 9L32 3l15 18 14-9-5 22z"/><path class="qh-crown__lit" d="M8 34 3 12l14 9L32 3v31z"/><g class="qh-crown__gems"><circle cx="3.6" cy="11" r="3.2"/><circle cx="32" cy="4" r="3.6"/><circle cx="60.4" cy="11" r="3.2"/><circle cx="32" cy="26" r="4"/></g></svg>';

// Hanging under the board: how to rank, and the class's two halls.
const heroDeckHtml = `
            <div id="student-view-switcher" class="qh-deck__switches">
                ${questSwitchHtml('Who to rank', [{ id: 'view-by-class', icon: 'fa-users', label: 'By Class' }, { id: 'view-by-league', icon: 'fa-globe', label: 'Global', more: 'Rank' }])}
                ${questSwitchHtml('Which stars count', [{ id: 'metric-monthly', icon: 'fa-star', label: 'Monthly', more: 'Stars' }, { id: 'metric-total', icon: 'fa-infinity', label: 'Total', more: 'Stars' }])}
            </div>
            <nav class="hc-halls" aria-label="Class halls">
                <button type="button" id="open-prodigy-btn" class="hc-hall hc-hall--prodigy" title="A crown for every month" disabled><i class="fas fa-crown" aria-hidden="true"></i><span>Hall of Prodigies</span></button>
                <button type="button" id="open-trophy-room-btn" class="hc-hall hc-hall--satchel" title="Every hero's relics and treasures" disabled><i class="fas fa-bag-shopping" aria-hidden="true"></i><span>Satchels</span></button>
            </nav>`;

export const leaderboardTabHTML = `
            <div id="class-leaderboard-tab" class="app-tab hidden">
                <div class="max-w-7xl mx-auto">
                    <!-- Title, month, league and past races on one board (ui/tabs/questHeader.mjs) -->
                    ${questHeaderHtml({
                        theme: 'road',
                        title: 'Team Quest',
                        kicker: 'Leagues · Races · Glory',
                        month: { id: 'current-month-quest-title', nameId: 'quest-month-name', label: "This month's race" },
                        league: { pickerId: 'leaderboard-league-picker-btn', matchId: 'leaderboard-league-match-btn' },
                        archive: { id: 'class-history-btn', label: 'Past races', title: 'Past months' }
                    })}

                    <div class="px-4 md:px-12">
                        <div id="class-leaderboard-list" class="space-y-4"></div>
                    </div>
                </div>
            </div>

            <div id="student-leaderboard-tab" class="app-tab hidden">
                <div class="max-w-7xl mx-auto">
                    <!-- Title, month, league, switches and halls on one board (ui/tabs/questHeader.mjs) -->
                    ${questHeaderHtml({
                        theme: 'crown',
                        title: "Hero's Challenge",
                        kicker: 'Ranks · Titles · Legends',
                        crest: HERO_CROWN,
                        month: { id: 'current-month-hero-title', nameId: 'hero-month-name', label: "This month's challenge" },
                        league: { pickerId: 'student-leaderboard-league-picker-btn', matchId: 'student-leaderboard-league-match-btn' },
                        archive: { id: 'student-history-btn', label: 'Past months', title: 'Past months' },
                        deck: heroDeckHtml
                    })}
                </div>

                <div class="hcs-board">
                    <div id="student-leaderboard-list" class="hcs-list"></div>
                </div>
            </div>
`;
