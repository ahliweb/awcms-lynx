---
bump: patch
type: docs
impact: internal
---

# Agent-approval UX research for the Lynx client

Issue #27. Completes the research that draft PR #28 started: how a client-only Lynx app could show an approval request produced by a backend and send an explicit decision, without any new host capability, dependency or backend work.

Tracker status (owner decision of 2026-11-29): the research is accepted as a proposal and #27 is closed when this document is merged. Any implementation is a new issue opened after review and Gate 9; nothing here is a feature issue or a gate approval.

- `docs/openbot-hermes-reference-2026-11-25.md` (and its Indonesian mirror) now holds mock states (pending, approved, denied, expired, disconnected, plus unknown and revoked), a synthetic payload, the no-automatic-replay rule, a check against the client contract, secure storage and #22, a platform and backend availability table that keeps build, device or emulator and live backend apart, a negative matrix (N-01 to N-12), an evidence and gap matrix, and the status of every reference.
- Concepts only: no third-party code, assets or skills, no new dependency. Every item is a proposal; unverified claims are marked.
- No code, test or API behaviour changed.
