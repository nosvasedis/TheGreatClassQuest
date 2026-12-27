// ui/adviceLanguageSwitch.js
// The "English | Ελληνικά" switch of the Chronicles: one press, remembered on this computer.
// It changes what the Oracle and the Class Chronicle say; notes are read in both languages anyway.
// Importing this module restores the choice, so every page that advises imports it first.
// Styles: .advice-lang in styles/chronicle.css.

import { ADVICE_LANGUAGES, adviceLanguage, setAdviceLanguage } from '../features/adviceLanguage.mjs';

const KEY = 'gcq_advice_language';

try { setAdviceLanguage(localStorage.getItem(KEY)); } catch { /* a private window starts in English */ }

export function languageSwitchHtml() {
    const now = adviceLanguage();
    return `<div class="advice-lang" role="group" aria-label="Language of the advice">${ADVICE_LANGUAGES.map((l) => `<button type="button" data-advice-language="${l.id}" lang="${l.id}" aria-label="${l.label}" aria-pressed="${l.id === now}"><span>${l.label}</span><span class="advice-lang__short">${l.short}</span></button>`).join('')}</div>`;
}

/** For a click handler: true when the press changed the language, so the page draws itself again. */
export function takeLanguagePress(event) {
    const button = event.target.closest?.('[data-advice-language]');
    if (!button || button.dataset.adviceLanguage === adviceLanguage()) return false;
    setAdviceLanguage(button.dataset.adviceLanguage);
    try { localStorage.setItem(KEY, adviceLanguage()); } catch { /* it still holds until the page closes */ }
    return true;
}
