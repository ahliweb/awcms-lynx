🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](openbot-hermes-reference-2026-11-25.id.md)

# OpenBot reference evaluation — client-only agent-approval UX

## Metadata
- Version: v0.2.0
- Last updated: 2026-11-29
- Changeset: completes the research for #27: mock approval states, client-contract, secure-storage and #22 check, platform and backend availability, negative matrix, evidence and gap matrix, reference status. Concept-only; no implementation.
- Status: research proposal; not an accepted ADR, implementation or gate approval (no Gate 9 or Gate 15 decision). Every state name, field, test ID and disposition below is **proposed**.
- Tracking: [#27](https://github.com/ahliweb/awcms-lynx/issues/27). Owner decision of 2026-11-29: the research is accepted as a proposal and #27 is closed when this document is merged. Any implementation is a **new issue** opened after review and Gate 9; nothing here is a feature issue.
- Location: the file keeps its name because #27 and draft PR #28 cite it; later research pages carry their own date in the name.
- Evidence snapshot: `main` at `ef54d57` (the merge of PR #30).

## Local fit

See [status](status.md), [backend integration](backend-integration.md), [security](security.md), ADR-0001, ADR-0003, ADR-0004 and #22. The persona client stays PoC grade pending accepted upstream contracts; this document adds no host capability, no backend and no implementation. The ARKA owner-only Android scope stays in its own product repository.

Scope for this repository: how a **client** (Lynx on iOS, Android, HarmonyOS, Web and macOS/Windows Lynxtron) could *display* an approval request that a backend produced, and let an authorized user *send* an explicit decision. The decision, its expiry, its binding to an action and its audit all belong to the backend ([AGENTS.md](../AGENTS.md) rule 5: authorization is the server's). The client never runs an agent, never holds a provider key, never opens a database and never executes the approved action.

## Mock UX for approval states (proposed)

All content below is a mock on invented data. It is a review aid, not an endpoint, a screen in the app or a promise that the backend will offer these fields.

### States

| State | Trigger (server fact) | What the user sees | Actions offered | Authority |
|---|---|---|---|---|
| `pending` | A snapshot carries an approval with a future `expires_at` and the viewer's capability list includes the action | Action summary, target, effect, requester label and a visible countdown or absolute expiry, as text | Approve, Deny, Refresh | Server decides on receipt; the button is only a request |
| `approved` | Server records an approving decision | "Approved" with decider label and server time; no further action | None (read-only) | Server record |
| `denied` | Server records a denying decision | "Denied" with decider label and server time | None | Server record |
| `expired` | `expires_at` passed on the server clock, or the server reports it | "Expired, no action was taken"; the way to request again is explained | Refresh | Server clock; the device clock never decides |
| `disconnected` | Network error, timeout or the retry ceiling was reached | Last known state with its "last updated" time and a stale badge; text says the state may have changed | Refresh (user initiated); Approve and Deny are **disabled** | None; the view is stale |
| `unknown` | The state is missing, malformed or of a type this build does not know | "Status unknown"; never rendered as success | Refresh | None |
| `revoked` | `401` or a server revocation signal for the session | The view is cleared, the sign-in screen is shown, privileged actions are refused | None | Server, then ADR-0004 D3 |

Rules shared by every state:

- The client never infers a decision locally. A tap on Approve or Deny sends one request and then shows "Sending". After the response, or after a timeout, the client **re-reads** the server state and shows that; it does not assume success.
- When the outcome of a send is unknown (timeout, connection lost after the request left), the UI shows "outcome unknown, refresh to see the server decision". It does **not** resend. No mutation is replayed automatically after a disconnect; a second attempt needs a new, explicit user action against a freshly fetched snapshot and the server's current authorization.
- Stale or `disconnected` views disable decisions. A cached `pending` card is never actionable.
- Only plain text is rendered. Summaries and previews go through `snippetToText()`-style conversion ([AGENTS.md](../AGENTS.md) rule 6); there is no markup, no link activation and no raw agent output.

### Synthetic payload

The client-side shape below is invented for the mock. It is not a backend contract and no backend route, field or error code is claimed to exist.

```json
{
  "snapshot": { "cursor": "mock-cursor-0042", "observed_at": "2026-11-29T03:00:00Z" },
  "approval": {
    "approval_ref": "mock-approval-7",
    "state": "pending",
    "display_summary": "Publish the draft announcement to the public site",
    "target_label": "Announcement 12 (synthetic)",
    "expires_at": "2026-11-29T03:15:00Z",
    "capabilities": ["approve", "deny"]
  }
}
```

`capabilities` only hides or disables a control; the backend re-authorizes every command. Cursors and refs are opaque: the client neither parses nor builds them.

### Accessibility and strings

- Every state is text first: icon or color is never the only signal (existing [UI guidelines](ui-guidelines.md): text contrast, 48 px targets, `accessibility-element` plus label, headings with `accessibility-heading`).
- Each new string exists in both locales in the same change (AGENTS.md rule 7); the Indonesian default is checked first.
- A Lynx equivalent of a polite live region, and how each screen reader announces a state change, are **not verified** in this repository. They need a device check on each target before any claim (the existing checklist covers focus and labels, not live announcements).
- Approval confirmation is a labelled step that names action, target and expiry before the decision is sent; focus returns to the originating control. Planned only; nothing is built.

### Offline, reconnect and resume

1. On open, resume, or after a gap, fetch an authorized **snapshot** (state plus an opaque cursor); never resume from a locally remembered approval.
2. Reads may be retried with capped backoff and jitter and a retry ceiling; after the ceiling the UI stops and shows `disconnected` with a manual refresh. Reads pause while the app or tab is in the background (behavior of the background state per host is not verified).
3. A cursor outside the server window, or a reset signal, means refetch the snapshot; the client never guesses.
4. Permission, tenant or origin denial is terminal and neutral: no retry loop and no hint about whether another tenant or task exists.
5. Today the client has no automatic retry, polling or backoff of any kind: `packages/client/src` and `packages/app/src` contain none, and the only user-initiated retry is the checkout flow. Everything in this list is therefore a proposal for a future implementation.

## Client contract, secure storage and #22

| Item | Evidence in this repository | Consequence for approval UX |
|---|---|---|
| Endpoints | [`backend-integration.md`](backend-integration.md) lists no approval, event, snapshot or cursor route in either backend profile | The UX cannot be built against a real contract today; per AGENTS.md rule 11 a screen with no data source in the backend contract is not ready. A backend gap would be raised upstream (rule 10), not worked around here |
| Session token | ADR-0004: one record `awcms-lynx:session` through `secureStorage`; never logged, never in `globalProps` or `PUBLIC_*` | Approval screens read the token only through the client; no second token, no per-approval credential on the device |
| Persisted state | The client persists only the session record ([security](security.md) rule 6) | Approval state, cursors and previews stay **in memory**. A new persisted record would be a contract change under ADR-0003 D5 and is not proposed |
| Storage honesty | `app.info.secureStorage` names the real backend; the settings screen already treats `memory` and `app-file` as weak | Proposal: with `memory` or `browser-storage` the approval view is read-only or refuses decisions, and says why. No fallback to another store for tokens, cursors or drafts |
| Headers and errors | Idempotency-Key semantics (same key and body replays, different body gives `409`), `Retry-After`, `429`, `401` clears the token only if it is still current | Replay protection at the server is not a license for client resends; the no-automatic-replay rule above stands |
| Device-bound short-lived credentials (DPoP, OAuth with PKCE) | [ADR-0004](adr/0004-session-tokens-live-in-host-secure-storage.md) Consequences: device binding and refresh rotation need backend work first; [backend-integration gaps](backend-integration.md#gaps) lists no native-capable staff auth and no staff refresh token | Evaluated as a reference only. A proof key would need a host method (the v1 contract has `secureStorage`, `app.info` and `link.open` only) and the background thread has no `crypto` (AGENTS.md rule 3). Both are new host capabilities, out of scope here |
| Credentials in URLs and logs | Existing rules forbid tokens in logs and `globalProps`; the web proxy carries the bearer in a header | Any future stream ticket must be short-lived and audience-scoped, and never placed in a query string or log |
| #22 conformance check | Blocked on the pinned fixture package from `awcms` and on Gate 9 (status.md D-2) | Approval fixtures must derive from that package once an approval contract exists; until then they are labelled synthetic, and no second mock generator is introduced |
| New host capability | None proposed | No push-token method, deep-link router, camera, biometric or shell is added by this research |

## Platform and backend availability

"Build" means the target compiles in CI or this environment; "device or emulator" means it ran on one; "live backend" means it talked to a real backend. Source: [status](status.md) (last updated 21 November 2026) and `hosts/README.md`.

| Target | Build | Device or emulator | Live backend | Approval-UX relevance |
|---|---|---|---|---|
| Web | Yes (`bun run build`) | Chromium headless under the production CSP; Safari and Firefox not verified | No | Browser storage is not hardware-backed; staff session in `sessionStorage` |
| macOS and Windows (Lynxtron) | Yes | Headless Linux run only; no windowed run, signing or `pack` | No | Session in an owner-only unencrypted file (`app-file`); #13 and #14 own it |
| Android | Yes (Gradle `assembleDebug lintDebug`, CI job `android`) | Vectors in JUnit on the JVM; not run on a device | No | Notification permission (`POST_NOTIFICATIONS`) is documented as future; the manifest declares only `INTERNET` |
| iOS | Reference sources only | No | No | Push goes through FCM per `hosts/README.md`; nothing compiled |
| HarmonyOS | Reference sources only | No | No | Push is documented as unsupported; most uncertainty |

Nothing above is a readiness claim for Android, iOS or HarmonyOS, and the existing proof-of-concept status is unchanged. No approval mock was built or run, so the table says nothing about approval behavior on any target. Notification delivery of an approval prompt is a separate, unproven channel: native push has no host method in v1, and customer Web Push exists only behind a per-tenant feature in `awcms-one`; both are listed as gaps in backend-integration.

## Negative and abuse matrix (proposed, not run)

Owner column names where the control must live; "client" rows are the only ones this repository could test, with a mock and fake `fetch`.

| ID | Case | Expected behavior | Enforced by | Test layer | Status |
|---|---|---|---|---|---|
| N-01 | Revoked device or session (`401`) | Token cleared if still current, view cleared, sign-in shown, no privileged action | Server revocation; client per ADR-0004 D3 | Client mock; server contract test | Not run; no approval contract |
| N-02 | Replayed approval (same decision sent twice) | Second request is rejected or is a no-op at the server; UI shows the server state | Server (single-use binding to actor, action, target, version) | Server contract test | Not run; owner `awcms` |
| N-03 | Stale cursor or window exceeded | Snapshot refetch; no guessing; no duplicate action | Server and client | Mock and server | Not run |
| N-04 | Provider or action type unsupported by this build | Safe generic notice; control absent; nothing sent | Client | Mock | Not run |
| N-05 | Offline then resume | `disconnected` badge, decisions disabled, snapshot on resume, no automatic send | Client | Mock | Not run |
| N-06 | Lost device | Staff can revoke all sessions on the server (`POST /api/v1/auth/sessions/revoke-all`, which the client does not call yet); customers have no sign-out-everywhere route | Server; gap already listed | Server | Gap, owner upstream |
| N-07 | Token leakage | No token in URL, log, error object, `globalProps`, preview or analytics; existing no-bearer-in-errors rule | Client and host | Static scan and unit test | Existing rules; no approval-specific test |
| N-08 | Unsafe local storage fallback | No token, cursor or draft in any store other than the contract's `secureStorage`; weak backends make the view read-only | Client | Unit test | Proposed |
| N-09 | Wrong tenant or origin | Terminal neutral error, no enumeration | Server | Server contract test | Not run |
| N-10 | Hostile text in summary or preview (markup, bidi, very long strings) | Inert plain text, truncated, no link activation | Client | Mock and UI test | Not run |
| N-11 | Approval expires while the dialog is open | Control disabled, state `expired`; the server re-checks regardless | Server and client | Mock | Not run |
| N-12 | Forged or stale `capabilities` | Server denies the command; client never treats it as authorization | Server | Server contract test | Not run |

Evidence must name its layer (document, mock, unit, real integration, production). Today only documents exist.

## Evidence and decision (2026-11-25)

| Primary evidence | Finding | Disposition |
|---|---|---|
| [Nightly Labs OpenBot LICENSE](https://github.com/nightly-labs/openbot/blob/main/LICENSE), [README](https://github.com/nightly-labs/openbot/blob/main/README.md) | PolyForm Noncommercial 1.0.0; dedicated agent workspaces, team coordination and provider integration including Hermes ACP | Conceptual reference only; no code, binaries, skills, assets or proprietary service |
| [PolyForm terms](https://polyformproject.org/licenses/noncommercial/1.0.0) | Personal research permission is bounded by absence of anticipated commercial application | Do not install or test restricted software for commercial product development without separate authorization |
| [CopilotKit OpenBot LICENSE](https://github.com/CopilotKit/OpenBot/blob/main/LICENSE), [configuration](https://github.com/CopilotKit/OpenBot/blob/main/docs/configuration.md), [architecture](https://github.com/CopilotKit/OpenBot/blob/main/docs/architecture.md) | MIT application template; Intelligence requires a license or project key; documented browser default is broad allow | Concept only; reject permissive default and dependency on Intelligence |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent), [Kanban](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/user-guide/features/kanban.md) | MIT repository, native learning, skills, persistent agent and durable board | Keep approved upstream integration; evaluate pinned version and native functionality before any duplication |

Historical license claims about older OpenBot tags are not accepted as evidence of rights; no historical version will be imported. Public descriptions establish advertised behavior, not security assurance, production readiness or performance. No product was installed, benchmarked or audited here. License scope must be checked at the immutable commit, dependency, model, asset and service level before adoption.

## Independent industry references

| Reference | Role and implication |
|---|---|
| [ACP](https://agentclientprotocol.com/get-started/introduction) | Agent/client session lifecycle, capability negotiation, permission requests and cancellation; not an authorization engine |
| [AG-UI](https://docs.ag-ui.com/introduction) | Event-oriented agent/user application interaction; use typed sanitized projections, not raw privileged execution |
| [MCP security](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) | Tool/context interface; prevent token passthrough, confused deputy, SSRF and malicious tool output |
| [A2A](https://a2a-protocol.org/v1.0.0/) | Inter-agent collaboration; cross-boundary identity, audience, purpose, expiry and revocation still required |
| [Temporal workflow execution](https://docs.temporal.io/workflow-execution) | Durable workflow reference; use restart-safe state, idempotent effects and reconciliation; not a dependency decision |
| [OpenTelemetry GenAI](https://opentelemetry.io/docs/specs/semconv/gen-ai/) | Correlation and observability reference; pin stable fields; redact sensitive payloads |
| [OWASP Agentic Top 10 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/) | Goal hijack, tool misuse, identity abuse, supply chain, execution, memory poisoning, inter-agent communication, cascade failure, trust exploitation and rogue agents |
| [NIST AI 600-1](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) | Govern, map, measure, manage; evidence-based risk review |
| [OpenChain](https://openchainproject.org/get-started), [SPDX](https://spdx.dev/), [CycloneDX](https://cyclonedx.org/) | ISO/IEC 5230 license compliance and 18974 security assurance, SPDX identifiers/SBOM; inventory and review |
| [RFC 9449 (DPoP)](https://www.rfc-editor.org/rfc/rfc9449) | Proof-of-possession binding of tokens to a client key; reference only (see the secure-storage table) |
| T3 Code environment-auth and T3 Connect notes ([04](https://github.com/pingdotgg/t3code/blob/main/docs/internals/04_environment-auth.md), [06](https://github.com/pingdotgg/t3code/blob/main/docs/internals/06_t3-connect.md)) | Scoped sessions that can only narrow, short-lived socket tickets so long-lived tokens stay out of URLs, DPoP-bound sessions that must fail rather than fall back to bearer, per-request scope checks. Concepts only |

References first retrieved 2026-11-25; re-opened 2026-11-29 (see Reference status). Protocol specifications and SDKs are distinct licensing surfaces; no SDK is admitted by this document. Pin protocol revision and test interoperability before proposing a dependency.

## Proposed cross-cutting controls (not implementation)

- Default deny at server/host, explicit principal + tenant/domain + capability + resource + purpose; never accept agent output as authorization.
- High-impact action preview, immutable action digest, approver independent of agent, short expiry, single-use approval bound to actor/action/target/version, reauthorize at execution, deny on revocation or mismatch.
- Isolated worker profiles, minimal read-only scopes, separate secrets, egress allowlist, bounded tool budgets, cancellation and emergency stop; treat documents, web content, tool results and generated skills as untrusted.
- Durable state belongs to the owner of the workflow: queued/running/waiting_approval/succeeded/failed/cancelled/unknown; lease/fencing, bounded retry, idempotency key, reconciliation for ambiguous external effects; never promise exactly-once external execution.
- Audit event proposal: event_id, correlation_id, actor_ref, tenant_ref, capability, resource_ref, policy_version, decision, approval_ref, outcome, timestamps; sanitized metadata only, retention/classification under applicable policy; no credentials, raw secrets or chain-of-thought.
- Memory/skills proposals require provenance, scoped review, expiry/revocation and regression tests; preserve native runtime authority.
- Before production: test cross-tenant denial, stale/replayed approval, injection in tool output, unexpected egress, crash/restart, concurrent retry, cancellation, corrupted memory, recovery and audit linkage. Evidence must distinguish docs, mocks, unit tests, real integration and production.

## Licensing and governance

Owner direction: independently implement relevant concepts, never copy OpenBot source, documentation expression, branding, screen assets or skills. This page copies no third-party code, assets, skills, prompts or documentation text and adds no dependency; concepts are restated in original wording and field names. The MIT license of T3 Code or Hermes would not confer trademark rights or any right to a hosted service. Maintain original functional specification and implementation provenance, exact source/version/license, dependency tree and commercial-use review, SBOM, notices and exceptions. MIT/Apache/BSD are candidates, not automatic approval; copyleft and source-available restrictions require review. Do not infer patent or trademark rights. Indonesia UU 28/2014 (especially distinction of ideas and expression in Art. 41) and UU 27/2022 require contextual legal/privacy review; see [copyright](https://peraturan.bpk.go.id/Details/38690) and [PDP](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022). No legal certification implied.

Control mapping: ISO/IEC 42001 and 23894 (AI governance/risk), 27001/27002/27005 (ISMS/controls/risk), 27017/27018 (cloud), 27034 (application security), 27701 (privacy), 15408 (evaluation where scoped), 20000-1 (service lifecycle), ISO 22301 (continuity), 5230/18974 (supply chain). Mapping is guidance, not certification. Preserve current technology and authority, no new package/runtime/production change without reviewed ADR and applicable gates.

## Evidence and gap matrix

| Criterion (#27) | Evidence in this document | Level | Gap |
|---|---|---|---|
| Mock UX and platform matrix; token not leaked, no automatic mutation retry, approval only by the server, no new host capability | States, rules, synthetic payload, platform table, contract table | Document | No mock built; no usability or assistive-technology evidence; no approval contract exists upstream |
| No OpenBot code, assets, skills or proprietary services; separate validation of any Hermes or protocol dependency | Licensing section, no dependency admitted | Document | Hermes and protocol dependencies still need pinned-version validation |
| Negative matrix: revoked device, replayed approval, stale cursor, provider unsupported, offline/resume, lost device; no token leakage or unsafe storage fallback | N-01 to N-12 | Document | Nothing executed; most rows need a backend contract owned upstream |
| Platform evidence separates build, device or emulator and live backend; PoC status preserved; no readiness claim | Platform and availability table from status.md | Document | No device, emulator or live-backend run exists; Android, iOS and Harmony remain unverified |
| Research reviewed in one docs PR; existing work linked; unverified claims marked | Existing work section and Reference status | Document | Review pending; legal conclusions need counsel |

## Existing work and ownership

- #13 (desktop session file encryption and `.corrupt` copies) and #14 (docs: desktop storage is an unencrypted app file): own desktop storage; this page references them and adds no storage work.
- #16 (web CSP: `unsafe-eval`, `img-src https:`): owns web CSP; any future stream endpoint would need a `connect-src` entry through the existing mechanism.
- #18 (plain http only on loopback in release builds; no certificate pinning): owns transport policy.
- #22 (conformance check against the pinned fixture package): the fixture dependency for any approval mock.
- #29 (sensor and permission matrix) and [`research-ai-assisted-design-evidence-2026-11-28.md`](research-ai-assisted-design-evidence-2026-11-28.md): the synthetic approval screen proposed there is the same pilot; reuse it instead of a second one. [`carikbot-conversation-reference.md`](carikbot-conversation-reference.md) and [`fastplaz-concepts.md`](fastplaz-concepts.md) remain in force.
- Upstream, read as issue state on 2026-11-29: `awcms` #1168 (realtime transport decision) is closed and #1186 (read-only AI workspace in its admin) is open. They are linked, not duplicated, and their accepted text was not opened here.

Findings that affect Gate 9 return to the affected specification steps; this document changes no gate status.

## Reference status (opened 2026-11-29)

"Opened" means the address returned a successful response when requested. "Read" means text was read; a summary here is not a raw copy. "Not verified" means the claim was not checked at takeover.

| Reference | Status |
|---|---|
| Nightly Labs OpenBot repository and LICENSE | Opened; LICENSE read: begins as PolyForm Noncommercial 1.0.0. Product behavior not tested |
| CopilotKit OpenBot repository and LICENSE | Opened; LICENSE read: MIT, copyright CopilotKit. Configuration and architecture pages were not re-read |
| Hermes Agent repository | Opened; LICENSE read: MIT, copyright Nous Research. Feature claims not verified |
| OWASP Top 10 for Agentic Applications 2026 | Opened; list contents not re-verified |
| OpenChain get-started | Opened; scope claims not re-verified |
| T3 Code `04_environment-auth.md` | Opened and read (opening sections): scoped sessions, DPoP binding, short-lived socket tickets, per-request scope checks |
| T3 Code `06_t3-connect.md` | Opened and read (opening sections): relay as trusted broker, DPoP-bound bootstrap minting |
| T3 Code LICENSE | Opened and read: MIT, copyright T3 Tools Inc. |
| RFC 9449 (DPoP) | Opened; text not read here beyond the title; its mechanics are not restated as fact |
| AG-UI documentation | Opened; protocol details and SDK licensing not verified |
| ACP introduction | Opened; protocol details not verified |
| ISO and IEC standards, NIST AI 600-1, MCP, A2A, Temporal, OpenTelemetry, SPDX and CycloneDX pages | Not re-opened in this revision; **not verified at takeover** (retained from v0.1.0 as listed) |
| Indonesian law pages (copyright, PDP) | Not re-opened; **not verified at takeover**; no article is quoted |
| awcms ADR text behind #1168, platform behavior of Android, iOS and Harmony on a device, any security or performance claim of any listed project | **Not verified at takeover** |

## Changelog
- v0.1.0 (2026-11-25): validated public documentation, recorded boundaries, proposed tests.
- v0.2.0 (2026-11-29): mock approval states and rules, synthetic payload, client-contract, secure-storage and #22 check, platform and backend availability, negative matrix N-01 to N-12, evidence and gap matrix, existing-work links, reference status; tracker status per the owner decision of 2026-11-29 (closed on merge; implementation is a new issue after review and Gate 9).
