# Managed Codex cloud only

Apply this file only when explicit execution metadata (e.g. `provider: cloud`) confirms a managed Codex cloud executor attached to this task, including via desktop. A container, `/workspace` or desktop alone proves nothing. Local execution, ordinary CI, other hosts and uncertain cases receive no workflow or Git authorization here. Follow current user instructions and applicable repository rules.

## Code changes

Current user instructions override these defaults. Planning and read-only requests authorize no edits. The owner preauthorizes the following without further approval, excluding separate deployments.

1. Complete the task and run appropriate checks.
2. Fetch latest `origin/main`. Preserve all work, resolve conflicts carefully and rerun affected checks after integration.
3. Commit only task changes with a clear message. Exclude secrets, generated artifacts and private files.
4. Integrate into local `main` and push normally to `origin/main`. Never force-push main or discard others' commits. If upstream advances, fetch, integrate, verify and retry. A PR or alternate branch alone is insufficient.
5. Verify the commit on `origin/main`, then delete only temporary local and remote branches created for this task and fully merged into main. Protect main and other agents' active branches.
6. Report commit and checks or the concrete delivery blocker. Never silently change targets.

Keep `AGENTS.md` tracked for fresh clones.
