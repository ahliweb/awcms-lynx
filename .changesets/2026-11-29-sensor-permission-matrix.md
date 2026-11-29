---
bump: patch
type: docs
impact: internal
---

# Sensor permission and covert-collection prevention matrix

Issue #29. Records, from the repository itself, which permissions each Lynx client target declares or could reach, where default-deny is evidenced and where it is only unverified, and how to check with synthetic data that nothing is collected without a visible, user-initiated, revocable feature.

Tracker status (owner decision of 2026-11-29): the research is accepted as a proposal and #29 is closed when this document is merged. Any implementation is a new issue opened after review and Gate 9; nothing here is a feature issue or a gate approval.

- New research page `docs/research-sensor-permission-matrix-2026-11-29.md` (with its Indonesian mirror): permission evidence per target (iOS, Android, HarmonyOS, Web, macOS and Windows), a proposed default-deny specification, clipboard, file, notification-preview, screenshot and keyboard-cache surfaces, synthetic checks S-01 to S-12 mapped to OWASP MASVS and MASTG, a gap register G-01 to G-10 that reuses the owners of #13, #14, #16, #18 and #27, and the status of every reference.
- Concepts only: no real personal data, no covert monitoring, no new dependency, no host capability. Unverified targets and claims are marked.
- No code, test, header or manifest changed.
