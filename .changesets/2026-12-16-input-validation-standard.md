---
bump: patch
type: docs
impact: internal
---

# Input validation and sanitization standard

Adds the internal input validation and sanitization standard (DL-190, DL-191) as a reference page with its Indonesian mirror, so every new field, backend call parameter, deep link and external link in the client template is checked against server-side allow-list validation, output encoding and negative tests.

- New page `docs/input-validation-and-sanitization.md` (with its Indonesian mirror) and entries in `docs/README.md` and `docs/README.id.md`.
- New rule 12 in `AGENTS.md` and `AGENTS.id.md` pointing to the page.
- No code, test, dependency, CI or host-contract change. Gaps found by a read-only audit are tracked in a separate issue.
