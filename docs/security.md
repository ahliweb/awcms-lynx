# Security and privacy

Threat model, controls, and the standards they answer to. The backend is the security boundary — authorization, tenant isolation (row-level security), rate limiting and audit all happen there; this client must not weaken them and must protect what it holds: a session token and personal data on screen.

## Assets and threats

| Asset | Threat | Control in this repository |
| --- | --- | --- |
| Session bearer (`awcms` staff / `cs_` customer) | Theft from device storage, logs, crash reports, backups | Stored only through `secureStorage`, whose real backend is named per host: `keychain` (iOS), `android-keystore` (AES-GCM), `harmony-huks`, `app-file` (desktop: owner-only file, **not encrypted at rest**; a corrupt file is deleted, never kept — ADR-0007), `browser-storage` (Web) — ADR-0004; never logged; never in `globalProps` or `PUBLIC_*` |
| Session bearer | Use after sign-out | `logout()` revokes server-side and always clears locally; a `401` clears it |
| Backend secrets (machine credentials, provider keys) | Shipped inside a bundle | Not supported by design: `PUBLIC_*` only; the catalog uses the public storefront index instead of a machine token (`docs/backend-integration.md`) |
| Other tenants' / users' data (BOLA/IDOR) | Client sends another id | The backend enforces ABAC + RLS on every request; the client never decides access |
| Host capabilities | A compromised bundle opens `javascript:`/`intent:` URLs or reads other keys | Hosts re-validate: key namespace `awcms-lynx:*`, value ≤ 16 KiB, `link.open` http/https only (ADR-0003 D3) |
| Transport | Interception (adversary-in-the-middle on hostile Wi-Fi, mDNS spoofing of `*.local`) | `normaliseBaseUrl` refuses non-https; a production build allows plain http only for loopback, LAN needs an explicit build flag ([Transport](#transport-tls-and-certificate-pinning)); native hosts keep platform TLS defaults (ATS, Network Security Config) |
| Rendering injected markup | XSS through search snippets | Lynx `<text>` renders text, not HTML; `snippetToText()` strips tags and decodes entities |
| Web host | XSS stealing the browser-stored session | CSP and security headers in `apps/web/deploy/` (one nginx snippet for every location incl. `/api/`; `'unsafe-eval'` still required by web-core, images/media limited to configured origins, `https:` opt-in); `sessionStorage` by default for staff; same-origin API |
| Request tracing on Web | A custom header forces a CORS preflight the backends refuse | `X-Correlation-ID` is not sent on the Web target, only on native targets; the proxy-only rule stays; error objects never carry the bearer or request headers (ADR-0005) |
| Abuse | Credential stuffing, OTP brute force | Server-side limits (login 20/min, OTP 5/h); the app shows `Retry-After` |

## Transport: TLS and certificate pinning

`normaliseBaseUrl` (`packages/platform/src/runtime-config.ts`) decides which backend URLs the app will talk to. It runs for `apiBaseUrl` and `storefrontOrigin`, whether the value came from the build or from the host's `globalProps`.

| Build | Plain `http` accepted for | Everything else |
| --- | --- | --- |
| Production (`MODE=production`, or `environment: production` from either layer) | loopback only: `localhost`, `127.0.0.0/8`, `[::1]` | https |
| Production with `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP=true` | loopback, plus private LAN (`10/8`, `172.16/12`, `192.168/16`) and `*.local` | https |
| Development | loopback, plus private LAN and `*.local` (including the Android emulator alias `10.0.2.2`) | https |

- **Why loopback only in release.** A bearer token sent over cleartext on a shared or hostile network can be read or replayed, and a `*.local` name can be answered by anyone on the segment. Loopback never leaves the device. `10.0.2.2` is not loopback: on a real device it is just another address in `10.0.0.0/8`, so a release build treats it as LAN.
- **The offline-LAN flag.** `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP` is read at build time only (`apps/mobile`, `apps/desktop`); `globalProps` cannot set it, and a host cannot relax a production build by passing `environment: development` (production from either layer wins). Set it only for products whose whole deployment is an isolated LAN (the AWCMS offline-LAN profile) and say so in the product's own security notes. The default is off.
- **IPv4 hosts are validated.** Each octet must be 0-255 without leading zeros, so `10.0.0.999`, `010.0.0.1` and `127.0.0.1.evil.example` are not treated as local.
- **No certificate pinning in the template.** TLS relies on the operating system / browser trust store (ATS, Network Security Config, platform keyrings). Pinning is a deliberate non-default: a pin that expires or rotates without an app update locks every installed copy out of the backend, it needs a rollout and a backup-pin process each product must own, and the backend and its certificates belong to the derived product (ADR-0001 D2). A product should add pinning (on native hosts, through Network Security Config `pin-set` on Android and `NSPinnedDomains` on iOS) when it handles data whose compromise is costly, such as sensitive personal data under a DPIA, payments or staff-privileged sessions; when threat modelling includes a device with a user-installed or enterprise-managed root CA; or when a regulator or customer requires it. It then owns pin rotation, backup pins and an emergency unpin path.

Maps to MITRE ATT&CK T1557 (adversary-in-the-middle), OWASP MASVS-NETWORK and ISO/IEC 27002:2022 8.20 and 8.24.

## Rules for contributors

1. Never add a secret to a bundle, a `PUBLIC_` variable, `globalProps`, a test fixture that looks real, or a log line.
2. Never decide authorization in the UI. Hiding a button is UX; the server's `403` is the control.
3. Never render server-provided HTML. Convert to text.
4. A new host capability is a contract change (ADR-0003 D5) with validation on both sides and test vectors.
5. A new backend call goes through `packages/client`, never a raw `fetch` in a screen.
6. Personal data (name, e-mail, phone, orders) is shown, not stored: the only persisted personal data is the `account` inside the customer session record.

## Supply chain and CI

| Control | What | Where |
| --- | --- | --- |
| Pinned actions | Every third-party GitHub Action is pinned to a full commit SHA with the tag in a trailing comment; `tests/repo-policy.test.ts` fails on any unpinned `uses:` | `.github/workflows/*.yml` |
| Automated updates | Dependabot proposes weekly updates for `github-actions` and `bun` (minor and patch grouped); a person reviews and merges | `.github/dependabot.yml` |
| Security leg | Check `keamanan / sast-rahasia-dependensi`, following the owner's internal cross-portfolio standard (no CodeQL): gitleaks (pinned version and checksum, commit range of the PR or push, `--redact`), `bun audit` (high and critical block; lower severities are reported only) and OpenGrep (pinned version and SHA256, a pinned copy of the opengrep-rules plus local rules; fails on a new `ERROR` outside the baseline) | `.github/workflows/keamanan.yml`, `tools/ci/sast/` |
| SBOM and provenance | On a version tag only: a CycloneDX 1.6 SBOM and a signed build-provenance attestation for the bundles and the SBOM. `id-token: write` and `attestations: write` are granted to that one job; no secret is used | `.github/workflows/release-sbom.yml` |

The SAST baseline may only shrink: a new entry is a hand edit with a written reason, reviewed by a person in the pull request. The workflow permissions default to `contents: read`.

## Standards mapping

| Standard / regulation | What it asks | Where this repository answers |
| --- | --- | --- |
| OWASP MASVS v2 — STORAGE, CRYPTO, AUTH, NETWORK, PLATFORM, CODE, RESILIENCE | Sensitive data in platform secure storage; TLS; platform interaction validated | ADR-0004; `hosts/` secure stores; host-side validation; `normaliseBaseUrl` |
| OWASP ASVS 4.0 (V3 sessions, V8 data protection, V14 config) | Revocation, no secrets in client, hardened headers | logout semantics, `PUBLIC_*` rule, `apps/web/deploy/` headers |
| ISO/IEC 27001:2022 + 27002:2022 (A.5.15 access control, A.8.24 cryptography, A.8.25–8.28 secure development, A.8.9 configuration) | Documented controls and secure SDLC | this page, ADRs, CI gates (`bun run check`, the security leg), code review |
| ISO/IEC 27005:2022 | Risk-based treatment | "Assets and threats" table; gaps recorded in `docs/backend-integration.md` |
| ISO/IEC 27034 (application security) | Application security controls tied to the lifecycle | contract tests, lint rules forbidding `any`/non-null assertions, threat table per feature |
| ISO/IEC 27701:2019 / 27018:2019 | PII minimisation and processing transparency | no PII cache beyond the session record; no analytics SDK in the template |
| ISO/IEC 27017:2015 | Cloud customer/provider responsibilities | the backend and its hosting belong to the derived product (ADR-0001 D2) |
| ISO/IEC 15408 (Common Criteria) | Evaluated security functions | not claimed; a product needing certification evaluates its own build |
| ISO/IEC 22301:2019 | Continuity | client has no state of record; the backend's continuity plan applies |
| ISO/IEC 20000-1:2018 | Service management | release notes from changesets; versioned, tagged releases |
| UU No. 27/2022 (Pelindungan Data Pribadi) and PP No. 71/2019 (PSTE) | Lawful processing, security of personal data, breach duty, data-subject rights | data minimisation above; account data comes from and is corrected in the backend; a product processing sensitive data runs a DPIA (ADR-0146 §2.8) |

## Reporting a vulnerability

See [`SECURITY.md`](../SECURITY.md).
