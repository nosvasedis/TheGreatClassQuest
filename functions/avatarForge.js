'use strict';

const crypto = require('node:crypto');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');
const { shopAiImage } = require('./shop/ai');

// The option lists and prompt builder live in avatarForgeRecipe.mjs so the modal and
// this callable can never disagree about what a teacher may pick.
let recipeModule = null;
function loadRecipe() {
  if (!recipeModule) recipeModule = import('./avatarForgeRecipe.mjs');
  return recipeModule;
}

// Bumped when the callable understands a new recipe shape; the modal repaints in the
// browser when an older deployment answers.
const FORGE_VERSION = 2;

// A Living Hero is a small recipe (livingHero/recipe.mjs); the browser uses the same rules.
let heroRecipe = null;
const loadHeroRecipe = () => (heroRecipe ||= import('./livingHero/recipe.mjs'));

const MAX_IMAGE_BYTES = 1024 * 1024;

// Portraits are immutable per download token: every save mints a fresh token, so a
// URL never points at changed bytes. Cache them hard so the browser and CDN stop
// re-fetching on every render. Keep this value identical to AVATAR_IMAGE_CACHE_CONTROL
// in constants.js (client-side fallback).
const PORTRAIT_CACHE_CONTROL = 'public, max-age=31536000, immutable';

function parseImageDataUrl(value) {
  const match = String(value || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i);
  if (!match) throw new HttpsError('invalid-argument', 'The portrait was not a valid image.');
  const contentType = match[1].toLowerCase();
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(contentType)) {
    throw new HttpsError('invalid-argument', 'Save the portrait as PNG, WebP, or JPEG.');
  }
  const bytes = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    throw new HttpsError('invalid-argument', 'The portrait must be an image under 1 MiB.');
  }
  return { contentType, bytes };
}

async function uploadPortrait(studentId, bytes, contentType, name = 'avatar') {
  const extension = contentType === 'image/webp' ? 'webp' : (contentType === 'image/jpeg' ? 'jpg' : 'png');
  const path = `avatars/${studentId}/${name}.${extension}`;
  const { getStorage } = require('firebase-admin/storage');
  const bucket = getStorage().bucket();
  const file = bucket.file(path);
  const token = crypto.randomUUID();
  await file.save(bytes, {
    resumable: false,
    metadata: {
      contentType,
      cacheControl: PORTRAIT_CACHE_CONTROL,
      metadata: { firebaseStorageDownloadTokens: token }
    }
  });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

function createAvatarForgeHandlers({ requireStudentManager, requireFeatureEnabled, publicDataPath }) {
  async function forgeStudentAvatar(request) {
    await requireFeatureEnabled('eliteAI');
    const studentId = String(request.data?.studentId || '').trim();
    if (!studentId) throw new HttpsError('invalid-argument', 'Choose a student first.');
    await requireStudentManager(request, studentId);
    const recipeTools = await loadRecipe();
    let recipe;
    try {
      recipe = recipeTools.normalizeForgeRecipe(request.data || {});
    } catch (error) {
      if (error instanceof recipeTools.ForgeRecipeError) throw new HttpsError('invalid-argument', error.message);
      throw error;
    }

    // Every choice already has a concise art description. A separate writer
    // added latency and could override the teacher's carefully chosen traits.
    const finalPrompt = recipeTools.composeForgeImagePrompt(recipe, '');

    let bytes;
    try {
      bytes = await shopAiImage(finalPrompt, recipeTools.FORGE_NEGATIVE_PROMPT, recipeTools.FORGE_IMAGE_OPTIONS);
    } catch (error) {
      console.error('forgeStudentAvatar image failed:', error?.message || error);
      throw new HttpsError('unavailable', 'The Avatar Forge could not paint the portrait. Try again in a moment.');
    }
    if (!Buffer.isBuffer(bytes) || bytes.length < 32 || bytes.length > 4 * MAX_IMAGE_BYTES) {
      throw new HttpsError('unavailable', 'The Avatar Forge returned an unusable portrait. Try again.');
    }
    // FLUX answers with JPEG, SDXL with PNG.
    const imageType = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : 'image/png';
    return { imageDataUrl: `data:${imageType};base64,${bytes.toString('base64')}`, forgeVersion: FORGE_VERSION, recipe };
  }

  async function saveStudentAvatar(request) {
    await requireFeatureEnabled('eliteAI');
    const studentId = String(request.data?.studentId || '').trim();
    if (!studentId) throw new HttpsError('invalid-argument', 'Choose a student first.');
    await requireStudentManager(request, studentId);
    const { contentType, bytes } = parseImageDataUrl(request.data?.imageDataUrl);
    let avatar;
    try {
      avatar = await uploadPortrait(studentId, bytes, contentType);
    } catch (error) {
      console.error('saveStudentAvatar upload failed:', error?.message || error);
      throw new HttpsError('unavailable', 'The portrait could not be stored. Try again in a moment.');
    }
    await getFirestore().doc(`${publicDataPath()}/students/${studentId}`).update({
      avatar,
      updatedAt: FieldValue.serverTimestamp()
    });
    return { avatar };
  }

  // The hero's recipe and its portrait are saved together. The portrait has its own file, so an
  // Enchanted Portrait made earlier is never overwritten and can be brought back (portraitBefore).
  async function saveLivingHero(request) {
    await requireFeatureEnabled('eliteAI');
    const studentId = String(request.data?.studentId || '').trim();
    if (!studentId) throw new HttpsError('invalid-argument', 'Choose a student first.');
    const { student } = await requireStudentManager(request, studentId);
    if (!request.data?.hero || typeof request.data.hero !== 'object') throw new HttpsError('invalid-argument', 'There is no hero to save.');
    // Class clothes, guild and treasures come from the school's records, never from the request.
    const db = getFirestore();
    const studentRef = db.doc(`${publicDataPath()}/students/${studentId}`);
    const scoreRef = db.doc(`${publicDataPath()}/student_scores/${studentId}`);
    const changed = () => new HttpsError('failed-precondition', 'The hero changed while it was being painted. Please try again.', { reason: 'changed' });
    // Old clients omit seen: still protect everything from the manager read onward.
    const expected = Object.hasOwn(request.data, 'seen') ? request.data.seen : student.avatar || '';
    if (expected !== (student.avatar || '')) throw changed();
    const { settleHero, heroKey, normalizeHero } = await loadHeroRecipe();
    const score = await scoreRef.get();
    const livingHero = settleHero(request.data.hero, student, score.exists ? score.data() : {});
    const paintedKey = heroKey(livingHero);
    if (Object.hasOwn(request.data, 'seen') && heroKey(normalizeHero(request.data.hero)) !== paintedKey) throw changed();
    const { contentType, bytes } = parseImageDataUrl(request.data?.imageDataUrl);
    const name = `living-${crypto.randomUUID()}`;
    let avatar;
    try {
      avatar = await uploadPortrait(studentId, bytes, contentType, name);
    } catch (error) {
      console.error('saveLivingHero upload failed:', error?.message || error);
      throw new HttpsError('unavailable', 'The hero could not be stored. Try again in a moment.');
    }
    try {
      return await db.runTransaction(async (tx) => {
        const [liveStudent, liveScore] = await Promise.all([tx.get(studentRef), tx.get(scoreRef)]);
        if (!liveStudent.exists) throw changed();
        const now = liveStudent.data();
        if ((now.avatar || '') !== expected || now.createdBy?.uid !== student.createdBy?.uid ||
            heroKey(settleHero(request.data.hero, now, liveScore.exists ? liveScore.data() : {})) !== paintedKey) throw changed();
        const portraitBefore = now.avatar && now.avatar !== now.livingPortrait ? now.avatar : now.portraitBefore || null;
        tx.update(studentRef, { avatar, livingHero, livingPortrait: avatar, portraitBefore, updatedAt: FieldValue.serverTimestamp() });
        return { avatar, livingHero, portraitBefore };
      });
    } catch (error) {
      // Only a definitive conflict proves this unique upload has no owner. A lost commit reply does not.
      if (error?.details?.reason === 'changed') {
        const ext = contentType === 'image/webp' ? 'webp' : contentType === 'image/jpeg' ? 'jpg' : 'png';
        await dropHeroPortrait(`avatars/${studentId}/${name}.${ext}`).catch(() => {});
      }
      throw error;
    }
  }

  return { forgeStudentAvatar, saveStudentAvatar, saveLivingHero };
}

/** The Mirror of Many Faces keeps its portraits the same way (livingHero/mirror.js). */
async function saveHeroPortrait(studentId, bytes, name) {
  return { avatar: await uploadPortrait(studentId, bytes, 'image/webp', name), path: `avatars/${studentId}/${name}.webp` };
}
async function dropHeroPortrait(path) {
  const { getStorage } = require('firebase-admin/storage');
  await getStorage().bucket().file(path).delete({ ignoreNotFound: true });
}

module.exports = { createAvatarForgeHandlers, saveHeroPortrait, dropHeroPortrait };
