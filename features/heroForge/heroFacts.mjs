// features/heroForge/heroFacts.mjs: small facts about a student and their Living Hero. Pure and light: screens that
// only need to know whether there is a hero to show load this, not the whole catalogue.

/** Is the picture shown for this student the one of their Living Hero? Then the hero may come alive. */
export const hasLivingHero = (student) => Boolean(student?.livingHero && student.avatar && student.avatar === student.livingPortrait);
/** What the school's records say about a student and a hero shows: class, level, guild. */
export const standingOf = (student, score) => ({ heroClass: student?.heroClass || '', heroLevel: Number(score?.heroLevel) || 0, guildId: student?.guildId || '' });
