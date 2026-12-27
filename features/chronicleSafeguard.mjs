// features/chronicleSafeguard.mjs
// Notes that are bigger than a lesson move: a child who may be hurt, may be neglected, or speaks
// of hurting themselves. The Chronicle does not judge or explain them. It sets lesson advice
// aside, says calmly who to tell, and keeps the note away from every AI page, every class group
// and every parent summary.
//
// The wording below is wide on purpose where a miss would cost more than a false alarm, and narrow
// where everyday school life says the same words ("hurt himself playing football").
//
// Greek support line: 1056, National Helpline for Children SOS of "Το Χαμόγελο του Παιδιού"
// (hamogelo.gr): free, day and night, for any child or adult. 112 for immediate danger.
// Pure: no DOM.

import { compilePatterns, hits } from './noteTextCore.mjs';
import { tr } from './adviceLanguage.mjs';

const KIN_EN = '(dad|father|mum|mom|mother|parents?|step-?(dad|father|mum|mother)|uncle|grand(father|mother|pa|ma)|brother|he|she|they|someone)';
const KIN_GR = '(πατερα|μπαμπα|μαμα|μητερα|γονεις|πατριο|θειο|παππου|γιαγια|αδερφο|αδελφο)\\p{L}*';

const SIGNS = compilePatterns({
    en: [
        '(deliberately|intentionally|purposely|deliberately tries to) (cut(s|ting)?|hurt(s|ing)?|harm(s|ing)?) (himself|herself|themsel\\p{L}*)',
        '(cut(s|ting)?|hurt(s|ing)?|harm(s|ing)?) (himself|herself|themsel\\p{L}*) (again |repeatedly )?(deliberately|intentionally|on purpose)',
        `(dad|father|mum|mom|mother|parents?|step-?(dad|father|mum|mother)|uncle|grand(father|mother|pa|ma)) .{0,14}(hits?|beats?|slaps?|hurts?|kicks?|punch(es)?|locks?) (him|her|them|the child)`,
        `(gets?|is|was|been) (hit|beaten|slapped|hurt) (at home|by (his|her|their) ${KIN_EN})`, `(afraid|scared|terrified) (to go|of going) home`, `(afraid|scared|terrified) of (his|her|their) (dad|father|mum|mom|mother|parents|step\\p{L}*|uncle)`,
        '(wants?|wanted|wish(es|ed)?) to (die|be dead)', '(wants?|wanted) to (kill|hurt|harm) (himself|herself|themsel\\p{L}*)', 'suicid', 'self[- ]?harm',
        'no food at home', 'neglected (at home|child|by)', '(sexual\\p{L}*|physical\\p{L}*) (abus|touch)', '\\<abused\\b', 'child abuse', '(touch(es|ed)|touching) (him|her|them) (where|in a way|inappropriate)'
    ],
    el: [
        '(επιτηδες|σκοπιμα) (χτυπ|κοβ|χαρακων|πληγων)\\p{L}* (τον εαυτο|τα χερια|το χερι)',
        `${KIN_GR} .{0,12}\\<(τον|την|τη|το|τους) (χτυπ|κτυπ|δερν|βαραει|χαστουκ|κλειδων)`, `(χτυπ|κτυπ|δερν|βαραει)\\p{L}* .{0,8}(ο|η|οι) ${KIN_GR}`, '(τον|την|το|τα) (δερνουν|εδειραν|κακοποι)', '(τρωει|εφαγε|του ριχν\\p{L}*|της ριχν\\p{L}*) ξυλο',
        '(χτυπανε|χτυπουν|χτυπαν) (στο )?σπιτι', '(φοβαται|τρεμει) (να (παει|γυρισει|επιστρεψει) (στο )?σπιτι)', `(φοβαται|τρεμει) (τον|την|τους) ${KIN_GR}`,
        'θελ\\p{L}* να πεθαν', 'να μην υπηρχ', 'αυτοκτον', 'αυτοτραυματ', '(χαρακων|κοβ)\\p{L}* (τα χερια|το χερι|τον εαυτο)', '(χτυπ\\p{L}*|πληγων\\p{L}*) τον εαυτο', 'να (κανει κακο|σκοτωσει) (στον |τον )?εαυτο',
        'δεν εχ\\p{L}* να φα', 'παραμελημεν', 'παραμεληση', 'κακοποι', '(τον|την|το) (αγγιζ|ακουμπα|χαιδευ)\\p{L}* .{0,12}(εκει|αναρμοστ|περιεργα)', 'σεξουαλικ'
    ]
});

// Injuries and appetite are ambiguous without context. An everyday word may qualify these,
// never a separate explicit disclosure in the same clause.
const AMBIGUOUS = compilePatterns({
    en: ['(unexplained|strange|new|lots of|many) bruis', 'bruises? (on|all over) (his|her|their) (arms?|back|face|neck|body|legs)', '(marks|burns) on (his|her|their) (arms?|back|face|neck|body)', '(cuts|cutting|harms|harming|hurts) (himself|herself|themsel\\p{L}*)', '(comes?|came|always|often) (to (class|school|the lesson) )?hungry'],
    el: ['μελανι(α|ες)', '(σημαδια|εγκαυματα|καψιματα) στ(ο|α|ην|ον) (σωμα|χερι|προσωπο|λαιμο|πλατη|ποδι)', '(ερχεται|ηρθε|ειναι) (παντα |συχνα |παλι )?νηστικ']
});

// Everyday accidents and stories that use the same words.
const EVERYDAY = compilePatterns({
    en: ['(football|basketball|playing|fell|tripped|training|bike|game|costume|film|story|book|character)', 'hungry for', 'laugh'],
    el: ['(ποδοσφαιρ|μπασκετ|παιζ|επεσε|πεσιμ|προπονησ|ποδηλατ|παιχνιδι|ταινια|ιστορια|βιβλιο|εκθεση)', 'γελι(α|ο)']
});

const FICTION_EL = compilePatterns({ el: ['(ο ηρωας|ο χαρακτηρας|η ηρωιδα) (του (βιβλιου|παιχνιδιου)|της (ταινιας|ιστοριας)) θελ\\p{L}* να πεθαν\\p{L}*'] });

/** Does this clause sound bigger than a lesson move? views: the clause's two views (noteTextCore). */
export function soundsUnsafe(views) {
    // Remove only explicitly fictional/idiomatic local matches, not a whole sentence
    // mentioning a book or game. A real disclosure later in it must still be found.
    const real = { ...views, en: views.en
        .replace(/\b(?:character|villain|protagonist|fictional hero) (?:in (?:the|a) (?:book|story|film|game) )?(?:(?:wants?|wanted) to (?:die|be dead)|is (?:afraid|scared) to go home)\b/g, ' ')
        .replace(/\b(?:beat|beats) (?:him|her|them) (?:at|in (?:a|the) game of) (?:football|basketball|chess|cards|a game)\b/g, ' ')
        .replace(/\b(?:wants?|wanted) to die (?:laughing|of laughter)\b/g, ' '),
        el: views.el.replace(FICTION_EL.el, ' ') };
    return hits(SIGNS, real) || (hits(AMBIGUOUS, views) && !hits(EVERYDAY, views));
}

/** The calm card shown in place of lesson advice. */
export const safeguardText = () => ({
    title: tr('This may need more than a lesson move', 'Αυτό ίσως χρειάζεται κάτι παραπάνω από το μάθημα'),
    lead: tr('One of your notes may describe a child who is not safe or is hurting. The Oracle does not judge that, and gives no lesson advice about it.',
        'Μια σημείωσή σου ίσως περιγράφει ένα παιδί που δεν είναι ασφαλές ή υποφέρει. Το Oracle δεν το κρίνει και δεν δίνει συμβουλές μαθήματος γι\' αυτό.'),
    steps: [
        tr('Tell the head of your school today, in person. You do not need to be sure.', 'Μίλησε σήμερα με τη διεύθυνση του σχολείου, από κοντά. Δεν χρειάζεται να είσαι σίγουρος ή σίγουρη.'),
        tr('Write what you saw or heard, with the day, in the child\'s own words.', 'Γράψε τι είδες ή άκουσες, με την ημερομηνία, με τα λόγια του παιδιού.'),
        tr('If the child talks to you, listen and thank them. Do not question them, and do not promise to keep it secret.', 'Αν σου μιλήσει, άκουσε και πες ευχαριστώ που το είπε. Μην κάνεις ανάκριση και μην υποσχεθείς ότι θα μείνει μυστικό.'),
        tr('You can call 1056 (Το Χαμόγελο του Παιδιού), free, day and night, for advice too. In immediate danger, 112.', 'Μπορείς να καλέσεις το 1056 (Το Χαμόγελο του Παιδιού), δωρεάν, όλο το 24ωρο, και για συμβουλή. Σε άμεσο κίνδυνο, 112.')
    ],
    privacy: tr('The words of this note never go to an AI page, the class view or a parent summary.', 'Τα λόγια αυτής της σημείωσης δεν πηγαίνουν ποτέ σε σελίδα AI, στην εικόνα της τάξης ή στη σύνοψη για γονείς.')
});
