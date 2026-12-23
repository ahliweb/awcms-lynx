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

> Internal cross-portfolio standard on AI model tiers (snapshot 2026-12-22). Prices, effort levels and model lines are maintained in that standard — do not copy them into this repository.

Work that has to be split across several agents follows the **orchestrator → agent** pattern. The orchestrator decomposes the work, assigns tasks, manages dependencies, then checks and integrates the results; an agent carries out one bounded part.

| Role | Claude Code | Codex / OpenAI |
| --- | --- | --- |
| Orchestrator (default: tier 3 of 5) | Sonnet 5.6, effort `high` | GPT-6.2 Sol, `high` |
| Orchestrator (raised, only through the triggers below) | Opus 5.6 (tier 4), then Fable 5.2 (tier 5) | GPT-6.3 Astra `high` (tier 4), then GPT-6.3 Astra `xhigh` (tier 5) |
| Complex agent — cross-component, security, integration, regression risk | Sonnet 5.6, `medium` (`high` when risk is high; subagent `pelaksana-kompleks`) | GPT-6.2 Sol, `medium` |
| Simple agent — mechanical, well-defined, low risk (tier 2) | Haiku 5.5, `low` (subagent `pelaksana-sederhana`) | GPT-6.1 Terra, `low` |
| Classification agent (tier 1: classification, extraction, routing; not a code executor) | Haiku 5.5, `low` | GPT-6 Luna, `low` |

The default orchestrator is tier 3 of five uniform tiers per provider (DL-201, amending DL-196 and DL-198; model versions updated by DL-205); tiers 2 and 1 are never orchestrators. On Codex, tiers 4 and 5 are the same model and differ only in effort. The session model stays the owner's choice: an agent MUST NOT change its own session model. The orchestrator assesses the need from the request and **raises one tier** (3 to 4) when the work is multi-agent parallel (3 executors or more), cross-repository (2 repositories or more), or touches security, authentication, RLS, cryptography, schema or data migration, or an architecture decision; it **raises two tiers** (3 to 5) when the work is critical and also cross-repository or multi-agent. Each step moves one tier, with a one-line record (trigger, evidence, real session model) in the PR body or session report, later moved to the issue or PR (EKS-19); a session-model change is offered to the owner through the standard choice dialog. A read-only reviewer (no write access) runs one tier above the session; the highest tier only with a recorded evidence of need. Executors may match the orchestrator tier but never exceed it. Details are in the internal cross-portfolio standard (EKS-23).

Rules:

1. **Do not split small tasks.** Do them directly when that is cheaper than delegating.
2. **Escalate, do not guess.** A simple agent that finds ambiguity, risk or an architectural touch stops and hands the task back to the orchestrator, which moves it to a complex agent.
3. **Parallel agents are isolated.** They never touch the same files or modules; dependent tasks run sequentially.
4. **Verification stays with the orchestrator.** Diffs, tests and numbers are checked first-hand before use; an agent's report is not evidence.
5. **Agents stay in scope.** No architecture changes, no further delegation, nothing outside the task.
6. **This repository's rules still apply** to every agent — workflow, gates, security guardrails, commit conventions.

The subagent definitions live in [`.claude/agents/`](.claude/agents/) (written in Indonesian, the portfolio's working language for agent instructions).

## Code language (US English)

> The owner's internal cross-portfolio standard (DL-165, EKS-27; enforcement: DL-185).

- **EKS-27 Code is written in US English (DL-165).** Code, scripts, comments, and any other text inside code (identifiers, logs, technical error messages, CLI output, test names, CI job names) that is new or changed MUST be in American English, **even when the prompt is in another language**. This includes file and script names, CLI subcommands and flags, names of environment variables and state files, and protocol verbs; copying the style of older Indonesian scripts is not an exception. The agent answers and reports in the language of the user's prompt. End-user text follows the product's i18n, and this rule does not govern documents outside code, commit messages, pull requests, or issues. An existing identifier MUST NOT be renamed in a pull request with another purpose, and public contracts (database schema, API, events, environment variables, CLI flags) change only through a compatible migration and an ADR or DL of this repository. If a local code language rule of this repository conflicts with this one, the agent stops and reports it.
