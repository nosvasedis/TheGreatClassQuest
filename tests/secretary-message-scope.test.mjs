import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMessageDrafts } from '../features/parent/messageDrafts.mjs';

const source = readFileSync(new URL('../features/secretaryConsole.js', import.meta.url), 'utf8');
function harness() {
    let thread = { id: 'A', studentId: 'student-a' }, user = 'office', epoch = 0, field, response;
    const sends = [];
    const state = { get: () => user, getSessionRevision: () => epoch };
    const getActiveThread = () => thread;
    const setBusyState = (button, pending) => { button.disabled = pending; };
    const document = { getElementById: id => id === 'secretary-message-text' ? field : id === 'secretary-message-type' ? { value: 'school-message' } : field.button };
    const postCommunicationMessage = payload => { sends.push(payload); return new Promise(resolve => { response = resolve; }); };
    const deps = { createMessageDrafts, state, getActiveThread, setBusyState, document, postCommunicationMessage, showToast: () => {} };
    const helpers = source.slice(source.indexOf('const officeDrafts ='), source.indexOf('let listenersWired'));
    const handler = source.slice(source.indexOf("        if (event.target.id === 'secretary-message-form')"), source.indexOf("        if (event.target.id === 'secretary-school-name-form')"));
    const api = new Function(...Object.keys(deps), helpers + '\nreturn {wireOfficeDraft, officeDrafts, officeFields, submit: async event => {'+handler+'}}')(...Object.values(deps));
    function draw(id = thread.id) {
        if(field) api.officeDrafts.write(api.officeFields.get(field),field.value);
        thread = { id, studentId:'student-'+id };
        const button = { disabled: false };
        field = { value:'', button };
        field.form = { id:'secretary-message-form', querySelector: sel => sel === '#secretary-message-text' ? field : button };
        api.wireOfficeDraft({querySelector: () => field});
    }
    function write(value) { field.value = value; api.officeDrafts.write(api.officeFields.get(field),value); }
    draw();
    return { sends, draw, write, current:()=>field, send:()=>api.submit({target:field.form,preventDefault(){}}), ack:()=>response(), newLogin:()=>{epoch++;draw();} };
}

test('Office A sends once, a live redraw stays busy, switching to B and late completion preserves B', async () => {
    const h = harness();
    h.write('first'); const first=h.send();
    h.draw('A'); assert.equal(h.current().button.disabled,true);
    await h.send(); assert.equal(h.sends.length,1);
    h.draw('B'); assert.equal(h.current().value,'');
    h.write('B private'); h.ack(); await first;
    assert.equal(h.sends[0].threadId,'A'); assert.equal(h.current().value,'B private');
    assert.equal(h.current().button.disabled,false);
    h.draw('A'); assert.equal(h.current().value,'');
});

test('same thread edits while sending, and new session, survive stale completion', async () => {
    const h=harness(); h.write('old'); const first=h.send(); h.write('new');
    h.draw(); h.ack(); await first; assert.equal(h.current().value,'new');
    const second=h.send(); h.newLogin(); h.write('fresh'); h.ack(); await second;
    assert.equal(h.current().value,'fresh');
});
