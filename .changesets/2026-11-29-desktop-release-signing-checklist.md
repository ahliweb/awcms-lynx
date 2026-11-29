---
bump: minor
type: feature
impact: public
---

# Desktop packaging labels unsigned builds and documents the signing release checklist

Issue #17. An unsigned installer cannot be told apart from a tampered one, and a template cannot hold a product's signing identity (ADR-0001 D2). So `pack` now refuses to let an unsigned build look like a release, and the signing work a derived product must do is a written checklist instead of a TODO in a config file.

- `bun run --cwd apps/desktop pack` runs the new `apps/desktop/scripts/pack.ts` (decision in the unit-tested `pack-plan.ts`): with no signing identity it builds with `identity=null`, names the artifacts `*-UNSIGNED.*` and warns; with `AWCMS_DESKTOP_RELEASE=1` and no identity it fails; on macOS an identity without notarisation credentials fails instead of silently downgrading, and a present identity turns on hardened runtime and notarisation.
- `electron-builder.yml`: the `identity: null` line and the TODOs are replaced by comments; the identity now comes from the derived product's CI environment.
- `apps/desktop/README.md`: signed/UNSIGNED table, the trade-off of the wrapper, secrets handling, per-release checklist (Developer ID, notarisation, hardened runtime, Authenticode, `SHA256SUMS`, SBOM, provenance attestation).
- `docs/status.md` and `docs/deployment.md` (with Indonesian mirrors) state what is verified (the decision logic) and what is not (a real signed build).
- `apps/desktop` typecheck also covers `scripts/`.
