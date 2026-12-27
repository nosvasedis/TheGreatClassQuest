import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the confirmation card keeps the ids showModal fills', () => {
    const template = read('templates/modals/base.js');
    for (const id of ['confirmation-modal', 'modal-icon-container', 'modal-title', 'modal-message', 'modal-cancel-btn', 'modal-confirm-btn']) {
        assert.match(template, new RegExp(`id="${id}"`), id);
    }
    assert.match(template, /class="gcq-confirm pop-in" data-tone="default" role="alertdialog"/);
});
