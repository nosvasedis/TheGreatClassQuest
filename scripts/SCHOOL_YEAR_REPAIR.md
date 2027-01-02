# School-year repair (support only)

A “missing score records before close” warning calls for a **scores-only preview for the reporting school**, not a rollover or a migration. This local CLI is never called by the app. It requires an authorized Firebase CLI login; do not send credentials, reports containing school data, or student records to support chat.

1. Independently confirm the Firebase **project ID**, exact lowercase **school ID**, and **closing year** against the support request and school administration. Do not copy IDs from another school's example. The example below is fictitious; replace its values.
2. From the repository root, with the locked dependencies installed (`npm ci`), run in Bash:

   ```sh
   export GCQ_FIREBASE_PROJECT=demo-repair
   export GCQ_SCHOOL_ID=school-b
   export GCQ_CLOSING_YEAR=2030-2031
   node scripts/backfill-school-year-data.cjs --dry-run
   ```

3. Check the printed project/school/year, mode and counts. Stop if unexpected. On an approved maintenance window, repeat with the **literal** confirmation for the reviewed values, for example:

   ```sh
   node scripts/backfill-school-year-data.cjs --apply=demo-repair/school-b/2030-2031/scores
   ```

   The requested year must match the school's existing active year. A missing score with conflicting or malformed student enrollment is flagged for review before any write, not silently retagged. A legacy student with no year uses the verified active year. Only missing `student_scores` are created. Existing scores are never reset, even if another writer creates a score between the scan and the write. A concurrent create stops the run; preview again. Re-run the preview and the school's close preflight to verify. No argument also means preview. An absent, unregistered or inactive target is refused; the explicitly named founding school may predate the registry, in which case at least one class must already exist under that exact project's founding-school root.

## Historical full backfill is a separate operation

Do **not** choose this to fix missing scores. It may explicitly initialize a missing year state and writes the active/planned school years and rollover state, tags unassigned historical records, creates missing scores and synchronizes parent-link class IDs. Take a verified backup and independently confirm school-year boundaries and the scope of any untagged history first. Use a maintenance window: this operation is incremental, not atomic. After an interruption inspect the state and preview before resuming.

In addition to the three environment variables above, set `GCQ_NEXT_YEAR`, `GCQ_CLOSING_START_DATE`, `GCQ_CLOSING_END_DATE`, `GCQ_NEXT_START_DATE` and `GCQ_NEXT_END_DATE` for the two adjacent school years (dates in YYYY-MM-DD). Preview with `node scripts/backfill-school-year-data.cjs --full-backfill --dry-run`. Only after checking the preview, use `node scripts/backfill-school-year-data.cjs --full-backfill --apply=demo-repair/school-b/2030-2031/full` with the actual reviewed project, school and year.
