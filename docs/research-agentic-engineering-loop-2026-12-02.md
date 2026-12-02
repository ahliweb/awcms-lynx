🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-agentic-engineering-loop-2026-12-02.id.md)

# Agentic Engineering Loop — AWCMS Lynx: persona-client contract and platform evidence

## Metadata

- Version: v0.2.1
- Last updated: 2026-12-02
- Changeset: added pilot rollback and pass/fail criteria to the candidate pilot section.
- Status: research and reference only. Non-binding: no Gate 9 or Gate 15 decision, no installation, no deployment. Every pilot item below is **proposed**.
- Tracking: [#40](https://github.com/ahliweb/awcms-lynx/issues/40) (stays open).
- Evidence snapshot: `origin/main` was `0fdc4e2f2521773b5131e9dc49f96cb9828efd44` (committed 2026-11-29) when this note was reviewed on 2026-12-02. Only the files named in this note were read; this is not a full code or CI audit.
- Provenance: drafted by an external AI agent as a draft pull request; corrected and reference-checked on 2026-12-02 by an orchestrated AI session. The correction is not a merge approval.
- Authority: repo ADRs, `AGENTS.md` and the internal cross-portfolio standard take precedence over this note.

## Repository disposition (proposed)

Checked against `main` on 2026-12-02:

- This repository is the persona-app client template ([ADR-0001](adr/0001-awcms-lynx-is-the-persona-app-template-repository.md)): no backend, database or secret. It talks to `awcms` (profile `awcms`, staff) or `awcms-one` (profile `awcms-one`, customers) through the documented API.
- Backend calls go through `packages/client`; a screen never calls `fetch`. Every call has a test that pins path, headers and body, and a row in [`backend-integration.md`](backend-integration.md) (`AGENTS.md` rule 2).
- Host capabilities go through the contract in `packages/platform/src/contract.ts` ([ADR-0003](adr/0003-one-host-bridge-contract-for-every-lynx-host.md)).
- [`status.md`](status.md) records what is verified: unit and UI tests and the web and desktop builds ran here; the Android host builds and passes its JVM vectors but has not run on a device; the iOS and HarmonyOS hosts are reference sources; the client was not run against a live backend.
- Owner decision D-1 (20 November 2026, in `status.md`): persona apps stay at proof-of-concept grade.

Proposal: reuse these rules and records unchanged. Backend gaps found by a pilot are raised upstream, not worked around here (`AGENTS.md` rule 10). Any implementation would be a new issue opened after review and Gate 9.

## Candidate pilot (not run)

- Synthetic staff and customer flows through `packages/client`: validate paths, headers, bodies, tenant and actor scope, idempotency, error handling, and that no secret reaches the bundle.
- Report Android device, iOS, HarmonyOS proof-of-concept, web and desktop results separately; never infer success on a target that was not run.
- Template builds and tests are not device evidence.
- Pilot rollback: the pilot is synthetic with no production mutation. Rollback is to stop the pilot run and discard the pilot artifacts and branch; no state needs restoring. Reverting this documentation PR alone does not stop a pilot that has started.
- Pass: each run produces a handoff note with the commit SHA and evidence, per-target results are reported separately, an independent reviewer finds no skipped gate, and no rule, code or dependency changes as a result of the pilot.
- Fail: evidence is missing, a gate is bypassed, a result is inferred for a target that was not run, or a claim has no source. On failure the pilot stops and the findings are recorded in the tracker.

## Evidence and decision status

Labels: VERIFIED means checked directly against the source on 2026-12-02. "Reported" means taken from a secondary source or a search result and not confirmed at the publisher page.

- **Dosen Ngoding article** (retrieved 2026-12-02; no byline, footer credits the site owner). VERIFIED that it describes one loop from requirements interview to retrospective, and that stack selection ("Step 0") is the author's own addition. It runs one ticket per session, and runs unblocked tickets in parallel in sub-agents ("task graph" is this note's paraphrase, not the article's term). It reviews in a clean sub-agent context, scales human review by merge risk, uses stacked diffs, and prefers deterministic feedback (lint, type check, tests, CI).
- **mattpocock/skills.** VERIFIED: commit `fe3b143d813e0d9f0b22531e4e4c5f239745d643` exists (2026-11-30) and the root LICENSE is MIT. AI Hero lists the main skills of the flow; its v1.3 changelog (2026-10-05) records renaming the `CONTEXT.md` convention to `GLOSSARY.md`, while the git commit that renamed the repo's own file (`006a52b`) is dated 2026-09-17. No external source code is copied or installed. Pin provenance and review third-party notices before any later adoption.
- **Research findings.** Cui et al., Management Science (2026), DOI `10.1287/mnsc.2025.00535`: VERIFIED through Crossref: three field experiments, 4,867 developers, +26.08% completed tasks (standard error 10.3%); the abstract says results vary across experiments. METR (Becker et al., 2025): VERIFIED: 16 developers with moderate AI experience on mature projects, 246 tasks, 19% longer completion time. METR update of 2026-02-24: VERIFIED: very weak evidence on effect size and likely selection bias. The three studies differ in setting and outcome; their effect sizes are not comparable. Liu et al., TACL (2024): VERIFIED: performance falls when information sits in the middle of a long context. The statement that no universal 120–150k token threshold exists is this note's own and is not from that paper. Anthropic (2025-09-29): VERIFIED: compaction, structured note-taking and sub-agent architectures. DORA 2025: VERIFIED: "AI's primary role is that of an amplifier, magnifying the strengths of high-performing organizations".
- **PROPOSED:** adaptive context budget calibrated by model, issue and evidence; independent review dimensions; a retrospective-to-guardrail workflow. No policy, benchmark result or production capability is asserted.
- **DEFERRED:** installation, product code, dependency changes, model routing change, global rollout, automatic merge or deploy, and policy changes, pending applicable review.

## Lifecycle mapping and operational method

| Loop | Existing lifecycle mapping | Artifact |
| --- | --- | --- |
| Stack and ownership | 1 | Existing ADR, owner and boundaries |
| Grilling | 1–8 | Open questions, requirements, glossary, ADR, prototype |
| Spec and tickets | 9–10 | Definition-of-ready record, atomic issue, dependency graph |
| Implement | 11 | Test-first vertical slice, diff, tests |
| Review | 12 | Independent spec, standards, security and performance review where applicable |
| Release | 13–17 | Staging and UAT where applicable, Gate 15, evidence, recovery |
| Retro | 18, and after each session | Root cause, proposed guardrail, follow-up issue |

- Small changes use the existing short path only when its criteria are met. No code before Gate 9 where it applies.
- No mega-PR and no automatic merge that conflicts with repo policy. Risk-based human review does not replace required approvals.
- Feature flags and stacked diffs are options only if each part is testable and approved. Testing in production never substitutes for mandatory checks.
- A prototype is a marked, disposable spike, not production code by default.
- Keep the repo's stack and terms; do not create a competing glossary or standard.

## Context, verification and retrospective

- Suggested handoff record: schema version, repository, issue, base and head SHA, stage, approved spec or ADR references, permitted files and actions, changed files, actual test commands and results, failures, open questions, next action, approval status.
- Store references rather than sensitive session content. Validate live references and scope when resuming. Never infer approval from a summary.
- Use a fresh reviewer context pinned to the diff and the spec.
- Use deterministic tests, lint and CI for mechanical violations rather than longer prompts. Shrink-only baselines apply only where the repo allows them.
- Retro findings return to the lifecycle step that owns them and require re-review where relevant.

## Risk and controls

| Risk | Control | Evidence |
| --- | --- | --- |
| Untrusted content or skill | Treat as data; least privilege; pin and review | Provenance and adversarial test |
| Context loss | Adaptive budget; verified handoff | Resume scenario; stale SHA rejected |
| Scope creep | Issue boundary; isolated worktree | Diff and negative test |
| False test claim | Independent verification | Exact command, exit status, commit SHA |
| Security regression | Threat and control trace; deny by default | Negative test and CI |
| Irreversible change | Risk gate; recovery proof | Approved decision; restore or rollback |
| Data exposure | Redaction, purpose limitation, retention | Synthetic privacy test |

## Pilot measurement

- Compare matched issue strata: risk, complexity, codebase familiarity, model and tool, date.
- Record lead time, human review time, first-pass acceptance, rework, escaped defects, security regressions, context resets, handoff failures, token cost, equivalent API cost (kept separate from billed cost), change failure and recovery.
- Do not use lines of code or issue count alone. Baseline and thresholds need an owner decision; no gains are invented. Report missing data and confounders. Pilot only when authorized.

## Standards and references

Applicability mapping, not certification. Edition status of ISO standards is **reported by secondary sources (publisher listings and search results), not verified at the iso.org page**, which refused automated access (HTTP 403) on 2026-12-02.

- NIST SSDF 1.1 (SP 800-218, final, February 2022): VERIFIED.
- ISO/IEC 42001:2023: reported.
- ISO/IEC 27001:2022: not verified in this review.
- ISO/IEC 27002:2022: reported.
- ISO/IEC 27005: 2022 edition listed; whether it is the current edition is not checked.
- ISO/IEC 27017:2026: reported; one cached publisher page still showed it as under publication.
- ISO/IEC 27018:2025 and ISO/IEC 27701:2025: reported.
- ISO/IEC 27034 (multi-part series), ISO/IEC 15408, ISO/IEC 20000-1 (2018 with Amd 1:2024), ISO 22301 (2019 with Amd 1:2024): edition not verified; cite the part and year before relying on them.
- ISO/IEC/IEEE 12207:2026: reported (ISO catalogue 90219, published 2026-04).
- OWASP Top 10 for Agentic Applications and Agent Control Standard, referenced in the announcement of 2026-09-01: announcement page VERIFIED.
- Indonesia: UU 27/2022 (PDP), PP 71/2019 (PSE), UU 1/2024 (second amendment of UU 11/2008 on ITE): titles VERIFIED at the JDIH BPK pages (the page for UU 27/2022 shows inconsistent status fields). Assess sector rules and later changes before any compliance claim.
- Clause-level mapping is deferred.

References:

1. Dosen Ngoding, *Kuliah AI Engineering pakai mattpocock/skills*: https://dosenngoding.com/blog/ai-engineering (retrieved 2026-12-02).
2. Video "Kembalilah ke Jalan yang Benar, Wahai Para Vibe Coder", Dosen Ngoding, uploaded 2026-12-01: https://www.youtube.com/watch?v=Zr6_B27mMZc (only metadata checked; the content was not verified).
3. Matt Pocock, skills: https://github.com/mattpocock/skills/tree/fe3b143d813e0d9f0b22531e4e4c5f239745d643 ; https://www.aihero.dev/skills
4. Cui et al., Management Science (2026): https://doi.org/10.1287/mnsc.2025.00535
5. Becker et al., METR (2025): https://arxiv.org/abs/2507.09089 ; update: https://metr.org/blog/2026-02-24-uplift-update/
6. Liu et al., TACL (2024): https://aclanthology.org/2024.tacl-1.9/
7. Anthropic, *Effective context engineering for AI agents*: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
8. DORA: https://dora.dev/research/publications/
9. NIST SP 800-218: https://csrc.nist.gov/pubs/sp/800/218/final
10. ISO (reported, not opened): https://www.iso.org/standard/42001 ; https://www.iso.org/standard/27001 ; https://www.iso.org/standard/27017 ; https://www.iso.org/standard/27701 ; ISO/IEC/IEEE 12207:2026: https://www.iso.org/standard/90219.html
11. OWASP GenAI Security Project announcement: https://genai.owasp.org/2026/09/01/owasp-genai-security-project-unveils-2026-top-10-for-llm-applications-new-agent-control-standard-and-sponsors-as-community-tops-30000-members/
12. JDIH BPK: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 ; https://peraturan.bpk.go.id/Details/122030/pp-no-71-tahun-2019 ; https://peraturan.bpk.go.id/details/274494/uu-no-1-tahun-2024

## Verification and rollback

- Documentation only. No runtime change, migration, deployment or production evidence.
- Revert this documentation PR if it proves inconsistent.
- Acceptance: evidence for each proposed pilot before any normative adoption.

## Changelog

- v0.2.1 (2026-12-02): added pilot rollback and pass/fail criteria.
- v0.2.0 (2026-12-02): review revision; references corrected, internal claims checked against `main`, Indonesian mirror, changeset and index entry added.
- v0.1.0 (2026-12-02): initial non-binding research and pilot proposal.
