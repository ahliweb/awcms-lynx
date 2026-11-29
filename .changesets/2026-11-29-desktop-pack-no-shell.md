---
bump: patch
type: fix
impact: internal
---

# Desktop pack runs lynxtron-builder without a shell

`apps/desktop/scripts/pack.ts` no longer spawns `lynxtron-builder` with `shell: true` on Windows. It runs the local bin through the Bun executable (`bun x`), a real executable on every platform, so the artifact-name overrides are passed as arguments instead of being re-parsed by a shell. Found by the first OpenGrep scan of the security leg (rule `javascript.lang.security.audit.spawn-shell-true`, PR #36).
