// features/parent/mirror.js: the way into the Mirror of Many Faces from the family's letter (the picture is heroPlate.js).
import { firstName, getSnapshot, isGreek, tr } from './helpers.js';

/** Opens the Mirror for the one child of this family login. */
export async function openMirror(button, notify) {
    if (button.getAttribute('aria-busy') === 'true') return; button.setAttribute('aria-busy', 'true'); const snapshot = getSnapshot();
    try {
        const [{ openMirrorAtHome }, { functions, httpsCallable }] = await Promise.all([import('../heroForge/mirrorAtHome.js'), import('../../firebase.js')]);
        const call = window.__gcqMirrorPreview || (async (name, data) => (await httpsCallable(functions, name, { timeout: 60000 })(data)).data);
        const how = await openMirrorAtHome({ studentId: snapshot.studentId, name: firstName(snapshot.studentName), greek: isGreek(), call });
        if (how === 'saved') notify(tr('Your new hero is already saved.', 'Ο νέος σου ήρωας έχει ήδη αποθηκευτεί.'), 'success'); else if (how === 'none') notify(tr('This Mirror has already been used.', 'Αυτός ο Καθρέφτης έχει ήδη χρησιμοποιηθεί.'), 'info');
    } catch (error) {
        console.error('The Mirror could not open:', error); notify(tr('The Mirror could not open. Please try again.', 'Ο Καθρέφτης δεν άνοιξε. Δοκιμάστε ξανά.'), 'error');
    } finally { button.removeAttribute('aria-busy'); }
}
