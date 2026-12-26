// features/heroForge/mirrorAtHome.js: the Mirror of Many Faces in the Family Portal. Choices are kept on this
// device until the one save, so a child can leave and come back. The server (functions/livingHero/mirror.js)
// paints the portrait and spends the Mirror; every save has a number, so a lost answer never spends two.
import { openHeroForge } from './forge.js';
import { KEEP_GREEK } from './keepWords.mjs';

const draftKey = (id) => `gcq-mirror-${id}`;
const read = (id) => { try { return JSON.parse(localStorage.getItem(draftKey(id))) || {}; } catch { return {}; } };
const write = (id, draft) => { try { if (draft) localStorage.setItem(draftKey(id), JSON.stringify(draft)); else localStorage.removeItem(draftKey(id)); } catch { /* private window: nothing is kept */ } };
const reasonOf = (error) => error?.details?.reason || '';
const newNumber = () => globalThis.crypto?.randomUUID?.() || Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10).padEnd(8, '0')).join('-');

/**
 * @param {{ studentId:string, name:string, greek:boolean, call:(name:string, data:object)=>Promise<object>, closed?:()=>void }} o
 * @returns {Promise<'open'|'saved'|'none'>} 'saved': the last save did reach the school although its answer was lost
 */
export async function openMirrorAtHome({ studentId, name, greek, call, closed }) {
    let draft = read(studentId); const now = await call('openFamilyMirror', { studentId, op: draft.op || '' });
    if (now.done) { write(studentId, null); return 'saved'; }
    if (!now.mirrors) return 'none';
    let seen = now.avatar || '';
    await openHeroForge({
        name, hero: draft.hero || now.hero || null, made: draft.hero ? draft.made : null, standing: now.standing, owned: now.owned || [], wardrobe: now.wardrobe || [], treasures: now.treasures || [], stars: now.stars, kept: now.hero || null, closed, mirror: { words: greek ? KEEP_GREEK : null, before: { avatar: now.avatar, hero: now.hero } },
        changed: (hero, made) => { draft = { ...draft, hero, made }; write(studentId, draft); },
        save: async (hero) => {
            const op = draft.op || newNumber(); draft = { hero, op }; write(studentId, draft); let answer;
            try { answer = await call('saveFamilyMirror', { studentId, op, hero, seen }); } catch (error) {
                const reason = reasonOf(error); if (reason === 'changed') { seen = error.details.avatar || ''; throw Object.assign(new Error(reason), { reason, before: { avatar: error.details.avatar, hero: error.details.hero } }); }
                if (reason) throw Object.assign(new Error(reason), { reason });
                // The answer was lost, or the school could not be reached: ask what happened before anyone tries again.
                const after = await call('openFamilyMirror', { studentId, op }).catch(() => null); if (!after?.done) throw error; answer = after;
            }
            write(studentId, null); draft = {}; return answer;
        }
    });
    return 'open';
}
