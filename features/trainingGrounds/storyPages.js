// /features/trainingGrounds/storyPages.js — the days a class wrote Story Weavers pages.
// The other three games keep a dated log on the class document; a page's date lives on the page
// itself, in the open book or in a finished one. This reads both, so "this week" and "this month"
// count all four games the same way. Read only.
import { db, collection, getDocs, query, where } from '../../firebase.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';

const millis = (value) => (typeof value?.toMillis === 'function' ? value.toMillis() : 0);

/** Pages written since a date, newest first: [{ createdAt, sentence, word }]. */
export async function readStoryPages(classId, since) {
    const from = since.getTime();
    const pagesOf = async (path) => (await getDocs(query(collection(db, path), where('createdAt', '>=', since)))).docs.map((d) => d.data());
    const [open, books] = await Promise.all([
        pagesOf(`${PUBLIC_DATA_PATH}/story_data/${classId}/story_history`),
        getDocs(query(collection(db, `${PUBLIC_DATA_PATH}/completed_stories`), where('classId', '==', classId)))
    ]);
    const finished = books.docs.filter((d) => millis(d.data().completedAt) >= from);
    const bound = await Promise.all(finished.map((d) => pagesOf(`${PUBLIC_DATA_PATH}/completed_stories/${d.id}/chapters`)));
    return [...open, ...bound.flat()]
        .map((p) => ({ createdAt: p.createdAt, sentence: String(p.sentence || ''), word: String(p.word || '') }))
        .sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
}
