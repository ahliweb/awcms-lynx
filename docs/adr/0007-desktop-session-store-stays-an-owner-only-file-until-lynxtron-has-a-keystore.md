🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](0007-desktop-session-store-stays-an-owner-only-file-until-lynxtron-has-a-keystore.id.md)

# ADR-0007 — The desktop session store stays an owner-only file until Lynxtron has a keystore

- **Status:** Proposed (decision recorded with the pull request that closes issues #13 and #14; becomes Accepted when that pull request is merged by a maintainer)
- **Date:** 29 November 2026
- **Decision maker:** ahliweb maintainers (review of the pull request)
- **Related:** ADR-0003 D4, ADR-0004 D1; `apps/desktop/README.md`; issues #13, #14

## Context

The desktop host's `secureStorage` is a JSON file in the per-user app-data directory. Lynxtron 0.0.30 (the pinned version) exposes no `safeStorage`, keyring, keychain, DPAPI or any encrypt/credential API: its `apis/` typings contain none, and the package has no such runtime module. So the file cannot be encrypted with a key from the OS keystore without something new. The stored bearer is a staff token (120 minutes) or a customer `cs_` token (30 days, sliding). Two weaknesses were found: a corrupt file was renamed to `.corrupt` and kept, so a token could outlive sign-out; and the file is readable by any process of the same user, by backups and by disk images.

## Decision

**D1.** The desktop host keeps an owner-only app file and keeps reporting `secureStorage: 'app-file'` (ADR-0003 D4). It is **not encrypted at rest**; the threat table, the status page and the settings screen say so. `os-keyring` stays reserved for a host that really uses a keystore.

**D2.** A file that cannot be parsed is deleted, never kept: the host logs one line (without content) and starts empty, so the user signs in again. A `.corrupt` copy left by an earlier version is removed on the next load. If removal fails, the file is blanked.

**D3.** No new dependency and no native helper is added now. Encryption at rest is deferred until Lynxtron exposes a keystore API, or a derived product that needs it adds an OS-keystore native module through Lynxtron's AutoLink mechanism and reports `os-keyring` (see `apps/desktop/README.md`).

**D4.** A non-persisted session by default for the desktop customer profile is **not** adopted in this template. It would change the contract's behaviour (every restart signs the user out) and is a product decision; a derived product may choose it.

## Options compared

| Option | Advantages | Disadvantages |
| --- | --- | --- |
| A. Native keystore module (AutoLink): Keychain, Credential Manager | Real protection against same-user file readers, backups and images | New native dependency per OS, build/signing complexity, cannot be verified on the Linux CI used here, long-term maintenance |
| B. Encrypt in JavaScript with a key stored next to the file or in the bundle | No dependency | Security theatre: the key sits where the file does, so it defeats nothing and invites a false "secure" label |
| **C. Owner-only file plus hardening (chosen)** | No new dependency; honest label; removes the `.corrupt` leak; testable on any OS | Same-user processes, backups and disk images can still read the bearer until it expires or is revoked |
| D. Non-persisted desktop session | No token on disk at all | Sign-in on every launch; behaviour change for the customer profile; product decision |

Security: C leaves the residual risk of A/B stated openly (MITRE T1552.001). Performance and scalability: unaffected. Maintainability: C is a small, pure-Node change with unit tests. Accessibility, SEO, UI/UX: unchanged (D would add a sign-in on each launch). Compatibility: the host contract and its test vectors do not change. Operational complexity: lowest for C. Long term: the decision is revisited when the pinned Lynxtron gains a keystore API.

## Consequences

- The residual limit remains in `docs/status.md`; issue #13 item 2 stays open until a keystore is available.
- The host's sign-out and corrupt-file behaviour is pinned by `apps/desktop/src/main/__tests__/secret-store.test.ts`.
