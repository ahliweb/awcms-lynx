🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](AGENTS.id.md)

# AGENTS.md — awcms-lynx working contract

Applies to people and AI agents alike. Read it before changing anything.

## What this repository is

The AWCMS family's LynxJS/ReactLynx **client** template ([ADR-0001](docs/adr/0001-awcms-lynx-is-the-persona-app-template-repository.md)). It has no backend, database or secrets. It talks to an `ahliweb/awcms` (profile `awcms`, staff) or `ahliweb/awcms-one` (profile `awcms-one`, customers) instance through the documented API in [`docs/backend-integration.md`](docs/backend-integration.md).

Before any Lynx task, read the Lynx index: <https://lynxjs.org/llms.txt> (the official agent entry point), then [`docs/lynx-runtime.md`](docs/lynx-runtime.md) for the facts this repository depends on.

## Commands

| Command | What |
| --- | --- |
| `bun install` | install (Bun 1.4.5+; Node 22.18+ must also be present — ADR-0002) |
| `bun run dev` / `dev:web` / `dev:desktop` | develop on Explorer / browser / desktop |
| `bun run check` | lint + type-check + `bun test` + UI tests + builds — must be green before a PR |
| `bun test` | pure-TS tests (client, platform, hosts' TS, `tests/`) |
| `bun run test:ui` | ReactLynx tests (Rstest) |
| `bun run release` | preview the next version from `.changesets/` |

## Non-negotiable rules

1. **Client only.** No backend code, no database, no server secret, no machine credential, no provider key — in code, `PUBLIC_*` variables, `globalProps`, fixtures or logs ([`docs/security.md`](docs/security.md)).
2. **Backend calls go through `packages/client`.** No `fetch` in a screen. Every new call gets a test that pins path, headers and body, and a row in `docs/backend-integration.md` citing the backend source file.
3. **Background-thread code uses no `URL`, `URLSearchParams`, `crypto`, `Intl`, `Buffer`, DOM or Node API** (`packages/client`, `packages/platform/src/{bridge,contract,runtime-config}.ts`, `packages/app`). `tests/repo-policy.test.ts` enforces it.
4. **Host capabilities go through the contract** (`packages/platform/src/contract.ts`, ADR-0003). Adding a method bumps `HOST_BRIDGE_VERSION` and updates every host and `hosts/contract-test-vectors.json` in the same change.
5. **Authorization is the server's.** The UI may hide; it never decides.
6. **Never render server HTML.** Convert with `snippetToText()` or similar.
7. **Strings in both locales** (`packages/app/src/i18n.ts`); Indonesian is the default.
8. **Generic helpers are `function name<T>()`,** not `<T>() =>` arrows — the ReactLynx test transform parses `.ts` as TSX.
9. **Honesty over polish.** Settings must state the real session storage; docs must describe what is verified, not what is planned ([`docs/status.md`](docs/status.md)).
10. **Backend gaps are raised upstream**, not worked around here ([`docs/backend-integration.md` §Gaps](docs/backend-integration.md#gaps)).
11. **Product work follows the portfolio's development flow v2.0.0** (the owner's internal cross-portfolio standard; adopted by `awcms` in [ADR-0156](https://github.com/ahliweb/awcms/blob/main/docs/adr/0156-adopt-development-flow-v2-validated-ux-before-data-model-frontend-backend-integration-per-slice.md)). A screen is visualised and usability-tested (step 4) before the data model and contract it needs; a screen with no data source in the backend contract is not ready to build. Step 11 runs per slice: **11.1 frontend here**, against the backend's OpenAPI contract and a mock or fixture derived from it → **11.2 backend** as a PR in `awcms` or `awcms-one` (rule 10) → **11.3 integration** (the pinned `packages/client` tests of rule 2, then the UI tests against the real backend).
12. **Input validation and sanitization (internal cross-portfolio standard, DL-190).** Every piece of untrusted input (forms, JSON, query strings, headers, file names, uploads) MUST be validated at the server-side trust boundary with an allow-list schema that rejects unknown keys; client-side validation is convenience only. Values are stored in their original form and encoded for the output context (HTML, attribute, URL, JavaScript, CSS, log, CSV); SQL MUST be parameterized and OS commands shell-free. `set:html`, `innerHTML`, `dangerouslySetInnerHTML`, and unparameterized raw SQL MUST NOT be used with user input without written justification in the PR. Every new field MUST have negative tests. Full rules and the review checklist: `docs/input-validation-and-sanitization.md` (the local copy of that standard).

## Layout and ownership

| Path | Owns | Must not |
| --- | --- | --- |
| `packages/client` | HTTP contract of both backends | depend on Lynx or the DOM |
| `packages/platform` | host contract, bridge adapter, runtime config, browser host handler | depend on the app or client |
| `packages/app` | screens, components, i18n, tokens, `startApp()` | call `NativeModules` or `fetch` directly |
| `apps/mobile` | Lynx + Web bundles, UI tests | contain screens |
| `apps/web` | `<lynx-view>` page, dev proxy, deploy examples | contain screens |
| `apps/desktop` | Lynxtron main process + desktop bundle | expose Node to the UI beyond the contract |
| `hosts/` | reference native hosts | be described as compiled or verified unless a PoC did so |

## Definition of Done

- [ ] Atomic change, independently verifiable; scope stays inside the workspaces it is about.
- [ ] `bun run check` green.
- [ ] Tests added or updated for the behaviour.
- [ ] Docs updated in the same change (English source + `.id.md` mirror for README/AGENTS/docs pages).
- [ ] Changeset added when public behaviour, structure, dependencies or deployment change.
- [ ] Trade-off decisions recorded as an ADR (advantages/disadvantages, security, performance, maintainability, scalability, accessibility, SEO, UI/UX, compatibility, operational complexity, long term).

## Related repositories

- `ahliweb/awcms` — backend and admin; ADR-0146 (persona apps), guard `tests/product-surface-policy.test.ts` (no Lynx there).
- `ahliweb/awcms-one` — commerce backend + Astro storefront; ADR-0050, ADR-0016, guard `tests/lynx-direction.test.mjs` (no Lynx there).

## Orchestrator and agents (AI models)

> Internal cross-portfolio standard on AI model tiers (snapshot 2026-10-28). Prices, effort levels and model lines are maintained in that standard — do not copy them into this repository.

Work that has to be split across several agents follows the **orchestrator → agent** pattern. The orchestrator decomposes the work, assigns tasks, manages dependencies, then checks and integrates the results; an agent carries out one bounded part.

| Role | Claude Code | Codex / OpenAI |
| --- | --- | --- |
| Orchestrator | Opus 5.5, effort `high` | GPT-6.1 Sol, `high` |
| Complex agent — cross-component, security, integration, regression risk | Sonnet 5.5, `medium` (subagent `pelaksana-kompleks`) | GPT-6.1 Sol or Terra, `medium` |
| Simple agent — mechanical, well-defined, low risk | Haiku 5.5, `low` (subagent `pelaksana-sederhana`) | GPT-6 Luna or Terra, `low` |

Critical work (architecture, security, large migrations): orchestrator Fable 5.1 `high`–`xhigh`, complex agent Opus 5.5 `high`.

Rules:

1. **Do not split small tasks.** Try one strong model (Opus 5.5 / GPT-6.1 Sol) at low effort first.
2. **Escalate, do not guess.** A simple agent that finds ambiguity, risk or an architectural touch stops and hands the task back to the orchestrator, which moves it to a complex agent.
3. **Parallel agents are isolated.** They never touch the same files or modules; dependent tasks run sequentially.
4. **Verification stays with the orchestrator.** Diffs, tests and numbers are checked first-hand before use; an agent's report is not evidence.
5. **Agents stay in scope.** No architecture changes, no further delegation, nothing outside the task.
6. **This repository's rules still apply** to every agent — workflow, gates, security guardrails, commit conventions.

The subagent definitions live in [`.claude/agents/`](.claude/agents/) (written in Indonesian, the portfolio's working language for agent instructions).

## Bahasa Kode (Inggris AS)

> Standar lintas-portofolio internal pemilik (DL-165, EKS-27; penegakan DL-185).

- **EKS-27 Bahasa kode Inggris AS (DL-165).** Kode, skrip, komentar, dan teks lain di dalam kode (identifier, log, pesan galat teknis, keluaran CLI, nama uji, nama job CI) yang baru ditulis atau diubah WAJIB berbahasa Inggris ejaan Amerika Serikat, **walaupun perintah memakai bahasa lain**. Cakupannya mencakup juga nama berkas dan skrip, subperintah dan flag CLI, nama variabel lingkungan dan berkas state, serta kata kerja protokol; meniru gaya skrip lama berbahasa Indonesia bukan pengecualian. Agent menjawab dan melapor dalam bahasa prompt pengguna. Teks pengguna akhir produk mengikuti i18n produk, dan dokumen di luar kode, pesan commit, PR, serta issue tidak diatur butir ini. Identifier lama TIDAK BOLEH diganti nama di PR yang tujuannya lain, dan kontrak publik (skema basis data, API, event, variabel lingkungan, flag CLI) hanya diganti lewat migrasi kompatibel dan ADR/DL repo ini. Bila repo ini punya aturan bahasa kode lokal yang bertentangan, agent berhenti dan melapor.
