---
bump: patch
type: dependency
impact: internal
---

# Close 13 dependency advisories inside the declared ranges

`bun audit` reported 49 advisories on `main` (2 critical, 33 high). Thirteen of them already have a fixed release that every dependent accepts, so `bun audit fix` raises only the lockfile. No `package.json` range changes.

- `cross-spawn` 7.0.6 to 7.1.1 and 6.0.6 to 6.0.8: two critical and four high advisories, all about command or argument injection on Windows.
- `parse5` 8.0.1 to 8.1.1 (with `entities` 9.0.0 for it alone), `dompurify` 3.4.17 to 3.5.0 and `ws` 8.22.0 to 8.23.0: one high advisory each.
- `semver` 7.7.4 to 7.8.6, 6.3.1 to 6.3.2 and 5.7.2 to 5.7.3, and `terser` 5.51.2 to 5.51.3: moderate.
- Still open: 26 high advisories in the desktop packaging chain (22 of them in `tar` 7) that are fixed only in a major version its dependents do not accept. Issue #37 tracks that decision.
