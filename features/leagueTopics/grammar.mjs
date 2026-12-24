// features/leagueTopics/grammar.mjs — which grammar each Quest League works on. Pure, tested.
// Each id is a Grammar Forge pattern (features/grammarForge); the labels are short enough for a chip.
// A league has its own patterns ("fresh") and can go back to those of the three leagues before it.
import { LEAGUE_KEYS, getLeagueKey } from '../trainingGrounds/leagueKey.mjs';

export const GRAMMAR_LABELS = Object.freeze({
    articles: 'a / an / the', plurals: 'Plurals', this_that: 'this, that, these, those', be: 'am / is / are',
    have_got: 'have got', can: 'can / can’t', possessives: 'my, your, his, ’s', prepositions: 'in, on, under, at',
    imperatives: 'Imperatives and Let’s', there_is: 'there is / there are', present_simple: 'Present simple',
    present_continuous: 'Present continuous', pronouns: 'I / me / mine', countables: 'some, any, much, many',
    questions: 'Questions: who, what, where…', past_be: 'was / were', past_simple: 'Past simple', comparatives: 'Comparatives and superlatives',
    obligation: 'must, have to, should', future: 'will / going to', past_continuous: 'Past continuous', used_to: 'used to',
    may_might: 'may / might', present_perfect: 'Present perfect', conditionals: 'Conditionals (if…)', connectors: 'Linking words',
    gerunds: '-ing or to…', past_perfect: 'Past perfect', question_tags: 'Question tags', passive: 'The passive',
    relatives: 'who, which, that, where', both_either: 'both / either / neither', tenses: 'All the tenses',
    reported: 'Reported speech', wish: 'I wish / If only', causative: 'have something done',
    modal_perfect: 'must have, should have', preferences: 'would rather / prefer'
});

const FRESH = Object.freeze({
    prejunior: [],
    juniorA: ['articles', 'plurals', 'this_that', 'be', 'have_got', 'can', 'possessives', 'prepositions', 'imperatives'],
    juniorB: ['there_is', 'present_simple', 'present_continuous', 'pronouns', 'countables', 'questions'],
    a: ['past_be', 'past_simple', 'comparatives', 'obligation', 'future'],
    b: ['past_continuous', 'used_to', 'may_might', 'present_perfect', 'conditionals', 'connectors', 'gerunds'],
    c: ['past_perfect', 'question_tags', 'passive', 'relatives', 'both_either', 'tenses'],
    d: ['reported', 'wish', 'causative', 'modal_perfect', 'preferences']
});

/** How many leagues back a class revises. */
const REACH_BACK = 3;
const topic = (id) => ({ id, label: GRAMMAR_LABELS[id] });

/** The grammar a league may tap or be asked about: its own patterns first, then the earlier leagues', newest first. */
export function leagueGrammar(league) {
    const at = LEAGUE_KEYS.indexOf(getLeagueKey(league));
    const fresh = FRESH[LEAGUE_KEYS[at]].map(topic);
    const earlier = [];
    for (let i = at - 1; i > 0 && i >= at - REACH_BACK; i -= 1) earlier.push(...FRESH[LEAGUE_KEYS[i]].map(topic));
    return { fresh, earlier };
}

export function leagueGrammarIds(league) {
    const { fresh, earlier } = leagueGrammar(league);
    return [...fresh, ...earlier].map((t) => t.id);
}
