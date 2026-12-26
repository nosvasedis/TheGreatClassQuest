import test from 'node:test';
import assert from 'node:assert/strict';
import { createMessageDrafts } from '../features/parent/messageDrafts.mjs';

test('a newer draft revision survives an older reply even when text returns to the same words', () => {
    const m = createMessageDrafts(), e = m.select('user','student','thread','A');
    m.write(e,'Draft'); const send = m.begin(e);
    assert.equal(m.begin(e), null);
    m.write(e,'New'); m.write(e,'Draft');
    assert.equal(m.finish(send,true),false);
    assert.equal(e.text,'Draft'); assert.equal(e.pending,false);
    const b = m.select('user','student','thread','B');
    assert.equal(b.text,''); m.write(b,'Different');
    assert.equal(m.select('user','student','thread','A'),e);
    assert.equal(m.finish(m.begin(e),true),true);
    assert.equal(b.text,'Different');
});

test('student, login and compose topic never inherit another draft and stale callbacks cannot clear their values', () => {
    const m = createMessageDrafts(), a = m.select('u','s','compose','question');
    m.write(a,'Private'); const req = m.begin(a);
    assert.equal(m.select('u','s','compose','absence').text,'');
    assert.equal(m.select('u','s','thread','question').text,'');
    const b = m.select('u','other','compose','question'); m.write(b, 'B');
    assert.equal(m.finish(req,true),false); assert.equal(b.text,'B');
    assert.equal(m.select('other','other','compose','question').text,'');
    m.clear(); assert.notEqual(m.select('u','s','compose','question'),a);
});