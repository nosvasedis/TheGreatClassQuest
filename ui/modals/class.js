// /ui/modals/class.js
import '../../styles/desk.css';
import { showAnimatedModal, hideModal } from './base.js';
import { closeOnEscape } from '../deskKeys.mjs';
import { paintClassLogo } from '../classLogoRender.js';

export function openCreateClassModal(options = {}) {
    const form = document.getElementById('add-class-form');
    if (form) form.reset();

    const logoInput = document.getElementById('class-logo');
    const logoButton = document.getElementById('logo-picker-btn');
    const suggestions = document.getElementById('class-name-suggestions');
    const generateButton = document.getElementById('generate-class-name-btn');
    const levelSelect = document.getElementById('class-level');

    if (logoInput) logoInput.value = '📚';
    if (logoButton) paintClassLogo(logoButton, '📚');
    if (suggestions) suggestions.innerHTML = '';

    if (levelSelect && options.league) {
        levelSelect.value = options.league;
        levelSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (generateButton) generateButton.disabled = !levelSelect?.value;

    closeOnEscape('create-class-modal', { close: hideModal, hasWork: () => Boolean(document.getElementById('class-name')?.value.trim()) });
    showAnimatedModal('create-class-modal');
    requestAnimationFrame(() => document.getElementById(levelSelect?.value ? 'class-name' : 'class-level')?.focus());
}


