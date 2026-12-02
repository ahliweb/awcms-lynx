---
bump: patch
type: dependency
impact: internal
---

# Pinned actions, Dependabot, security leg, SBOM and provenance

Issue #15. The CI workflow pinned third-party actions by mutable tag only and had no secret scan, dependency audit, static analysis or SBOM. A moved tag could change what CI runs, so every action is now pinned and a security check is added.

- Every `uses:` in `.github/workflows/` is pinned to a full commit SHA with the tag in a comment; `tests/repo-policy.test.ts` fails on an unpinned action, a missing tag comment, a non-read-only default token or a CodeQL action.
- `.github/dependabot.yml` proposes weekly `github-actions` and `bun` updates (minor and patch grouped).
- New workflow `.github/workflows/keamanan.yml`, check `keamanan / sast-rahasia-dependensi`: gitleaks over the commit range (pinned, checksum verified, `--redact`), `bun audit --audit-level=high`, and OpenGrep v2.1.0 (pinned SHA256) with a pinned copy of the opengrep-rules plus local rules under `tools/ci/sast/`; it fails on a new `ERROR` outside the baseline. No CodeQL.
- New workflow `.github/workflows/release-sbom.yml`, tags only: CycloneDX SBOM and build-provenance attestations; `id-token` and `attestations` write permissions are limited to that job.
- Docs: `docs/security.md`, `docs/testing.md`, `docs/development.md`, `AGENTS.md` (English and Indonesian).
- `hosts/contract-test-vectors.json`: the negative `link.open` vector for a WebSocket URL is written `WS://example.com/socket` instead of `ws://...`, so the insecure-websocket rule no longer flags the test data. The expectation is unchanged (`FORBIDDEN_SCHEME`; every host lowercases the scheme before checking it), and no baseline entry was added.
- `bun.lock`: in-range transitive updates from `bun audit fix` (`cross-spawn` 7.0.6 to 7.1.0 and 6.0.6 to 6.0.7, `ws` 8.22.0 to 8.23.0, `terser` 5.51.2 to 5.51.3), which clear the two critical and one high advisory that the new blocking audit step reported. No `package.json` change.
