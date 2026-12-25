// templates/app/tabs/leaderboard.js

import { headerCharm, questHeaderHtml, questSwitchHtml } from '../../../ui/tabs/questHeader.mjs';

// Hanging under the board: how to rank, and the class's two halls.
const heroDeckHtml = `
            <div id="student-view-switcher" class="qh-deck__switches">
                ${questSwitchHtml('Who to rank', [{ id: 'view-by-class', icon: 'faces', label: 'By Class' }, { id: 'view-by-league', icon: 'flags', label: 'Global', more: 'Rank' }])}
                ${questSwitchHtml('Which stars count', [{ id: 'metric-monthly', icon: 'star', label: 'Monthly', more: 'Stars' }, { id: 'metric-total', icon: 'jewels', label: 'Total', more: 'Stars' }])}
            </div>
            <nav class="hc-halls" aria-label="Class halls">
                <button type="button" id="open-prodigy-btn" class="hc-hall qh-hung hc-hall--prodigy" title="A crown for every month" disabled>${headerCharm('crown')}<span>Hall of Prodigies</span></button>
                <button type="button" id="open-trophy-room-btn" class="hc-hall qh-hung hc-hall--satchel" title="Every hero's relics and treasures" disabled>${headerCharm('chest')}<span>Satchels</span></button>
            </nav>`;

export const leaderboardTabHTML = `
            <div id="class-leaderboard-tab" class="app-tab hidden">
                <div class="max-w-7xl mx-auto">
                    <!-- Title, month, league and past races on one silk valance (ui/tabs/questHeader.mjs) -->
                    ${questHeaderHtml({
                        theme: 'road',
                        tab: 'class-leaderboard-tab',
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
                    <!-- Title, month, league, switches and halls on one silk valance (ui/tabs/questHeader.mjs) -->
                    ${questHeaderHtml({
                        theme: 'crown',
                        tab: 'student-leaderboard-tab',
                        title: "Hero's Challenge",
                        kicker: 'Ranks · Titles · Legends',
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
