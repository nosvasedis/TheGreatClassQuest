// features/adviceLanguage.mjs
// The language the Chronicles advise in: English or Greek, chosen by the teacher with one press.
// Notes are always read in both; this is only about what the Oracle says back. The choice is kept
// by ui/adviceLanguageSwitch.js. Pure: no DOM, no storage, so the reading engines can use it.
//
// Greek advice is written about "το παιδί", so it never has to guess a child's gender.

let language = 'en';

export const ADVICE_LANGUAGES = [
    { id: 'en', label: 'English', short: 'EN' },
    { id: 'el', label: 'Ελληνικά', short: 'ΕΛ' }
];

export const adviceLanguage = () => language;

export function setAdviceLanguage(id) {
    language = id === 'el' ? 'el' : 'en';
    return language;
}

/** The English or the Greek wording, by the teacher's choice. */
export const tr = (en, el) => (language === 'el' && el ? el : en);

/** The label of anything that carries label and labelEl (a theme, a domain, a passion). */
export const labelOf = (thing) => tr(thing?.label || '', thing?.labelEl || '');

/** A label inside a sentence. English lowers it; Greek keeps the accent marks right by itself. */
export const inSentence = (thing) => {
    const text = typeof thing === 'string' ? thing : labelOf(thing);
    return /^I\b/.test(text) ? text : text.charAt(0).toLocaleLowerCase(language) + text.slice(1);
};

/** The locale for dates inside advice. */
export const adviceLocale = () => (language === 'el' ? 'el-GR' : 'en-GB');

/** One line for the end of an AI request, so a Greek page is written in natural Greek. */
export function answerLanguageLine({ audience = 'teacher' } = {}) {
    if (language !== 'el') return '';
    const to = audience === 'parent'
        ? 'Address the family politely (πληθυντικός ευγενείας).'
        : 'Speak to the teacher in the singular, as a warm colleague.';
    return `\n\nLANGUAGE: write the whole page in natural, correct modern Greek, headings included (translate the section names given above). ${to} Refer to the child by first name or as "το παιδί" and avoid words that assume a gender unless the notes make it plain. Keep in English every English word, sentence frame or example that will be said to the child, and the note references such as [N3].`;
}
