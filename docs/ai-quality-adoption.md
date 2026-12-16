🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](ai-quality-adoption.id.md)

# AI output quality and external concept adoption

## Metadata

- Version: v1.0.0
- Last updated: 2026-12-16
- Changeset: Add task-specific evidence-first quality guidance

## Scope and status

AWCMS family client-app template (LynxJS/ReactLynx): iOS, Android, HarmonyOS, Web and desktop hosts; client only, no backend, database or secrets. Documentation proposal only; no upstream code, dependency, script or runtime behavior is imported. Follow AGENTS.md and the ADRs in `docs/adr`. This is a local applicability profile, not a skill registry or permission grant.

## Applicable checks

Review native and mobile reflow, touch targets, focus where supported, accessibility semantics, loading, offline and error states, and real navigation. Treat deep-link targets as untrusted input: accept only routes registered in the app and reject others; verify by test, not by prior research. Preserve the ReactLynx stack.

- Before work: identify the task, evidence, existing design or architecture, and authorization. For UI without approved direction, label the result a draft; do not impose generic visual rules or introduce an alternate stack.
- For applicable UI and copy: verify actual behavior, truthful content, meaningful visual hierarchy, keyboard and accessibility, responsive layouts, and permission, error and loading states. For code comments preserve rationale, invariants, legal notices and safety constraints; do not edit executable code in comment-only reviews.
- For applicable API and cloud work: verify the contract, input validation, authorization, data isolation, retries and timeouts, secret handling and negative tests using approved tools. No new runtime or provider without approval.
- For reference analysis, use abstract patterns and original assets; do not clone protected expression. No unapproved external data, paid compute or vendor installers.

## Evidence gate

Report PASS / FAIL / NOT RUN / N/A per applicable check with requirement, command or artifact, environment, severity and remediation. N/A requires a rationale. A required FAIL or NOT RUN blocks readiness. Run the repository-native lint, build and tests and the relevant visual, accessibility, security or contract tests; never weaken existing checks. Independent review and required CI precede merge; no auto-approval or production deployment. This docs change has not run product tests. Future implementation remains subject to the development flow in AGENTS.md rule 11 (gate 9 before build, gate 15 before release) and the repository's required checks; this note makes no gate decision.

## Public references and licensing

Concept-only adoption: nothing is imported. No code, skill, file or text from these sources is copied; repositories without a licence file are all-rights-reserved and are not reused.

- [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop): MIT (Miqdad Badjuber, 2026); seven skills reviewed as concepts only.
- [3D Engineering Video](https://github.com/davidalfasunarna/3d-engineering-video-claude-skills): GPL-3.0; reviewed as concepts only.
- [`davidalfasunarna/social-media`](https://github.com/davidalfasunarna/social-media) (MIT) is cited only as a concept reference; [`davidalfasunarna/http-deep-linking`](https://github.com/davidalfasunarna/http-deep-linking) is empty (0 bytes) and offers no implementation evidence.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) as criteria references. ISO/IEC 25010 (software product quality) is named only as a quality vocabulary reference, not a certification claim. Before any vendor import: pin the revision, audit dependencies and licence, retain notices and record provenance.

## Changelog

### 2026-12-16 - v1.0.0

- Add task-specific evidence-first quality guidance.
