// features/learnerStages.mjs
// What is normal at each Quest League, so a worry is weighed against the child's age and not
// against an ideal. Based on the can-do descriptions of Cambridge English for young learners
// (Pre A1, A1, A2) and the ages of QUEST_LEAGUE_DEFINITIONS (constants.js).
//
//   can      what most children of this league are working on
//   notYet   what is still early to expect: not a worry yet
//   early    themes and facets that are often just "still growing" here
//
// These are guides for a Greek classroom, not a test. Pure data.

import { tr } from './adviceLanguage.mjs';

const STAGES = {
    'pre-junior': {
        can: ['Understands with pictures, songs and gestures, and says single words and short set phrases.', 'Καταλαβαίνει με εικόνες, τραγούδια και κινήσεις, και λέει λέξεις και μικρές έτοιμες φράσεις.'],
        notYet: ['Reading and writing whole sentences, sitting for more than ten minutes, or speaking alone in front of the class.', 'Ανάγνωση και γραφή ολόκληρων προτάσεων, πάνω από δέκα λεπτά σε μια θέση, ή ομιλία μπροστά στην τάξη.'],
        early: ['reading', 'writing', 'spelling', 'grammar', 'independence', 'organisation', 'greek', 'shy', 'energetic', 'letter-mix', 'greek-letters', 'single-words', 'focus', 'materials']
    },
    'junior-a': {
        can: ['Knows the letters and their sounds, reads and copies familiar words, follows simple instructions.', 'Ξέρει τα γράμματα και τους ήχους τους, διαβάζει και αντιγράφει γνωστές λέξεις, ακολουθεί απλές οδηγίες.'],
        notYet: ['Correct spelling of new words, full written sentences without a model, or steady attention for a whole lesson.', 'Σωστή ορθογραφία σε νέες λέξεις, γραπτές προτάσεις χωρίς υπόδειγμα, ή σταθερή προσοχή σε όλο το μάθημα.'],
        early: ['spelling', 'by-sound', 'silent-double', 'letter-mix', 'greek-letters', 'writing', 'short-texts', 'single-words', 'grammar', 'third-s', 'articles', 'greek', 'organisation', 'word-by-word-reading']
    },
    'junior-b': {
        can: ['Reads short sentences, spells its own name and simple words, says a few sentences about itself.', 'Διαβάζει μικρές προτάσεις, γράφει το όνομά του και απλές λέξεις, λέει λίγες προτάσεις για τον εαυτό του.'],
        notYet: ['Reliable -s in "he goes", spelling by pattern, or a text of its own without a model.', 'Σταθερό -s στο «he goes», ορθογραφία με μοτίβα, ή δικό του κείμενο χωρίς υπόδειγμα.'],
        early: ['by-sound', 'silent-double', 'letter-mix', 'third-s', 'articles', 'questions', 'short-texts', 'joining', 'single-words', 'tense-mix', 'organisation']
    },
    a: {
        can: ['Writes simple sentences about itself, reads a short picture story, says what it likes and why.', 'Γράφει απλές προτάσεις για τον εαυτό του, διαβάζει μια μικρή εικονογραφημένη ιστορία, λέει τι του αρέσει και γιατί.'],
        notYet: ['Linking ideas across a paragraph, or using the past without mistakes.', 'Σύνδεση ιδεών σε παράγραφο, ή χρήση του παρελθόντος χωρίς λάθη.'],
        early: ['silent-double', 'third-s', 'articles', 'questions', 'joining', 'tense-mix', 'prepositions']
    },
    b: {
        can: ['Describes a picture or a day in several sentences and follows instructions with more than one step.', 'Περιγράφει μια εικόνα ή μια μέρα με αρκετές προτάσεις και ακολουθεί οδηγίες με περισσότερα βήματα.'],
        notYet: ['The present perfect in free speech, or long texts without a plan.', 'Present perfect στον ελεύθερο λόγο, ή μεγάλα κείμενα χωρίς σχέδιο.'],
        early: ['articles', 'questions', 'joining', 'present-perfect', 'prepositions']
    },
    c: {
        can: ['Tells and writes a short story, joins ideas with and, but, because, then, and talks about things it has done.', 'Λέει και γράφει μια μικρή ιστορία, συνδέει ιδέες με and, but, because, then, και μιλάει για πράγματα που έχει κάνει.'],
        notYet: ['Steady choice between the past and the present perfect.', 'Σταθερή επιλογή ανάμεσα στον past και τον present perfect.'],
        early: ['present-perfect', 'prepositions', 'articles']
    },
    d: {
        can: ['Writes connected paragraphs, gives reasons, and understands the main points of a text on a familiar topic.', 'Γράφει συνδεδεμένες παραγράφους, δίνει λόγους και καταλαβαίνει τα κύρια σημεία ενός κειμένου σε γνωστό θέμα.'],
        notYet: ['An essay in exam style without a plan or a model.', 'Μια έκθεση σε ύφος εξετάσεων χωρίς σχέδιο ή υπόδειγμα.'],
        early: ['present-perfect', 'prepositions']
    }
};

const KEY = { 'pre-junior': 'pre-junior', 'junior a': 'junior-a', 'junior b': 'junior-b', a: 'a', b: 'b', c: 'c', d: 'd' };

/** The stage of a Quest League name ("Junior A", "B"); null when the class has none. */
export function stageOf(league) {
    const key = KEY[String(league || '').trim().toLowerCase().replace(/\s+/g, ' ')];
    if (!key) return null;
    const s = STAGES[key];
    return { id: key, can: tr(...s.can), notYet: tr(...s.notYet), early: s.early };
}

/** True when a theme or a facet is something children of this league are often still growing into. */
export function stillGrowing(league, themeId, facetIds = []) {
    const stage = stageOf(league);
    if (!stage) return false;
    // A facet is more exact than its theme: "present perfect" is late even where grammar is not.
    return facetIds.length ? facetIds.every((id) => stage.early.includes(id)) : stage.early.includes(themeId);
}

/** The reassuring line beside such a worry. */
export function stageLine(league, themeId, facetIds = []) {
    if (!stillGrowing(league, themeId, facetIds)) return '';
    return tr(`Often still growing in Quest League ${league}. Teach it and enjoy it; it is not a warning sign by itself.`,
        `Στο Quest League ${league} συχνά ωριμάζει ακόμη. Δίδαξέ το με χαρά· από μόνο του δεν είναι σημάδι ανησυχίας.`);
}

export const STAGE_IDS = Object.keys(STAGES);
