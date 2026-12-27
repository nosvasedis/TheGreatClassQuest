// config/guide/adventurersGuide.js
// Content of the Adventurer's Guide (the (i) button in the header): the short answer to "what is
// this, and where is it?". The full handbook lives in docs/product; keep these lines consistent
// with it when a screen changes. tests/adventurers-guide.test.mjs checks every link and picture.
//
// Entry fields:
//   id, art (a name from ui/modals/guideArt.mjs), name, tier ('starter' | 'pro' | 'elite'),
//   feature (the plan flag that really opens it, for utils/subscription.js canUseFeature),
//   where (how to reach it), go ('tab:<tab-id>' | 'options:<section>'),
//   line (the whole idea in one breath), how (short steps or rules), why,
//   see (ids of related entries in the same audience), keys (extra search words, some in Greek).

export const GUIDE_AUDIENCES = ['teacher', 'class'];

const TEACHER_CHAPTERS = [
    {
        id: 'start', art: 'compass', title: 'Start here',
        intro: 'How a lesson runs, and where everything lives.',
        special: 'teacher-start'
    },
    {
        id: 'stars', art: 'star', title: 'Stars in the lesson',
        intro: 'Everything else in the Quest grows from these taps.',
        entries: [
            {
                id: 'award-stars', art: 'star', name: 'Award Stars', tier: 'starter',
                where: 'Award Stars tab', go: 'tab:award-stars-tab',
                line: 'See something good, tap the child, give a star.',
                how: [
                    'Every student is a cloud. Tap a virtue: Teamwork, Creativity, Respect or Focus.',
                    'Then choose Spark (1 star), Shine (2) or Supernova (3).',
                    'Changed your mind? The round Undo button in the cloud\'s corner takes it back.',
                    'Every star also pays 1 Gold.'
                ],
                why: 'One honest tap moves the map, the ranks, the guild and the purse. Keep Supernova rare so it still means something.',
                see: ['gold', 'team-quest', 'heros-boon'],
                keys: 'virtue gems spark shine supernova teamwork creativity respect focus clouds undo points αστέρια βαθμοί'
            },
            {
                id: 'welcome-back', art: 'raincloud', name: 'Absence and Welcome Back', tier: 'starter',
                where: 'Award Stars, the clouds', go: 'tab:award-stars-tab',
                line: 'Mark who is away, and greet them with stars when they return.',
                how: [
                    'The small corner button on a cloud marks a child absent. The cloud turns to rain.',
                    'Next lesson a welcome desk asks: Welcome back!, Present, or Away today.',
                    'Welcome back! gives 0.5 to 2 stars, more after a longer absence.',
                    'The child can still earn a virtue star in the same lesson.'
                ],
                why: 'Coming back is honoured first, then the child gets to play.',
                see: ['attendance', 'award-stars'],
                keys: 'absent present attendance grey rain cloud welcome desk returning απουσία απουσίες παρουσίες'
            },
            {
                id: 'special-days', art: 'cake', name: 'Birthdays and name days', tier: 'starter',
                where: 'Dates are set in the Adventurer\'s Passport', go: 'options:classes',
                line: 'On a child\'s own day, the first star brings a gift.',
                how: [
                    'Set Birthday and Name day once, on the student\'s Passport.',
                    'Find from name fills the name day from the Greek calendar. Moving feasts follow Easter every year.',
                    'On the day, the first star adds +2.5 for a birthday or +1.5 for a name day.',
                    'Home and the projector announce it too.'
                ],
                see: ['passport', 'day-treasures'],
                keys: 'birthday nameday name day celebration bonus γενέθλια γιορτή ονομαστική'
            },
            {
                id: 'heros-boon', art: 'heart', name: "Hero's Boon", tier: 'starter',
                where: 'The heart on each cloud', go: 'tab:award-stars-tab',
                line: 'A classmate spends 15 Gold to lift someone by half a star.',
                how: [
                    'A glowing pink heart means this child can receive one: the bottom three this month, or a tie.',
                    'Up to 4 boons per class per day.',
                    'Never to yourself, and never to the same classmate twice in a row.',
                    'Kindness Locket makes the next 3 boons free. Compassion Token makes them free all month.'
                ],
                why: 'Generosity, with fair rules the whole class can see.',
                see: ['teacher-boon', 'market'],
                keys: 'peer gift heart generosity compassion token kindness locket δώρο καρδιά'
            },
            {
                id: 'teacher-boon', art: 'gift', name: 'Teacher Boon', tier: 'starter',
                where: 'Award Stars, in the last 7 days of the month', go: 'tab:award-stars-tab',
                line: 'Your own gift: 2 stars to one hero, once a month.',
                how: [
                    'A rose-gold seal appears above the clouds in the month\'s last week.',
                    'Pick one hero and a reason: Leadership, Kindness, Bravery and more, or your own words.',
                    'One hero per class per month.',
                    'It shows as a ribbon in the Ceremony of the Month.'
                ],
                why: 'It names the character the four virtues cannot quite capture.',
                see: ['heros-boon', 'ceremony'],
                keys: 'month end gift seal ribbon 2 stars δώρο δασκάλου'
            },
            {
                id: 'bounties', art: 'poster', name: 'Quest Bounties', tier: 'starter',
                where: 'Home, Bounty in the class greeting', go: 'tab:about-tab',
                line: 'A shared challenge with a reward at the end.',
                how: [
                    'Star Hunt: earn a number of stars together within two hours.',
                    'Race the Clock: finish a task before time runs out. Until the bell ends with the lesson.',
                    'Post it for the class, one guild, one of today\'s teams, or chosen heroes.',
                    'Live bounties also show on the projector.'
                ],
                see: ['team-maker', 'projector'],
                keys: 'bounty poster star hunt race the clock timer countdown reward guild group table chosen heroes χρονόμετρο ανταμοιβή'
            },
            {
                id: 'team-maker', art: 'teams', name: 'Team Maker', tier: 'starter',
                where: 'Home, Class Actions', go: 'tab:about-tab',
                line: 'Splits whoever is here into 2 to 6 fair teams.',
                how: [
                    'Choose Mix the guilds, Balance by stars, or Pure luck.',
                    'Never the same pairs keeps last time\'s partners apart.',
                    'Tap a child, then a team, to move them.',
                    'Use these teams saves them for the day. Then show them on the projector or post them a bounty.'
                ],
                see: ['fair-picker', 'hero-duels', 'bounties'],
                keys: 'teams groups split random mix pairs projector colours group work ομάδες'
            },
            {
                id: 'fair-picker', art: 'spotlight', name: 'Fair Picker', tier: 'starter',
                where: 'Home, Class Actions', go: 'tab:about-tab',
                line: 'Nobody gets a second turn until everyone has had one.',
                how: [
                    'The spotlight picks one child to answer. The round carries on next lesson.',
                    'Children who are away stay owed a turn. Not now gives a turn back.',
                    '5s, 10s and 20s start thinking time.',
                    'Pick from can narrow it to one of today\'s teams.'
                ],
                why: 'Every child gets asked, not only the raised hands.',
                see: ['team-maker', 'quest-remote'],
                keys: 'random name picker turn spotlight question cold call fair who answers κλήρωση σειρά'
            },
            {
                id: 'hero-duels', art: 'swords', name: 'Hero Duels', tier: 'starter',
                where: 'Home, Class Actions (on the computer)', go: 'tab:about-tab',
                line: 'A projector game where heroes face off a few at a time.',
                how: [
                    'Every duellist stands on an island in the sky. The more points, the higher it flies.',
                    'Play one by one or in 2 to 6 big teams, then press Take off!',
                    'Tap 2 to 6 heroes, or Pick for me, then Start the duel. The crown ends it.',
                    'Your phone can run the whole game with the Quest Remote.'
                ],
                see: ['team-maker', 'quest-remote'],
                keys: 'duel arena sky isles island game versus competition points crown μονομαχία παιχνίδι'
            },
            {
                id: 'bonus-days', art: 'twostars', name: 'Bonus days', tier: 'pro', feature: 'calendar',
                where: 'Quest Calendar: tap a day, then Quest Event', go: 'tab:calendar-tab',
                line: 'One day when stars are worth more.',
                how: [
                    '2× Star Day doubles every star given that day.',
                    'Reason Bonus Day adds +1 star to one virtue you choose.',
                    'It applies to every class that meets that day, and the Award Stars sky shows it.'
                ],
                see: ['calendar', 'day-treasures'],
                keys: 'double star day reason bonus quest event διπλά αστέρια'
            }
        ]
    },
    {
        id: 'races', art: 'flags', title: 'The three races',
        intro: 'Class, student and house. They run side by side and never mix.',
        entries: [
            {
                id: 'team-quest', art: 'map', name: 'Team Quest', tier: 'starter',
                where: 'Team Quest tab', go: 'tab:class-leaderboard-tab',
                line: 'Classes of the same league race across the map every month.',
                how: [
                    'The road runs through Bronze Meadows, Silver Peaks, Golden Citadel and Crystal Realm.',
                    'Every star from anyone in the class moves it forward.',
                    'The app sets the goal: lower in months with holidays, a little higher each time the class finishes.',
                    'Click a class for its Party Book, or a realm to see who is there. Past races opens the League Archive.'
                ],
                why: 'Every star moves the whole class, so nobody is a lonely high scorer.',
                see: ['portal', 'great-rescue', 'ceremony'],
                keys: 'league map class race monthly goal party book league archive past races history realms journal χάρτης τάξη αγώνας'
            },
            {
                id: 'portal', art: 'portal', name: 'Crystal Portal and quest ranks', tier: 'starter',
                where: 'Team Quest, the end of the road', go: 'tab:class-leaderboard-tab',
                line: 'Fill the road and light the runes, and the Portal opens.',
                how: [
                    'A class steps through when it reaches the goal and its Portal runes are lit.',
                    'Click the Portal to see which runes still sleep and what the next rank asks.',
                    'Stepping through raises the class\'s quest rank and brings it Gold.',
                    'After the Portal, extra stars keep climbing on the Starward Way.'
                ],
                why: 'Runes never take a star away and never change the race.',
                see: ['team-quest'],
                keys: 'portal runes rank ranks crystal sky starward way beyond keepers πύλη ρούνοι'
            },
            {
                id: 'great-rescue', art: 'rescue', name: 'The Great Rescue', tier: 'starter',
                where: 'Home, the sealed note, from a week before', go: 'tab:about-tab',
                line: 'Three weeks a year, the whole school saves one place together.',
                how: [
                    'Every class makes one part. We need 8 of every 10 parts by Friday, or we lose.',
                    'Press the note, then Our mission: about seven minutes of speaking English. You press Yes or Not quite.',
                    'Today\'s stars light the lantern. More stars mean more sparks, and a mistake costs one.',
                    'A class with two lessons that week plays two missions. When our part is ready we can help another class.',
                    'Our own part brings 4 Gold to every hero, and a win brings 8 more. Its keepsake stands in the village all year.'
                ],
                why: 'The rivals become one team, and every class is needed. Nothing starts by itself.',
                see: ['team-quest', 'projector'],
                keys: 'great rescue realm raid eldhorn mask thief fog lighthouse mission lantern school co-op winter carnival summer together διάσωση αποστολή καρναβάλι'
            },
            {
                id: 'heros-challenge', art: 'crown', name: "Hero's Challenge", tier: 'starter',
                where: "Hero's Challenge tab", go: 'tab:student-leaderboard-tab',
                line: 'Student next to student, by stars alone.',
                how: [
                    'See By Class or Global, for the month or the whole year.',
                    'Tap a portrait for the Hero Stage: stars, Gold, Satchel, stats and skills.',
                    'Spending Gold never lowers a rank.'
                ],
                see: ['ceremony', 'prodigies-trophies', 'hero-seals'],
                keys: 'leaderboard ranks podium hero stage student race κατάταξη μαθητές'
            },
            {
                id: 'guild-hall', art: 'castle', name: 'Guild Hall', tier: 'pro', feature: 'guilds',
                where: 'Guild Hall tab', go: 'tab:guilds-tab',
                line: 'Four houses race for the whole school year.',
                how: [
                    'Every star gives the child\'s house 2 Glory.',
                    'Each month the house with the most Glory per member wins the Chapter, so small houses can win.',
                    'Chapters pay 5, 3, 2 and 1 Crowns. A house where 4 in 5 members joined in earns one more.',
                    'Most Crowns in June wins the year. Tap an emblem for its banner, or the note for its anthem.'
                ],
                why: 'Belonging across ages. A child\'s guild is theirs for life.',
                see: ['sorting', 'fortunes-wheel', 'grand-ceremony'],
                keys: 'guilds houses glory crown race crowns chapter unity seal dragon flame grizzly might owl wisdom phoenix rising anthem music video karaoke συντεχνία οίκος'
            },
            {
                id: 'fortunes-wheel', art: 'wheel', name: "Fortune's Wheel", tier: 'pro', feature: 'guilds',
                where: 'Guild Hall, on the class\'s last lesson of the week', go: 'tab:guilds-tab',
                line: 'Once a week, each guild in the class spins its wheel.',
                how: [
                    'Treasure wedges bring Glory, stars, Gold, artifacts or Team Quest stars.',
                    'Trials ask a quick English question. Twists bring a surprise.',
                    'Storms take a little Glory or Gold, never stars or artifacts. A right answer can stop most of them.',
                    'The Fortune Ledger keeps every spin of the year.'
                ],
                see: ['guild-hall'],
                keys: 'wheel spin fortune ledger weekly storm twist trial chests trickster τροχός ρόδα'
            },
            {
                id: 'ceremony', art: 'trophy', name: 'Ceremony of the Month', tier: 'starter',
                where: 'Home glows when a new month begins', go: 'tab:about-tab',
                line: 'Early in each month, crown the month that ended.',
                how: [
                    'Run it once per class, on the projector.',
                    'First the Team Quest places, then the Hero\'s Challenge and the Prodigy of the Month.',
                    'The Rising Star is the child who grew most against their own last month.',
                    'Pre-Junior gets a Growth Festival garden, with no ranks.',
                    'If you stop halfway, it picks up where you left off. There is none for August.'
                ],
                see: ['prodigies-trophies', 'grand-ceremony'],
                keys: 'prodigy of the month co-prodigy classic arena growth festival monthly ceremony rising star τελετή βράβευση'
            },
            {
                id: 'prodigies-trophies', art: 'hall', name: 'Hall of Prodigies', tier: 'starter',
                where: "Hero's Challenge, the button at the top", go: 'tab:student-leaderboard-tab',
                line: 'One crowned Prodigy for each finished month of this year.',
                how: [
                    'Walk back through the finished months of this school year.',
                    'The Hall of Heroes is different: it keeps the Heroes of the Day.'
                ],
                see: ['ceremony', 'hall-of-heroes'],
                keys: 'hall of prodigies past winners history'
            },
            {
                id: 'hero-seals', art: 'seal', name: 'Hero Seals', tier: 'starter',
                where: "Scholar's Folio, Seals, or the hero's Satchel", go: 'tab:student-leaderboard-tab',
                line: 'Quiet milestones that mark each child\'s own story.',
                how: [
                    'Every Seal Book has 16: ten that everyone can earn, and six chosen for that child.',
                    'Every waiting seal shows how far it has come, such as 7 of 10, and the book names the three closest.',
                    'New seals bring a notice. See them pressed plays the moment, hero by hero.',
                    'This month\'s seals stand beside the Team Quest road. Press one to see who is one step away.',
                    'Seals give no Gold and no stars, and they stay for good.'
                ],
                why: 'Every child has a story worth marking, not only the ones at the top.',
                see: ['team-quest', 'satchel'],
                keys: 'hero seals within reach markers stamp seal book milestones personal badges wax seal σφραγίδες'
            },
            {
                id: 'grand-ceremony', art: 'banner', name: 'Grand Guild Ceremony', tier: 'pro', feature: 'guilds',
                where: 'Home, when the year ends in June', go: 'tab:about-tab',
                line: 'The Midsummer Festival that crowns the house of the year.',
                how: [
                    'It remembers the Heroes of the Day, each class\'s road and the Prodigies.',
                    'Then the guilds are revealed from last place up.',
                    'Nobody is sorted again. Guilds are for life.'
                ],
                see: ['guild-hall', 'ceremony'],
                keys: 'june year end guild crowning festival τέλος χρονιάς'
            }
        ]
    },
    {
        id: 'gold', art: 'purse', title: 'Gold and the Market',
        intro: 'Stars are the honour. Gold is what a hero can spend.',
        entries: [
            {
                id: 'gold', art: 'purse', name: 'Gold', tier: 'starter',
                where: 'The purse on every cloud', go: 'tab:award-stars-tab',
                line: 'Every star pays 1 Gold, in its own purse.',
                how: [
                    'More comes from Hero Paths, the Wheel, the Quiz, Day Treasures and charm sets.',
                    'Shopping never changes a rank.',
                    'Purses start again at 0 each school year.',
                    'To repair a purse, open Teacher Settings, Star and gold fixes.'
                ],
                see: ['market', 'hero-classes', 'day-treasures'],
                keys: 'purse coins currency treasury coin money χρυσός νομίσματα πορτοφόλι'
            },
            {
                id: 'market', art: 'stall', name: 'Mystic Market', tier: 'starter',
                where: 'Mystic Market tab', go: 'tab:shop-tab',
                line: 'Children spend their Gold on relics with real powers.',
                how: [
                    'Pick the class and a shopper. The Market Keeper reads their purse.',
                    'Five relics are always in stock. Most come in a few forms, each with its own price and power.',
                    'Two legendary buys per student per month.',
                    'What they buy waits in their Satchel until they use it.'
                ],
                see: ['satchel', 'seasonal', 'familiars'],
                keys: 'shop artifacts relics legendary shopper buy keeper hourglass pathfinder mask fortune purse guild standard wayfinder storyteller hero heart αγορά μαγαζί'
            },
            {
                id: 'satchel', art: 'chest', name: 'The Satchel', tier: 'starter',
                where: "Hero's Challenge, Satchels, or tap a hero's portrait", go: 'tab:student-leaderboard-tab',
                line: 'Everything a hero owns, in three pockets.',
                how: [
                    'Relics: ready to use, with the effects working now.',
                    'Treasures: kept for good. They fill charm sets that pay extra Gold.',
                    'A set of 3 Common pays 3 Gold, 2 Rare pays 6, and 2 Legendary pays 12.',
                    'Seals: the child\'s own milestones.'
                ],
                see: ['market', 'seasonal', 'hero-seals'],
                keys: 'satchels satchel trophy room relics inventory treasures charms charm sets σακίδιο θησαυροί'
            },
            {
                id: 'seasonal', art: 'leaf', name: 'Seasonal and Festival stalls', tier: 'elite', feature: 'eliteAI',
                where: 'Mystic Market tab', go: 'tab:shop-tab',
                line: 'Fifteen new treasures each month, made for the season.',
                how: [
                    'Copies are limited, and each class gets a fair share until the month\'s last week.',
                    'Treasures fill charm sets that pay extra Gold: 3 Common +3, 2 Rare +6, 2 Legendary +12.',
                    'A Festival Stall opens for Halloween, Christmas, Easter and other feasts.',
                    'The reigning Hero of the Day gets 25% off this shelf.',
                    'The brass Restock button brings a brand-new stall.'
                ],
                see: ['satchel', 'market'],
                keys: 'restock festival stall seasonal treasures collection halloween christmas new year vasilopita easter apokries may day end of year discount εποχιακά γιορτές'
            },
            {
                id: 'familiars', art: 'egg', name: 'Familiars', tier: 'elite', feature: 'familiars',
                where: 'Eggs in the Mystic Market', go: 'tab:shop-tab',
                line: 'One companion per child, grown by their stars.',
                how: [
                    'Buy an egg. It hatches after 20 stars together, and no two are the same.',
                    'It grows through five forms, at 20, 80, 160, 300 and 500 stars.',
                    'From its third form it can take away one wrong answer in the Quiz, once a month.',
                    'Tap a familiar to open its Den.'
                ],
                see: ['market', 'quiz'],
                keys: 'egg pet companion hatch evolve trick parade shiny den αυγό ζωάκι'
            },
            {
                id: 'day-treasures', art: 'jewels', name: 'Day Treasures', tier: 'pro', feature: 'calendar',
                where: 'Quest Calendar: tap a special day, then Quest Event', go: 'tab:calendar-tab',
                line: 'A special day\'s own chest of Gold.',
                how: [
                    'Plan the treasure once, and it is ready for every class.',
                    'In the lesson, tap the special day on Home to open the chest together.',
                    'Every hero finds some Gold. Each class opens its chest once.',
                    'There are no stars inside, so no race changes.'
                ],
                see: ['calendar', 'gold'],
                keys: 'special day chest treasure hoard halloween christmas ohi day thanksgiving valentine carnival θησαυρός γιορτή'
            }
        ]
    },
    {
        id: 'heroes', art: 'helm', title: 'Heroes and identity',
        intro: 'Who each child is becoming.',
        entries: [
            {
                id: 'passport', art: 'passport', name: "Adventurer's Passport", tier: 'starter',
                where: 'My Classes: Students, then Edit details', go: 'options:classes',
                line: 'Each student\'s profile, on one page.',
                how: [
                    'Portrait, name, class, guild and quest record, all on one page.',
                    'Set the Birthday and Name day here.',
                    'Shortcuts lead to the Chronicle, certificate, Living Heroes and Skill Tree.'
                ],
                see: ['special-days', 'chronicle'],
                keys: 'student profile edit student roster dates διαβατήριο μαθητής'
            },
            {
                id: 'hero-classes', art: 'crest', name: 'Hero Classes', tier: 'pro', feature: 'heroProgression',
                where: 'My Classes: Students, under Hero', go: 'options:classes',
                line: 'Eight paths, each tied to one way of earning stars.',
                how: [
                    'Guardian grows with Respect, Sage with Creativity, Paladin with Teamwork, Artificer with Focus.',
                    'Vanguard grows with Training Grounds, Scholar with tests, Nomad with Welcome Back, Patron with giving boons.',
                    'A matching star pays 10 extra Gold.',
                    'A child can change path twice a school year.'
                ],
                why: 'Help each child choose how they already shine, not the path with the most Gold.',
                see: ['skill-tree', 'gold'],
                keys: 'hero path vocation guardian sage paladin artificer vanguard scholar nomad patron κλάση ήρωα'
            },
            {
                id: 'skill-tree', art: 'tree', name: 'Skill Tree', tier: 'pro', feature: 'heroProgression',
                where: 'My Classes: Students, Skill tree', go: 'options:classes',
                line: 'At each level, the child keeps one of two skills.',
                how: [
                    'Choices are extra Gold, bonus stars, or gifts for classmates.',
                    'The Skill tree button says when a choice is waiting.',
                    'From level 3, a coloured aura shows on the boards.',
                    'A finished path opens a Legend Quest: one personal challenge, done in three lessons.'
                ],
                see: ['hero-classes'],
                keys: 'level up skills aura ascension path branches legend quest capstone crown gold title δεξιότητες επίπεδο'
            },
            {
                id: 'sorting', art: 'hat', name: 'Guild Sorting', tier: 'pro', feature: 'guilds',
                where: 'My Classes: Students, Guild (students with no guild)', go: 'options:classes',
                line: 'Seven questions, a drum roll, and a house for life.',
                how: [
                    'Run it on the projector so the class can watch.',
                    'The orb takes on the colours the answers lean toward.',
                    'Then the house is revealed.'
                ],
                see: ['guild-hall'],
                keys: 'sorting quiz sorting ceremony guild placement hat καπέλο επιλογή'
            },
            {
                id: 'avatar-forge', art: 'portrait', name: 'Living Heroes', tier: 'elite', feature: 'eliteAI',
                where: 'My Classes: Students, Portrait', go: 'options:classes',
                line: 'Every child gets a small hero who moves and has feelings.',
                how: [
                    'Choose a ready hero, change what you like, and save.',
                    'Class portrait puts the whole class and you on one picture. Heroes strike a pose, painted portraits stand in golden frames.',
                    'With a Hero Class the hero wears its clothes, and they grow with every level.',
                    'The Mystic Market sells new clothes and accessories every month and for every festival.',
                    'Painted portraits are still there: press Enchanted Portraits.'
                ],
                see: ['passport'],
                keys: 'avatar portrait ai image forge living hero mirror enchanted class portrait photo εικόνα φωτογραφία πορτρέτο ήρωας'
            },
            {
                id: 'certificate', art: 'award', name: 'Hero Certificate', tier: 'starter',
                where: 'My Classes: Students, Certificate', go: 'options:classes',
                line: 'A page to be proud of, for the month or the year.',
                how: [
                    'Choose this month, last month or the whole year.',
                    'It carries the child\'s guild colours and the honours the app found.',
                    'Only test marks of 70% and up are printed.',
                    'Every plan sees the preview. On Elite the Oracle writes the words, or you write your own, then Save PDF.'
                ],
                see: ['weekly-report', 'chronicle'],
                keys: 'certificate pdf praise print oracle citation βεβαίωση πιστοποιητικό'
            }
        ]
    },
    {
        id: 'close', art: 'lantern', title: 'End of the lesson',
        intro: 'Homework, the class diary, and a quiet moment at the fire.',
        entries: [
            {
                id: 'quest-assignment', art: 'note', name: 'Quest Assignment', tier: 'starter',
                where: 'Adventure Log, Class tools', go: 'tab:adventure-log-tab',
                line: 'Pin the homework for next lesson on the Quest Board.',
                how: [
                    'Numbered lines become a checklist.',
                    'Pin a test if one is coming.',
                    'Add photocopies: a photo, a PDF or a Word file.',
                    'Families see it on the Family Portal.'
                ],
                see: ['family-portal', 'adventure-log'],
                keys: 'homework quest board test schedule assignment photocopies worksheet εργασία διάβασμα φωτοτυπίες'
            },
            {
                id: 'hero-of-the-day', art: 'medal', name: 'Hero of the Day', tier: 'pro', feature: 'adventureLog',
                where: "Adventure Log, Crown Today's Hero", go: 'tab:adventure-log-tab',
                line: 'One press crowns a hero. You never pick the name.',
                how: [
                    'Everyone present gets a turn, in a fair rotation.',
                    'A child holding the Mask of the Protagonist goes first.',
                    'The hero gets +1 on their first star today and 25% off the seasonal shelf.',
                    'This is not the Prodigy of the Month.'
                ],
                see: ['adventure-log', 'hall-of-heroes'],
                keys: 'hero of the day crown daily spotlight mask rotation ήρωας της ημέρας'
            },
            {
                id: 'adventure-log', art: 'quill', name: 'Adventure Log', tier: 'pro', feature: 'adventureLog',
                where: 'Adventure Log tab', go: 'tab:adventure-log-tab',
                line: 'The class diary, one page for every lesson.',
                how: [
                    'Crown today\'s Hero first, then choose how to write the page.',
                    'Manual: write it yourself and add a picture.',
                    'Auto (Elite): the Chronicler writes it from what happened today, and your own heroes act it out in a picture that moves.',
                    'Show the class puts the page on the big screen to read together.',
                    'Later keeps the page blank until you return. Grades and private messages never appear.'
                ],
                see: ['hero-of-the-day', 'campfire'],
                keys: 'diary log today auto manual chronicler ai story what we learned picture upload paint delete retry ημερολόγιο'
            },
            {
                id: 'hall-of-heroes', art: 'window', name: 'Hall of Heroes', tier: 'pro', feature: 'adventureLog',
                where: 'Adventure Log tab', go: 'tab:adventure-log-tab',
                line: 'A stained-glass window for every child.',
                how: [
                    'Each Hero of the Day crown this year lights one pane.',
                    'Press a window to see the crowned days and their diary pages.',
                    '3, 5 and 10 crowns earn Market discounts of 5%, 10% and 15%.'
                ],
                see: ['hero-of-the-day', 'prodigies-trophies'],
                keys: 'hall of heroes gallery window stained glass legend rank crowns'
            },
            {
                id: 'campfire', art: 'flame', name: 'Hero Campfire', tier: 'pro', feature: 'heroCampfire',
                where: 'Adventure Log, after the Hero of the Day', go: 'tab:adventure-log-tab',
                line: 'Two quiet minutes together on the projector.',
                how: [
                    'Today\'s stars light the fire, and practised words glow as embers.',
                    'One question to talk about.',
                    'Children with an Ember Oath check in.',
                    'No ranks, no Gold, and it never opens by itself.'
                ],
                see: ['ember-oaths', 'adventure-log'],
                keys: 'campfire reflection embers words question φωτιά αναστοχασμός'
            },
            {
                id: 'ember-oaths', art: 'ember', name: 'Ember Oaths', tier: 'pro', feature: 'heroCampfire',
                where: 'Adventure Log, Ember Oaths', go: 'tab:adventure-log-tab',
                line: 'A small promise each child picks for themselves.',
                how: [
                    'Each lesson they keep it lights one ember.',
                    'When all embers are lit, the promise is kept.',
                    'A Star-Ember goes to the Satchel and a star joins the class sky.',
                    'The child also takes a step on their Star Path.'
                ],
                see: ['campfire', 'satchel'],
                keys: 'oaths promises goals star-ember choosing ceremony υπόσχεση στόχος'
            },
            {
                id: 'attendance', art: 'lantern', name: 'Attendance Chronicle', tier: 'pro', feature: 'advancedAttendance',
                where: 'Adventure Log, Attendance', go: 'tab:adventure-log-tab',
                line: 'Who is here today, and all month.',
                how: [
                    'Roll call: tap a hero who is away, tap again to bring them back.',
                    'The month: every hero and every lesson on one page.',
                    'The road on top shows holidays and how many were away.',
                    'Older months can be read, not changed.',
                    'On Starter, mark absences on the Award Stars clouds.'
                ],
                see: ['welcome-back'],
                keys: 'attendance register absences perfect attendees month παρουσιολόγιο απουσίες'
            }
        ]
    },
    {
        id: 'learning', art: 'book', title: 'Learning and records',
        intro: 'Tests, quizzes, the calendar and your private notes.',
        entries: [
            {
                id: 'scholars-scroll', art: 'scroll', name: "Scholar's Scroll", tier: 'pro', feature: 'scholarScroll',
                where: "Scholar's Scroll tab", go: 'tab:scholars-scroll-tab',
                line: 'Mark a whole class\'s test on one sheet.',
                how: [
                    'Press Log New Trial. Tap a grade, or type a score and press Enter.',
                    'Stamp anyone absent. Make-ups wait in a list until you log or dismiss them.',
                    'A dictation is a written vocabulary check.',
                    'View History to correct an older trial.'
                ],
                see: ['starfall', 'settings'],
                keys: 'tests dictations grades trial marking board make-ups history διαγώνισμα ορθογραφία βαθμοί'
            },
            {
                id: 'starfall', art: 'meteor', name: 'Starfall', tier: 'pro', feature: 'scholarScroll',
                where: "Scholar's Scroll, after you save a trial", go: 'tab:scholars-scroll-tab',
                line: 'Strong or growing papers can earn a bonus star.',
                how: [
                    'A test at 95% or more: 1 star.',
                    'Every second strong dictation in a row (over 84%): half a star.',
                    'Real growth against the child\'s own usual level counts too, once a month.',
                    'Never more than 2 a month per child, and you confirm each one.',
                    'Marked at home? The stars wait, so the class can watch them fall.'
                ],
                see: ['scholars-scroll'],
                keys: 'scholar bonus growth starfall bonus stars'
            },
            {
                id: 'quiz', art: 'question', name: 'Quiz of the Week', tier: 'elite', feature: 'quizOfTheWeek',
                where: 'Set it up in Teacher Settings, Quiz of the Week. Play it from Home', go: 'options:quiz',
                line: 'A quiz show made from this week\'s lessons.',
                how: [
                    'Generate the questions, and check them first if you like.',
                    'On the week\'s first lesson, a ticket on Home opens the show.',
                    'A right first try pays 2 Gold, a rescue 1, a brave try 1. At most 6 Gold each.',
                    'The top of the show earns 1 star, and one Quiz Champion wins a treasure.',
                    'The class score gives a Team Quest bonus.'
                ],
                see: ['familiars', 'quest-remote'],
                keys: 'quiz game show weekly review questions listen picture fix sentence κουίζ ερωτήσεις'
            },
            {
                id: 'training-grounds', art: 'target', name: 'Training Grounds', tier: 'elite', feature: 'storyWeavers',
                where: 'Training Grounds tab', go: 'tab:reward-ideas-tab',
                line: 'Four class games, one for each virtue.',
                how: [
                    'The Torn Map (Teamwork): every group holds one clue, and all are needed.',
                    'Story Weavers (Creativity): write a storybook together, a page at a time.',
                    'The Round Table (Respect): pass the Speaking Stone, echo, then vote.',
                    'The Vanishing Hoard (Focus): spot what the magpie changed.',
                    'Two wins in a game can give the whole class half a star.'
                ],
                see: ['hero-classes', 'special-quests'],
                keys: 'training grounds torn map clues groups teamwork story weavers word of the day writing storybook pdf creativity round table speaking stone respect listening vanishing hoard memory focus magpie παιχνίδια'
            },
            {
                id: 'calendar', art: 'calendar', name: 'Quest Calendar', tier: 'pro', feature: 'calendar',
                where: 'Quest Calendar tab', go: 'tab:calendar-tab',
                line: 'Lessons, stars, holidays and events for the month.',
                how: [
                    'Tap a day to cancel a lesson, add one, or mark a one-day closure.',
                    'Quest Event adds a bonus day, a Special Quest or a Day Treasure.',
                    'Long holidays belong to the School Office.',
                    'Each class\'s last lesson day is set in Teacher Settings, Planning.'
                ],
                see: ['bonus-days', 'day-treasures', 'special-quests'],
                keys: 'calendar day planner holidays cancel lesson my planning schedule ημερολόγιο αργίες πρόγραμμα'
            },
            {
                id: 'special-quests', art: 'vault', name: 'Special Quests', tier: 'pro', feature: 'calendar',
                where: 'Quest Calendar: tap a day, then Quest Event', go: 'tab:calendar-tab',
                line: 'A challenge that fills one lesson.',
                how: [
                    'Choose Vocabulary Vault, Grammar Guardians, The Unbroken Chain, The Scribe\'s Sketch or Five-Sentence Saga.',
                    'Run it in the lesson, from that day.',
                    'Then reward the children who took part with stars and Gold.'
                ],
                see: ['calendar', 'training-grounds'],
                keys: 'vocabulary vault grammar guardians unbroken chain scribe sketch five sentence saga λεξιλόγιο γραμματική'
            },
            {
                id: 'chronicle', art: 'book', name: "Hero's Chronicle", tier: 'starter',
                where: 'My Classes: Students, Chronicle', go: 'options:classes',
                line: 'Your private notebook for each child.',
                how: [
                    'Write dated notes in English, Greek or Greeklish.',
                    'A small line shows how each note was read. Correct it if it is wrong.',
                    'The Oracle page says what to try first, why it is hard for a Greek speaker, and what is normal at this age. Choose English or Greek.',
                    'On Elite it also writes a teaching plan, a goal and a parent summary.',
                    'Families only ever see what you publish.'
                ],
                see: ['greenhouse', 'family-portal'],
                keys: 'notes oracle parent summary teacher strategy private notebook greek advice σημειώσεις συμβουλές σύμβουλος'
            },
            {
                id: 'greenhouse', art: 'lantern', name: 'Class Chronicle', tier: 'starter',
                where: 'Class Chronicle on a class card in My Classes', go: 'options:classes',
                line: 'All your heroes side by side, for your eyes only.',
                how: [
                    'The class: every child is a lantern, and who needs you first hangs on the top rope.',
                    'Next lesson: one thing for everyone, then who to notice, small groups, and who to keep apart.',
                    'Advice: classroom ideas picked for this class, and the Oracle\'s pages for it on Elite.',
                    'Choose English or Greek at the top. It shows no ranks and never changes a guild.'
                ],
                see: ['chronicle', 'weekly-report'],
                keys: 'class chronicle lantern greenhouse growth map almanac class insight seating groups behaviour techniques φανάρι θερμοκήπιο συμβουλές'
            },
            {
                id: 'weekly-report', art: 'chart', name: 'Weekly report', tier: 'elite', feature: 'eliteAI',
                where: 'Report on a class card, or on Home', go: 'options:classes',
                line: 'One class\'s week, read for you.',
                how: [
                    'Stars by day and virtue, attendance and trials.',
                    'A week still running is compared with the same days of the week before.',
                    'Who shone, and who is waiting to be noticed.',
                    'The Oracle adds a Mini-Quest and a note for families.',
                    'Copy it, or save a PDF.'
                ],
                see: ['greenhouse', 'certificate'],
                keys: 'report week compare oracle mini-quest families pdf αναφορά εβδομάδα'
            }
        ]
    },
    {
        id: 'screens', art: 'wand', title: 'Screens and settings',
        intro: 'Home, the projector, your phone and Teacher Settings.',
        entries: [
            {
                id: 'home', art: 'cottage', name: 'Home', tier: 'starter',
                where: 'The first cloud', go: 'tab:about-tab',
                line: 'The village where the day begins.',
                how: [
                    'General view shows the school: today\'s lessons live in the houses. Tap one for its class list.',
                    'Pick a class and you fly into its own house. Living Heroes talk about their real stars, homework and tests; a child without one is there as a framed portrait. Press a child for the Hero Stage.',
                    'Every teacher has a different room. If you made your own figure, it drops in too.',
                    'Far behind the village you can see the Crystal Portal and the Celestial Palace. They grow clearer as classes near them.',
                    'Reminders cover birthdays, tests and the ceremony.'
                ],
                see: ['follow-schedule', 'team-quest'],
                keys: 'home dashboard reminders schedule greeting weather village sundial αρχική χωριό'
            },
            {
                id: 'follow-schedule', art: 'tower', name: "Follow today's schedule", tier: 'starter',
                where: 'The class picker in the header',
                line: 'The app opens the class you are teaching.',
                how: [
                    'It is on whenever you open the app.',
                    'Between lessons it shows General view.',
                    'Pick a class yourself and it pauses, until you choose Follow again.',
                    'Almost every tab works on the class shown here.'
                ],
                see: ['home', 'calendar'],
                keys: 'class picker selector general view current class πρόγραμμα επιλογή τάξης'
            },
            {
                id: 'projector', art: 'sundial', name: 'Projector Mode', tier: 'starter',
                where: 'The screen button in the header (classroom computer)',
                line: 'A living clock for the classroom display.',
                how: [
                    'A huge clock, the lesson ring, and Sky Cards that change about once a minute.',
                    'Nothing private shows: no marks, no absences, no notes.',
                    'Move the mouse for the remote. Space pins a card, → skips, T starts the hourglass.',
                    'Esc leaves. You can keep teaching on your usual tabs meanwhile.'
                ],
                see: ['quest-remote', 'quiet-dragon'],
                keys: 'projector tv wallpaper sky window sky cards remote card cabinet hourglass timer clock προβολέας οθόνη ρολόι'
            },
            {
                id: 'quest-remote', art: 'wand', name: 'Quest Remote', tier: 'pro', feature: 'questRemote',
                where: 'The wand in the header. On the phone: More, Quest Remote',
                line: 'Your phone becomes a wand for the projector.',
                how: [
                    'Scan the rune circle with your phone.',
                    'Pick a virtue, then flick a star up to one hero or several.',
                    'Hold the crown for Today\'s Hero, shake for the Fair Picker, or close the curtains.',
                    'Show runs a Showdown Arena team race or the Hero Duels.'
                ],
                why: 'You praise the action where it happens, and the class sees it land.',
                see: ['projector', 'hero-duels'],
                keys: 'remote phone wand control projector showdown kahoot team race timer curtain flick τηλεχειριστήριο κινητό'
            },
            {
                id: 'quiet-dragon', art: 'dragon', name: 'The Quiet Dragon', tier: 'starter',
                where: 'The projector remote (Q), or a header button you turn on in Profile',
                line: 'Keep the room calm and the dragon leaves a gift.',
                how: [
                    'Choose how quiet, how long (5 to 30 minutes) and the gift.',
                    'It stirs as the room gets louder. If it wakes, there is no gift, and you can try again.',
                    'Press Space while you are speaking, so it does not listen.',
                    'It only measures loudness. Nothing is recorded or sent.'
                ],
                see: ['projector'],
                keys: 'noise meter quiet calm silence microphone volume loud dragon test writing time ησυχία θόρυβος δράκος'
            },
            {
                id: 'settings', art: 'gear', name: 'Teacher Settings', tier: 'starter',
                where: 'The cog in the header', go: 'options:classes',
                line: 'Your classes, your students, your profile.',
                how: [
                    'Classes: add a class, open its students, add a new student.',
                    'Star and gold fixes: put right stars or Gold.',
                    'My profile: your Quest Master name, your own figure (Elite) and the mouse pointer.',
                    'Pro and Elite add Planning, Grading, Family logins, Quiz of the Week and Market stall.'
                ],
                see: ['passport', 'family-portal'],
                keys: 'settings my classes student tools profile roster class grading planning new student ρυθμίσεις'
            },
            {
                id: 'phone', art: 'phone', name: 'On your phone', tier: 'starter',
                where: 'Any phone browser',
                line: 'The same Quest, with five clouds at the bottom.',
                how: [
                    'Home, Team Quest, Hero\'s Challenge, Award Stars and More.',
                    'Tap the class crest at the top to change class.',
                    'This guide and Log out are in More.',
                    'Projector Mode and Hero Duels stay on the classroom computer.'
                ],
                see: ['quest-remote'],
                keys: 'mobile phone more sheet dock κινητό τηλέφωνο'
            }
        ]
    },
    {
        id: 'school', art: 'family', title: 'Families and the Office',
        intro: 'The same school year, seen by parents and by the office.',
        entries: [
            {
                id: 'family-portal', art: 'family', name: 'Family Portal', tier: 'pro', feature: 'parentAccess',
                where: 'Teacher Settings, Family logins', go: 'options:access',
                line: 'One login per child, for the people at home.',
                how: [
                    'Families see homework, the star jar, attendance and messages from the school.',
                    'Test results show when the class records them.',
                    'They never see your private Chronicle.'
                ],
                see: ['quest-assignment', 'chronicle'],
                keys: 'parents family access login portal messages γονείς οικογένεια μηνύματα'
            },
            {
                id: 'school-office', art: 'office', name: 'School Office', tier: 'elite', feature: 'secretaryAccess',
                where: 'Its own sign-in, for the school\'s secretary',
                line: 'Where the school year itself is run.',
                how: [
                    'Enrol new students, seat returning ones, and give classes to teachers.',
                    'Set the holidays, the opening day and the grading defaults.',
                    'Send messages to families.'
                ],
                why: 'Teachers teach. The Office keeps the calendar honest.',
                see: ['calendar', 'family-portal'],
                keys: 'secretary office admin holidays enrol students school year γραμματεία'
            }
        ]
    },
    {
        id: 'plans', art: 'key', title: 'Your plan',
        intro: 'What Starter, Pro and Elite each open.',
        special: 'plans'
    }
];

const CLASS_CHAPTERS = [
    {
        id: 'welcome', art: 'compass', title: 'Welcome, hero',
        intro: 'English class is a quest, and every lesson is a new chapter.',
        special: 'class-welcome'
    },
    {
        id: 'stars', art: 'star', title: 'Earning stars',
        intro: 'Stars are how the Quest says "we saw that".',
        entries: [
            {
                id: 'virtues', art: 'star', name: 'The four virtues', tier: 'starter',
                line: 'Do something good, and a star comes to you.',
                how: ['Teamwork: help and listen.', 'Creativity: try a new idea.', 'Respect: be kind.', 'Focus: work hard on something difficult.', 'A Spark is 1 star, a Shine is 2, a Supernova is 3!'],
                see: ['star-gold'], keys: 'teamwork creativity respect focus spark shine supernova αστέρια'
            },
            {
                id: 'star-gold', art: 'purse', name: 'Every star is Gold too', tier: 'starter',
                line: 'One star puts 1 Gold in your purse.',
                how: ['Stars move you up the ranks.', 'Gold is for the Mystic Market.', 'Spending Gold never takes a star away.'],
                see: ['market'], keys: 'gold purse coins χρυσός'
            },
            {
                id: 'welcome-back', art: 'raincloud', name: 'Welcome back', tier: 'starter',
                line: 'Missed a lesson? We are happy to see you again.',
                how: ['Your teacher can welcome you with bonus stars.', 'You can still earn more stars in the same lesson.'],
                see: ['virtues'], keys: 'absent return απουσία'
            },
            {
                id: 'special-days', art: 'cake', name: 'Birthdays and name days', tier: 'starter',
                line: 'On your day, your first star brings a gift.',
                how: ['Your first star comes with extra stars.', 'The whole class gets to cheer!'],
                see: ['virtues'], keys: 'birthday name day γενέθλια γιορτή'
            },
            {
                id: 'heros-boon', art: 'heart', name: "Hero's Boon", tier: 'starter',
                line: 'Spend 15 Gold to give a classmate half a star.',
                how: ['Look for the glowing heart. It shows who needs a lift.', 'You cannot give one to yourself.', 'You cannot choose the same friend twice in a row.'],
                see: ['star-gold'], keys: 'gift boon heart kindness δώρο'
            }
        ]
    },
    {
        id: 'races', art: 'flags', title: 'Our races',
        intro: 'You are part of all of them.',
        entries: [
            {
                id: 'team-quest', art: 'map', name: 'Team Quest', tier: 'starter',
                line: 'Our class travels a map with other classes.',
                how: ['Every star that anyone earns moves us all forward.', 'We cross Bronze Meadows, Silver Peaks, Golden Citadel and Crystal Realm.', 'Light the runes and the Crystal Portal opens.', 'A new race starts every month.'],
                see: ['ceremony', 'great-rescue'], keys: 'map class race portal runes χάρτης'
            },
            {
                id: 'great-rescue', art: 'rescue', name: 'The Great Rescue', tier: 'starter',
                line: 'Three times a year, the whole school saves a place together.',
                how: ['Every class makes one part of the place.', 'We play a short mission and speak English to win it.', 'Our stars today light the lantern.', 'We need 8 of every 10 parts, so we help each other.'],
                see: ['team-quest'], keys: 'rescue eldhorn school together mission διάσωση'
            },
            {
                id: 'heros-challenge', art: 'crown', name: "Hero's Challenge", tier: 'starter',
                line: 'Your own stars, next to your classmates\'.',
                how: ['Only stars count for your place.', 'Shopping never moves you down.', 'Each month is a fresh start.'],
                see: ['ceremony'], keys: 'ranks leaderboard podium κατάταξη'
            },
            {
                id: 'guilds', art: 'castle', name: 'Your guild', tier: 'pro', feature: 'guilds',
                line: 'One of four houses is yours for life.',
                how: ['Dragon Flame, Grizzly Might, Owl Wisdom or Phoenix Rising.', 'Your stars give your house Glory.', 'Every month the houses race for Crowns.', 'In June, the house with the most Crowns wins the year.'],
                see: ['wheel'], keys: 'house glory dragon grizzly owl phoenix συντεχνία'
            },
            {
                id: 'wheel', art: 'wheel', name: "Fortune's Wheel", tier: 'pro', feature: 'guilds',
                line: 'On the last lesson of the week, each guild spins.',
                how: ['It can bring Glory, stars, Gold or a treasure.', 'Sometimes it asks an English question.', 'Sometimes a storm comes. Answer together to stop it!'],
                see: ['guilds'], keys: 'wheel spin storm chest trickster τροχός'
            },
            {
                id: 'ceremony', art: 'trophy', name: 'Ceremony of the Month', tier: 'starter',
                line: 'We celebrate the month that ended.',
                how: ['First we see the class race.', 'Then the Prodigy of the Month is crowned.', 'The Rising Star is the hero who grew the most.', 'The youngest classes have a flower garden festival.'],
                see: ['team-quest', 'heros-challenge'], keys: 'prodigy of the month ceremony crown rising star τελετή'
            }
        ]
    },
    {
        id: 'treasure', art: 'chest', title: 'Gold and treasures',
        intro: 'What you can do with the Gold you earn.',
        entries: [
            {
                id: 'market', art: 'stall', name: 'Mystic Market', tier: 'starter',
                line: 'Spend your Gold on relics with real powers.',
                how: ['More time on a bounty clock, or a sure turn as Hero of the Day.', 'You can buy two legendary relics a month.', 'Think first. Saving is clever too!'],
                see: ['trophy-room', 'star-gold'], keys: 'shop artifacts relics αγορά'
            },
            {
                id: 'trophy-room', art: 'chest', name: 'Your Satchel', tier: 'starter',
                line: 'Everything you own is in your bag.',
                how: ['Relics wait there until you use them.', 'Treasures stay there for good and fill charm sets that pay you extra Gold.', '3 Common pay 3 Gold, 2 Rare pay 6, 2 Legendary pay 12.'],
                see: ['market', 'my-seals'], keys: 'satchel trophy room inventory charms σακίδιο'
            },
            {
                id: 'my-seals', art: 'seal', name: 'Your Hero Seals', tier: 'starter',
                line: 'Wax seals that tell your own story.',
                how: ['Your Seal Book has 16 seals.', 'Six of them are chosen just for you.', 'The book shows how close you are to the next one.', 'They give no Gold and no stars.', 'Once a seal is pressed, it stays.'],
                see: ['trophy-room'], keys: 'seals seal book milestones σφραγίδες'
            },
            {
                id: 'seasonal', art: 'leaf', name: 'Seasonal treasures', tier: 'elite', feature: 'eliteAI',
                line: 'New treasures arrive every month.',
                how: ['A Festival Stall comes before the big holidays.', 'There are only a few of each.', 'When one sells out, it is gone!'],
                see: ['market'], keys: 'festival seasonal γιορτές'
            },
            {
                id: 'familiar', art: 'egg', name: 'Your Familiar', tier: 'elite', feature: 'familiars',
                line: 'Buy an egg, and your stars will hatch it.',
                how: ['It hatches after 20 stars into a creature nobody else has.', 'It grows through five forms.', 'From its third form it can help you in the Quiz, once a month.'],
                see: ['market', 'quiz'], keys: 'egg pet αυγό'
            }
        ]
    },
    {
        id: 'hero', art: 'helm', title: 'Your hero',
        intro: 'Who you are in the Quest, and how you grow.',
        entries: [
            {
                id: 'hero-class', art: 'crest', name: 'Your Hero Class', tier: 'pro', feature: 'heroProgression',
                line: 'Choose the path that fits how you shine.',
                how: ['Guardian, Sage, Paladin, Artificer, Vanguard, Scholar, Nomad or Patron.', 'Each one grows from one kind of star.', 'A matching star gives you 10 extra Gold.'],
                see: ['skill-tree'], keys: 'hero class vocation guardian sage paladin artificer vanguard scholar nomad patron'
            },
            {
                id: 'skill-tree', art: 'tree', name: 'Skill Tree', tier: 'pro', feature: 'heroProgression',
                line: 'At each level, you choose one of two skills.',
                how: ['Keep more Gold for yourself?', 'Or share it with your classmates and your guild?', 'It is your choice!'],
                see: ['hero-class'], keys: 'skills level up aura'
            },
            {
                id: 'hero-of-the-day', art: 'medal', name: 'Hero of the Day', tier: 'pro', feature: 'adventureLog',
                line: 'One hero is crowned at the end of the lesson.',
                how: ['Everyone gets a turn.', 'The hero gets +1 on their first star.', 'The hero also gets a discount in the Market.'],
                see: ['campfire'], keys: 'crown daily ήρωας'
            },
            {
                id: 'avatar', art: 'portrait', name: 'Your Living Hero', tier: 'elite', feature: 'eliteAI',
                line: 'A small hero that is only yours.',
                how: ['Choose who you want to be.', 'Choose the hair, the eyes, the clothes and the magic.', 'Your hero smiles, cheers and jumps when you earn stars.', 'New level? New clothes!', 'The Market has new clothes and hats every month.'],
                see: ['hero-class'], keys: 'avatar portrait'
            }
        ]
    },
    {
        id: 'adventures', art: 'lantern', title: 'Class adventures',
        intro: 'The special moments of our lessons.',
        entries: [
            {
                id: 'bounties', art: 'poster', name: 'Bounties', tier: 'starter',
                line: 'A poster goes up. Can we win the reward?',
                how: ['Earn enough stars together, or beat the clock.', 'It can be for the whole class, one guild or one team.'],
                see: ['teams-and-turns'], keys: 'bounty timer'
            },
            {
                id: 'teams-and-turns', art: 'teams', name: 'Teams and turns', tier: 'starter',
                line: 'Fair teams, and a fair turn for everyone.',
                how: ['The Team Maker puts us in coloured teams.', 'It tries to give you new partners.', 'The spotlight chooses who answers.', 'Nobody gets a second turn before everyone has had one.'],
                see: ['hero-duels'], keys: 'teams groups turn picker spotlight ομάδες'
            },
            {
                id: 'hero-duels', art: 'swords', name: 'Hero Duels', tier: 'starter',
                line: 'Your answers lift your island into the sky.',
                how: ['A few heroes play at a time.', 'The more points you win, the higher you fly.', 'In a team game, your points help your team too.'],
                see: ['teams-and-turns'], keys: 'duel arena sky isles island points μονομαχία'
            },
            {
                id: 'quiet-dragon-class', art: 'dragon', name: 'The Quiet Dragon', tier: 'starter',
                line: 'Shhh! Let the dragon sleep and it leaves a gift.',
                how: ['While we work calmly, it sleeps.', 'If we get loud, it wakes up and there is no gift this time.', 'We can always try again.', 'It hears how loud we are, never what we say.'],
                keys: 'quiet dragon noise calm ησυχία'
            },
            {
                id: 'quiz', art: 'question', name: 'Quiz of the Week', tier: 'elite', feature: 'quizOfTheWeek',
                line: 'The quiz show comes to our class!',
                how: ['Read, listen, choose a picture or fix a sentence.', 'Right answers win Gold, and a brave try wins Gold too.', 'The best score of the show wins a star.', 'The Quiz Champion wins a treasure.'],
                see: ['familiar'], keys: 'quiz game show κουίζ'
            },
            {
                id: 'training-grounds', art: 'target', name: 'Training Grounds', tier: 'elite', feature: 'storyWeavers',
                line: 'Four games we win together.',
                how: ['Share your clue in the Torn Map.', 'Write a book in Story Weavers.', 'Pass the Speaking Stone at the Round Table.', 'Catch the magpie in the Vanishing Hoard.', 'Two wins can bring the whole class half a star.'],
                see: ['special-quests'], keys: 'training grounds torn map story weavers word of the day round table vanishing hoard magpie παιχνίδια'
            },
            {
                id: 'special-quests', art: 'vault', name: 'Special Quests', tier: 'pro', feature: 'calendar',
                line: 'Some lessons hide a special challenge.',
                how: ['Fill the Vocabulary Vault, or keep the Unbroken Chain going.', 'Finish it together and win stars and Gold.'],
                see: ['training-grounds'], keys: 'vocabulary vault grammar guardians chain saga sketch'
            },
            {
                id: 'campfire', art: 'flame', name: 'Campfire and Ember Oaths', tier: 'pro', feature: 'heroCampfire',
                line: 'We sit around the fire and remember our day.',
                how: ['Our words glow in the fire.', 'You can make a small promise.', 'Keep it, and a star joins our class sky.'],
                see: ['hero-of-the-day'], keys: 'campfire oath promise star-ember φωτιά'
            }
        ]
    }
];

export const GUIDE_CHAPTERS = { teacher: TEACHER_CHAPTERS, class: CLASS_CHAPTERS };

// Special pages ---------------------------------------------------------------
// `entry` is where a press leads: an entry id in the same audience.

export const LESSON_ROUTE = [
    { art: 'tower', title: 'Open the class', text: 'The app follows today\'s schedule, so your class is already chosen.', entry: 'follow-schedule' },
    { art: 'star', title: 'Give stars as it happens', text: 'Tap a child, a virtue, and one to three stars.', entry: 'award-stars' },
    { art: 'note', title: 'Set the next quest', text: 'Near the end, pin the homework and check who was here.', entry: 'quest-assignment' },
    { art: 'medal', title: "Crown today's Hero", text: 'One press, then write today\'s page or keep it for later.', entry: 'hero-of-the-day' },
    { art: 'flame', title: 'Close by the fire', text: 'Two quiet minutes together, if you like.', entry: 'campfire' }
];

export const THREE_RACES = [
    { art: 'map', name: 'Team Quest', who: 'Class against class', when: 'Every month', crown: 'Ceremony of the Month', entry: 'team-quest' },
    { art: 'crown', name: "Hero's Challenge", who: 'Student next to student', when: 'Every month, and all year', crown: 'Prodigy of the Month', entry: 'heros-challenge' },
    { art: 'castle', name: 'Guild Hall', who: 'House against house', when: 'The whole school year', crown: 'Grand Guild Ceremony', entry: 'guild-hall' }
];

export const NAMES_APART = [
    { a: 'Hero of the Day', aNote: 'every lesson, by fair turn', aEntry: 'hero-of-the-day', b: 'Prodigy of the Month', bNote: 'every month, by stars', bEntry: 'ceremony' },
    { a: 'Hall of Heroes', aNote: 'this year\'s Heroes of the Day', aEntry: 'hall-of-heroes', b: 'Hall of Prodigies', bNote: 'each month\'s Prodigy', bEntry: 'prodigies-trophies' },
    { a: "Hero's Boon", aNote: 'a classmate\'s gift, half a star', aEntry: 'heros-boon', b: 'Teacher Boon', bNote: 'your gift, 2 stars', bEntry: 'teacher-boon' },
    { a: 'Hero Seals', aNote: 'milestones, no reward', aEntry: 'hero-seals', b: 'Treasures', bNote: 'from the Market, pay Gold in sets', bEntry: 'satchel' }
];

export const HEADER_KEYS = [
    { art: 'tower', name: 'Class picker', entry: 'follow-schedule' },
    { art: 'compass', name: 'This guide' },
    { art: 'dragon', name: 'Quiet Dragon', note: 'if turned on', entry: 'quiet-dragon' },
    { art: 'wand', name: 'Quest Remote', entry: 'quest-remote' },
    { art: 'sundial', name: 'Projector', entry: 'projector' },
    { art: 'gear', name: 'Settings', entry: 'settings' }
];

export const CLASS_DAY = [
    { art: 'cottage', title: 'Arrive', text: 'Your hero is waiting on the screen.', entry: 'heros-challenge' },
    { art: 'star', title: 'Shine', text: 'Speak English, help a friend, try the hard thing.', entry: 'virtues' },
    { art: 'purse', title: 'Collect', text: 'Every star is Gold too. Save it, spend it or share it.', entry: 'star-gold' },
    { art: 'crown', title: 'Celebrate', text: 'A Hero of the Day, a finished bounty, a crowned Prodigy!', entry: 'ceremony' }
];

export const PLAN_TIERS = [
    {
        tier: 'starter', name: 'Starter', art: 'star', line: 'A beautiful star classroom.',
        entries: ['award-stars', 'team-quest', 'heros-challenge', 'great-rescue', 'ceremony', 'market', 'bounties', 'team-maker', 'fair-picker', 'hero-duels', 'hero-seals', 'projector', 'quiet-dragon', 'greenhouse']
    },
    {
        tier: 'pro', name: 'Pro', art: 'castle', line: 'Adds houses, a calendar and the class diary.',
        entries: ['guild-hall', 'fortunes-wheel', 'hero-classes', 'skill-tree', 'calendar', 'special-quests', 'scholars-scroll', 'starfall', 'adventure-log', 'hero-of-the-day', 'campfire', 'ember-oaths', 'quest-remote', 'attendance', 'family-portal']
    },
    {
        tier: 'elite', name: 'Elite', art: 'jewels', line: 'The Quest writes and paints with you.',
        entries: ['quiz', 'training-grounds', 'familiars', 'seasonal', 'avatar-forge', 'weekly-report', 'school-office']
    }
];
