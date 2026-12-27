# The database moved to Europe; the files did not

The Firestore database moved from `nam5` (USA) to `europe-west1`, next to the Cloud Functions
(confirmed by Nasos, 2026-12-25). `FIRESTORE_DATA_EPOCH` in `constants.js` matches it, so every
device dropped its old offline copy once.

The tool that did it, its tests and the full runbook were removed on 2026-12-27, together with the
tool that moved the functions to 2nd gen. **Neither may be run again:** undoing the finished move
would bring back the copy of that night and lose everything saved since. Both are in the git history.

If the database is ever replaced again, change `FIRESTORE_DATA_EPOCH` with it.

## Files: why they stayed

Moving the files does much less for speed than moving the database. Pictures are fetched once,
then the browser and the app's own picture cache keep them. It also ends "free":

| | Stay in `us-central1` | Move to `europe-west1` |
|---|---|---|
| Cost today | $0 (inside Always Free) | about $0.10/month (storage $0.006 + downloads $0.08 + operations) |
| Cost at 10 schools | probably still $0 | about $1/month |
| Speed | first view of a picture ~0.1–0.2 s slower | first view faster; later views are cached either way |
| Work | none | new bucket, copy 1,796 files, rewrite 1,760 links, code changes |

## Moving the files later (optional)

1. Create bucket `the-great-class-quest-eu` in `europe-west1` and link it to Firebase. Same
   CORS settings, uniform access, storage rules deployed to both buckets (`firebase.json`
   storage targets).
2. Copy all files bucket-to-bucket. Metadata is kept: `firebaseStorageDownloadTokens`,
   `Cache-Control`, `contentType`. Check every file's size, CRC32C and token against the
   original.
3. Rewrite the links with the same read-only, copy, compare pattern. In every string field,
   `/v0/b/the-great-class-quest.firebasestorage.app/` becomes `/v0/b/the-great-class-quest-eu/`.
   The tokens stay the same, so every new link works at once. `sourceFingerprint` is rewritten
   the same way, so it stays consistent.
4. Code: `constants.js` + `scripts/write-config.js` (`storageBucket`), the functions'
   `storage.bucket()` / `getStorage().bucket()` get an explicit bucket name, the storage proxy
   worker (`FIREBASE_STORAGE_BUCKET` + allowlist), `scripts/migrate-avatars.cjs`,
   `tools/year-end-recovery.html`. The service worker's picture cache matches any bucket
   already.
5. Keep the old bucket untouched for 30+ days (old links in browser caches, the PWA picture
   cache, shared PDFs), then delete it.
