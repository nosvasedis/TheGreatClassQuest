const test = require('node:test');
const assert = require('node:assert/strict');

const EFFECT_TYPES = new Set([
  'self_gold_on_reason',
  'star_bonus_on_reason',
  'classmate_gold_on_reason',
  'guildmate_gold_on_reason',
  'first_of_month_guild_bonus',
  'random_classmate_gold'
]);

test('Patron tree has three gift thresholds and two branches per level', async () => {
  const { HERO_SKILL_TREE, getReasonDisplayName } = await import('../features/heroSkillTree.js');
  const { HERO_CLASSES } = await import('../features/heroClasses.js');

  const tree = HERO_SKILL_TREE.Patron;
  assert.equal(HERO_CLASSES.Patron.reason, 'peer_boon');
  assert.equal(tree.reason, 'peer_boon');
  assert.equal(tree.auraColor, '#e11d48');
  assert.equal(HERO_CLASSES.Patron.theme.accent, tree.auraColor);
  assert.equal(HERO_CLASSES.Patron.bonus, 10);
  assert.equal(getReasonDisplayName('peer_boon'), "Hero's Boon");
  assert.deepEqual(tree.titles, ['Giver', 'Benefactor', 'Grand Patron']);
  assert.equal(tree.levels.length, 3);
  assert.deepEqual(tree.levels.map((level) => level.threshold), [5, 12, 20]);

  for (const level of tree.levels) {
    assert.equal(level.branches.length, 2);
    for (const branch of level.branches) {
      assert.ok(String(branch.id).startsWith('patron_'));
      assert.ok(EFFECT_TYPES.has(branch.effect.type));
      if (branch.secondaryEffect) {
        assert.ok(EFFECT_TYPES.has(branch.secondaryEffect.type));
      }
    }
  }
});

test('Patron path credits the giver without inventing rank stars', async () => {
  const { calculatePatronGiftEffects } = await import('../features/heroClasses.js');

  const nonPatron = calculatePatronGiftEffects({ heroClass: 'Guardian' }, { heroSkills: [], heroLevel: 0, starsByReason: {} });
  assert.equal(nonPatron.applies, false);
  assert.equal(nonPatron.giverGoldBonus, 0);
  assert.equal(nonPatron.extraStarsForReceiver, 0);

  const basePatron = calculatePatronGiftEffects(
    { heroClass: 'Patron' },
    { heroSkills: [], heroLevel: 0, starsByReason: {} }
  );
  assert.equal(basePatron.applies, true);
  assert.equal(basePatron.pathCredit, 1);
  assert.equal(basePatron.skillEventCredit, 1);
  assert.equal(basePatron.creditsPath, true);
  assert.match(basePatron.pathWeekKey, /^\d{4}-W\d{2}$/);
  assert.equal(basePatron.giverGoldBonus, 10);
  assert.equal(basePatron.extraStarsForReceiver, 0);
  assert.equal(basePatron.newReasonStars, 1);
  assert.equal(basePatron.newHeroLevel, 0);
  assert.equal(basePatron.leveledUp, false);
});

test('Patron Open Hand refunds gold to the giver only', async () => {
  const { calculatePatronGiftEffects } = await import('../features/heroClasses.js');

  const result = calculatePatronGiftEffects(
    { heroClass: 'Patron' },
    { heroSkills: ['patron_1a'], heroLevel: 1, starsByReason: { peer_boon: 5 } }
  );
  assert.equal(result.giverGoldBonus, 13);
  assert.equal(result.extraStarsForReceiver, 0);
  assert.equal(result.newHeroLevel, 1);
});

test('Overflowing Heart enlarges the receiver gift, not the Patron totals', async () => {
  const { calculatePatronGiftEffects } = await import('../features/heroClasses.js');
  const { calculateSkillBonus, computeHeroLevel } = await import('../features/heroSkillTree.js');

  const skill = calculateSkillBonus('Patron', ['patron_3b'], 'peer_boon', 1);
  assert.equal(skill.extraGold, 0);
  assert.equal(skill.extraStars, 1);

  const result = calculatePatronGiftEffects(
    { heroClass: 'Patron' },
    { heroSkills: ['patron_3b'], heroLevel: 2, starsByReason: { peer_boon: 19 } }
  );
  assert.equal(result.giverGoldBonus, 10);
  assert.equal(result.extraStarsForReceiver, 1);
  assert.equal(result.newReasonStars, 20);
  assert.equal(result.newHeroLevel, 3);
  assert.equal(result.leveledUp, true);
  assert.equal(computeHeroLevel('Patron', 4), 0);
  assert.equal(computeHeroLevel('Patron', 5), 1);
  assert.equal(computeHeroLevel('Patron', 11), 1);
  assert.equal(computeHeroLevel('Patron', 12), 2);
  assert.equal(computeHeroLevel('Patron', 19), 2);
  assert.equal(computeHeroLevel('Patron', 20), 3);
});

test('Patron star bonus does not apply to other reasons', async () => {
  const { calculateSkillBonus } = await import('../features/heroSkillTree.js');
  const result = calculateSkillBonus('Patron', ['patron_3b'], 'respect', 1);
  assert.equal(result.extraStars, 0);
  assert.equal(result.extraGold, 0);
});

test('Grand Patron purse is break-even gold and gifts the receiver', async () => {
  const { calculatePatronGiftEffects } = await import('../features/heroClasses.js');
  const { getOutwardEffects } = await import('../features/heroSkillTree.js');

  const result = calculatePatronGiftEffects(
    { heroClass: 'Patron' },
    { heroSkills: ['patron_3a'], heroLevel: 3, starsByReason: { peer_boon: 20 } }
  );
  assert.equal(result.giverGoldBonus, 15);
  assert.equal(result.extraStarsForReceiver, 0);

  const outward = getOutwardEffects('Patron', ['patron_3a'], 'peer_boon', 1);
  assert.equal(outward.length, 1);
  assert.equal(outward[0].type, 'classmate_gold_on_reason');
  assert.equal(outward[0].amount, 3);
});

test('HERO_CLASSES and HERO_SKILL_TREE both list Patron last among eight classes', async () => {
  const { HERO_CLASSES } = await import('../features/heroClasses.js');
  const { HERO_SKILL_TREE } = await import('../features/heroSkillTree.js');
  const classNames = Object.keys(HERO_CLASSES);
  const treeNames = Object.keys(HERO_SKILL_TREE);
  assert.equal(classNames.length, 8);
  assert.equal(treeNames.length, 8);
  assert.deepEqual(classNames, treeNames);
  assert.equal(classNames[classNames.length - 1], 'Patron');
});

test('Patron gift branches target the receiver, guild, or first-of-month guild', async () => {
  const { getOutwardEffects } = await import('../features/heroSkillTree.js');

  const kindPurse = getOutwardEffects('Patron', ['patron_1b'], 'peer_boon', 1);
  assert.equal(kindPurse[0].type, 'classmate_gold_on_reason');
  assert.equal(kindPurse[0].amount, 3);

  const guildAlms = getOutwardEffects('Patron', ['patron_2a'], 'peer_boon', 1);
  assert.equal(guildAlms[0].type, 'guildmate_gold_on_reason');
  assert.equal(guildAlms[0].amount, 3);

  const firstMercy = getOutwardEffects('Patron', ['patron_2b'], 'peer_boon', 1);
  assert.equal(firstMercy[0].type, 'first_of_month_guild_bonus');
  assert.equal(firstMercy[0].amount, 7);
});

test('non-Patron paid gift spends 15 Gold, receiver +0.5, no path credit', async () => {
  const { computePeerBoonSettlement, PEER_BOON_COST } = await import('../features/heroClasses.js');
  const result = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 40,
    senderStudent: { heroClass: 'Guardian' },
    senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: {} },
    heroProgressionEnabled: true
  });
  assert.equal(result.ok, true);
  assert.equal(result.goldSpend, PEER_BOON_COST);
  assert.equal(result.giverGoldAfter, 25);
  assert.equal(result.receiverStarDelta, 0.5);
  assert.equal(result.patronGift.applies, false);
  assert.equal(result.patronGift.pathCredit, 0);
});

test('Patron paid gift nets 5 Gold, credits the giver path, keeps giver rank stars off the gift', async () => {
  const { computePeerBoonSettlement } = await import('../features/heroClasses.js');
  const result = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 40,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: { peer_boon: 4 }, totalStars: 12 },
    heroProgressionEnabled: true
  });
  assert.equal(result.ok, true);
  assert.equal(result.goldSpend, 15);
  assert.equal(result.giverGoldAfter, 35);
  assert.equal(result.receiverStarDelta, 0.5);
  assert.equal(result.patronGift.pathCredit, 1);
  assert.equal(result.patronGift.newReasonStars, 5);
  assert.equal(result.patronGift.extraStarsForReceiver, 0);
});

test('Overflowing Heart enlarges the receiver gift to 1.5 without giver rank stars', async () => {
  const { computePeerBoonSettlement } = await import('../features/heroClasses.js');
  const result = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 40,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: ['patron_3b'], heroLevel: 3, starsByReason: { peer_boon: 30 } },
    heroProgressionEnabled: true
  });
  assert.equal(result.ok, true);
  assert.equal(result.giverGoldAfter, 35);
  assert.equal(result.receiverStarDelta, 1.5);
  assert.equal(result.patronGift.extraStarsForReceiver, 1);
});

test('Compassion Token free gift still credits the Patron path', async () => {
  const { computePeerBoonSettlement } = await import('../features/heroClasses.js');
  const monthFree = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 8,
    isMonthFree: true,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: { peer_boon: 2 } },
    heroProgressionEnabled: true
  });
  assert.equal(monthFree.ok, true);
  assert.equal(monthFree.goldSpend, 0);
  assert.equal(monthFree.giverGoldAfter, 18);
  assert.equal(monthFree.patronGift.pathCredit, 1);
  assert.equal(monthFree.patronGift.newReasonStars, 3);

  const stackedFree = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 8,
    freeBoonUses: 2,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: { peer_boon: 2 } },
    heroProgressionEnabled: true
  });
  assert.equal(stackedFree.ok, true);
  assert.equal(stackedFree.usesFreeUse, true);
  assert.equal(stackedFree.goldSpend, 0);
  assert.equal(stackedFree.patronGift.pathCredit, 1);
});

test('locked daily-cap consecutive and self gifts do not credit the Patron path', async () => {
  const { computePeerBoonSettlement } = await import('../features/heroClasses.js');
  const patron = {
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: { peer_boon: 9 } },
    heroProgressionEnabled: true,
    currentGold: 40
  };

  const selfGift = computePeerBoonSettlement({ senderId: 'same', receiverId: 'same', ...patron });
  assert.equal(selfGift.ok, false);
  assert.equal(selfGift.patronGift, undefined);

  const dailyCap = computePeerBoonSettlement({ senderId: 'giver', receiverId: 'receiver', dailyCount: 4, ...patron });
  assert.equal(dailyCap.ok, false);

  const consecutive = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    lastPeerBoonRecipientId: 'receiver',
    ...patron
  });
  assert.equal(consecutive.ok, false);

  const noGold = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 10,
    senderStudent: patron.senderStudent,
    senderScoreData: patron.senderScoreData,
    heroProgressionEnabled: true
  });
  assert.equal(noGold.ok, false);

  const noHeroPath = computePeerBoonSettlement({
    senderId: 'giver',
    receiverId: 'receiver',
    currentGold: 40,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: patron.senderScoreData,
    heroProgressionEnabled: false
  });
  assert.equal(noHeroPath.ok, true);
  assert.equal(noHeroPath.patronGift.applies, false);
  assert.equal(noHeroPath.giverGoldAfter, 25);
});

test('Patron path counts boons given: one a day, two a week', async () => {
  const { computePeerBoonSettlement, calculatePatronGiftEffects, getPatronPathWeekKeyFromDateString } = await import('../features/heroClasses.js');
  const mon = '2026-04-13';
  const thu = '2026-04-16';
  const fri = '2026-04-17';
  const nextMon = '2026-04-20';
  const week = getPatronPathWeekKeyFromDateString(mon);
  assert.equal(week, getPatronPathWeekKeyFromDateString(thu));
  assert.notEqual(week, getPatronPathWeekKeyFromDateString(nextMon));

  const give = (scoreData, dayKey, receiverId = 'receiver-a') => computePeerBoonSettlement({
    senderId: 'giver',
    receiverId,
    currentGold: 40,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: [], heroLevel: 0, ...scoreData },
    heroProgressionEnabled: true,
    weekKey: getPatronPathWeekKeyFromDateString(dayKey),
    dayKey
  });

  // First boon of the week: one step.
  const first = give({ starsByReason: { peer_boon: 4 } }, mon);
  assert.equal(first.patronGift.pathCredit, 1);
  assert.equal(first.patronGift.newReasonStars, 5);
  assert.equal(first.patronGift.newHeroLevel, 1);
  assert.equal(first.patronGift.leveledUp, true);
  assert.equal(first.patronGift.pathDayKey, mon);
  assert.equal(first.patronGift.pathWeekKey, week);
  assert.equal(first.patronGift.pathWeekCredits, 1);
  assert.equal(first.giverGoldAfter, 35);

  const afterMon = { starsByReason: { peer_boon: 5 }, heroLevel: 1, lastPatronPathCreditDay: mon, lastPatronPathCreditWeekKey: week, patronPathWeekCredits: 1 };

  // Same day again: gold and skills still fire, the path does not move.
  const sameDay = give(afterMon, mon, 'receiver-b');
  assert.equal(sameDay.ok, true);
  assert.equal(sameDay.patronGift.pathCredit, 0);
  assert.equal(sameDay.patronGift.skillEventCredit, 1);
  assert.equal(sameDay.patronGift.newReasonStars, 5);
  assert.equal(sameDay.patronGift.leveledUp, false);
  assert.equal(sameDay.patronGift.giverGoldBonus, 10);

  // Next lesson, same week: a second step.
  const secondLesson = give(afterMon, thu);
  assert.equal(secondLesson.patronGift.pathCredit, 1);
  assert.equal(secondLesson.patronGift.newReasonStars, 6);
  assert.equal(secondLesson.patronGift.pathWeekCredits, 2);

  // Third lesson that week: two a week is the most.
  const afterThu = { ...afterMon, starsByReason: { peer_boon: 6 }, lastPatronPathCreditDay: thu, patronPathWeekCredits: 2 };
  const thirdLesson = give(afterThu, fri);
  assert.equal(thirdLesson.patronGift.pathCredit, 0);
  assert.equal(thirdLesson.patronGift.newReasonStars, 6);

  // A new week opens the path again.
  const nextWeek = give(afterThu, nextMon);
  assert.equal(nextWeek.patronGift.pathCredit, 1);
  assert.equal(nextWeek.patronGift.pathWeekCredits, 1);
  assert.equal(nextWeek.patronGift.newReasonStars, 7);

  // A stamp from the old weekly rule (week key, no count) counts as one step this week.
  const legacy = give({ starsByReason: { peer_boon: 3 }, lastPatronPathCreditWeekKey: week }, thu);
  assert.equal(legacy.patronGift.pathCredit, 1);
  assert.equal(legacy.patronGift.pathWeekCredits, 2);

  // A level won is never taken away by a lower stored count.
  const kept = calculatePatronGiftEffects(
    { heroClass: 'Patron' },
    { heroSkills: ['patron_3b'], heroLevel: 3, starsByReason: { peer_boon: 2 }, lastPatronPathCreditDay: mon },
    { dayKey: mon }
  );
  assert.equal(kept.pathCredit, 0);
  assert.equal(kept.newHeroLevel, 3);
  assert.equal(kept.leveledUp, false);
  assert.equal(kept.extraStarsForReceiver, 1);
});

test('Patron path from boon logs: one step a day, two a week', async () => {
  const { summarizePatronPathFromLogDates } = await import('../features/heroClasses.js');

  const sameDay = summarizePatronPathFromLogDates(['2026-04-13', '2026-04-13', '2026-04-13'], new Date(2026, 3, 13));
  assert.equal(sameDay.reasonStars, 1);
  assert.equal(sameDay.giftedThisWeek, true);
  assert.equal(sameDay.thisWeekCredits, 1);
  assert.equal(sameDay.lastDay, '2026-04-13');

  const threeLessons = summarizePatronPathFromLogDates(['2026-04-13', '2026-04-15', '2026-04-17'], new Date(2026, 3, 17));
  assert.equal(threeLessons.reasonStars, 2);
  assert.equal(threeLessons.thisWeekCredits, 2);

  const twoWeeks = summarizePatronPathFromLogDates(['2026-04-13', '2026-04-16', '2026-04-20'], new Date(2026, 3, 20));
  assert.equal(twoWeeks.reasonStars, 3);
  assert.equal(twoWeeks.thisWeekCredits, 1);

  const laterWeek = summarizePatronPathFromLogDates(['2026-04-13'], new Date(2026, 3, 20));
  assert.equal(laterWeek.reasonStars, 1);
  assert.equal(laterWeek.giftedThisWeek, false);
  assert.equal(laterWeek.thisWeekCredits, 0);

  const junk = summarizePatronPathFromLogDates(['', null, 'not a date', '2026-13-01'], new Date(2026, 3, 20));
  assert.equal(junk.reasonStars, 0);
});

test('Patron recount lifts heroes from the old weekly rule and never lowers them', async () => {
  const { recountPatronPath, PATRON_PATH_RULE_VERSION } = await import('../features/heroClasses.js');
  // Old rule: 4 weeks with a gift = 4 points, level 0. Those weeks held 7 giving days (2 capped to 2/week).
  const dates = ['2026-10-05', '2026-10-07', '2026-10-12', '2026-10-14', '2026-10-16', '2026-10-19', '2026-11-02'];
  const lifted = recountPatronPath({ dates, scoreData: { heroLevel: 0, starsByReason: { peer_boon: 4 } }, now: new Date(2026, 10, 3) });
  assert.equal(lifted.pathStars, 6); // W41: 2, W42: 2 (3 days capped), W43: 1, W45: 1
  assert.equal(lifted.heroLevel, 1);
  assert.equal(lifted.leveledUp, true);
  assert.equal(lifted.patch['starsByReason.peer_boon'], 6);
  assert.equal(lifted.patch.patronPathRule, PATRON_PATH_RULE_VERSION);
  assert.equal(lifted.patch.lastPatronPathCreditDay, '2026-11-02');
  assert.equal(lifted.patch.patronPathWeekCredits, 1);

  const keptHigher = recountPatronPath({ dates: ['2026-10-05'], scoreData: { heroLevel: 2, starsByReason: { peer_boon: 14 } } });
  assert.equal(keptHigher.pathStars, 14);
  assert.equal(keptHigher.heroLevel, 2);
  assert.equal(keptHigher.leveledUp, false);

  const nothing = recountPatronPath({ dates: [], scoreData: {} });
  assert.equal(nothing.pathStars, 0);
  assert.equal(nothing.heroLevel, 0);
  assert.equal('lastPatronPathCreditDay' in nothing.patch, false);
});

test('Patron pace over a school year: not too fast, not out of reach', async () => {
  const { calculatePatronGiftEffects, getPatronPathDayKey } = await import('../features/heroClasses.js');

  // Simulates a Patron giving a boon on the given lesson days (Mon=1 ... Fri=5) for `weeks` weeks.
  function weeksToLevels(lessonDays, everyNthWeek = 1, weeks = 34, boonsPerLesson = 1) {
    let score = { heroSkills: [], heroLevel: 0, starsByReason: { peer_boon: 0 } };
    const reachedAt = {};
    const start = new Date(2026, 8, 14); // Monday 14 Sept 2026
    for (let w = 0; w < weeks; w++) {
      if (w % everyNthWeek !== 0) continue;
      for (const dow of lessonDays) {
        const day = new Date(start);
        day.setDate(start.getDate() + w * 7 + (dow - 1));
        const dayKey = getPatronPathDayKey(day);
        for (let b = 0; b < boonsPerLesson; b++) {
          const g = calculatePatronGiftEffects({ heroClass: 'Patron' }, score, { dayKey });
          if (g.pathCredit > 0) {
            score = { ...score, starsByReason: { peer_boon: g.newReasonStars }, heroLevel: g.newHeroLevel,
              lastPatronPathCreditDay: g.pathDayKey, lastPatronPathCreditWeekKey: g.pathWeekKey, patronPathWeekCredits: g.pathWeekCredits };
          }
          for (let lvl = 1; lvl <= score.heroLevel; lvl++) if (!reachedAt[lvl]) reachedAt[lvl] = w + 1;
        }
      }
    }
    return reachedAt;
  }

  // Gives every lesson, 4 boons a lesson, class meets 3 times a week: still capped at 2 a week.
  const greedy = weeksToLevels([1, 3, 5], 1, 34, 4);
  assert.deepEqual(greedy, { 1: 3, 2: 6, 3: 10 });

  // One boon a week (a steady, generous Patron): Giver ~1 month, Benefactor ~3, Grand Patron ~5.
  const weekly = weeksToLevels([2]);
  assert.deepEqual(weekly, { 1: 5, 2: 12, 3: 20 });

  // A boon every other week: two levels in the year; the capstone stays for the most generous.
  const fortnightly = weeksToLevels([2], 2);
  assert.equal(fortnightly[1], 9);
  assert.equal(fortnightly[2], 23);
  assert.equal(fortnightly[3], undefined);

  // The old rule (one point a week, 10/20/30) needed 30 weeks of giving for Grand Patron.
});

test('A paid boon never makes the Patron Gold; free boons keep the full bonus', async () => {
  const { computePeerBoonSettlement, PEER_BOON_COST } = await import('../features/heroClasses.js');
  const base = {
    senderId: 'giver', receiverId: 'receiver', currentGold: 40,
    senderStudent: { heroClass: 'Patron' },
    senderScoreData: { heroSkills: ['patron_1a', 'patron_2a', 'patron_3a'], heroLevel: 3, starsByReason: { peer_boon: 20 } },
    heroProgressionEnabled: true
  };
  const paid = computePeerBoonSettlement(base);
  assert.equal(paid.goldSpend, PEER_BOON_COST);
  assert.equal(paid.patronGift.giverGoldBonus, PEER_BOON_COST); // 10 + 3 + 5 = 18, capped at 15
  assert.equal(paid.giverGoldAfter, 40);

  const plain = computePeerBoonSettlement({ ...base, senderScoreData: { heroSkills: [], heroLevel: 0, starsByReason: {} } });
  assert.equal(plain.patronGift.giverGoldBonus, 10);
  assert.equal(plain.giverGoldAfter, 35);

  const free = computePeerBoonSettlement({ ...base, freeBoonUses: 1 });
  assert.equal(free.goldSpend, 0);
  assert.equal(free.patronGift.giverGoldBonus, 18);
  assert.equal(free.giverGoldAfter, 58);
});

test('Patron recount during a boon: a stale count never lowers the week tally', async () => {
  const { recountPatronPath, patronRecountFingerprint, computePeerBoonSettlement, getPatronPathWeekKeyFromDateString } = await import('../features/heroClasses.js');
  const mon = '2026-12-14';
  const tue = '2026-12-15';
  const thu = '2026-12-17';
  const week = getPatronPathWeekKeyFromDateString(mon);
  const now = new Date(2026, 11, 15);

  // Old-rule hero: gave Monday (week stamp only). The recount reads logs: just Monday.
  const before = { heroLevel: 0, heroSkills: [], starsByReason: { peer_boon: 4 }, lastPatronPathCreditWeekKey: week, lastPeerBoonRecipientId: 'a' };
  const staleDates = [mon];

  // Meanwhile a second boon on Tuesday lands: week tally 2, path 5.
  const second = computePeerBoonSettlement({ senderId: 'giver', receiverId: 'b', currentGold: 40, senderStudent: { heroClass: 'Patron' },
    senderScoreData: before, heroProgressionEnabled: true, weekKey: week, dayKey: tue });
  assert.equal(second.patronGift.pathCredit, 1);
  assert.equal(second.patronGift.pathWeekCredits, 2);
  const live = { ...before, starsByReason: { peer_boon: 5 }, heroLevel: 1, lastPatronPathCreditDay: tue, patronPathWeekCredits: 2, lastPeerBoonRecipientId: 'b' };

  // The transaction sees the score changed since the log read: it must count again.
  assert.notEqual(patronRecountFingerprint(before), patronRecountFingerprint(live));
  assert.equal(patronRecountFingerprint(before), patronRecountFingerprint({ ...before }));

  // Even if a stale count were applied, it keeps the live tally and day.
  const stale = recountPatronPath({ dates: staleDates, scoreData: live, now });
  assert.equal(stale.patch.patronPathWeekCredits, 2);
  assert.equal(stale.patch.lastPatronPathCreditDay, tue);
  assert.equal(stale.pathStars, 5);
  assert.equal(stale.heroLevel, 1);

  // So a third boon on Thursday does not move the path (two a week).
  const afterRecount = { ...live, starsByReason: { peer_boon: stale.pathStars }, heroLevel: stale.heroLevel,
    lastPatronPathCreditDay: stale.patch.lastPatronPathCreditDay, lastPatronPathCreditWeekKey: stale.patch.lastPatronPathCreditWeekKey,
    patronPathWeekCredits: stale.patch.patronPathWeekCredits };
  const third = computePeerBoonSettlement({ senderId: 'giver', receiverId: 'c', currentGold: 40, senderStudent: { heroClass: 'Patron' },
    senderScoreData: afterRecount, heroProgressionEnabled: true, weekKey: week, dayKey: thu });
  assert.equal(third.patronGift.pathCredit, 0);

  // A fresh recount (logs Monday + Tuesday) agrees.
  const fresh = recountPatronPath({ dates: [mon, tue], scoreData: live, now });
  assert.equal(fresh.patch.patronPathWeekCredits, 2);
  assert.equal(fresh.pathStars, 5);
});

