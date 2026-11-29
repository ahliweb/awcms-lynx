🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-sensor-permission-matrix-2026-11-29.id.md)

# Sensor permission and covert-collection prevention matrix — Lynx clients

## Metadata
- Version: v0.1.0
- Last updated: 2026-11-29
- Changeset: first version. Permission matrix per target from repository evidence, a proposed default-deny specification, clipboard, file and notification-preview surfaces, synthetic checks mapped to OWASP MASVS and MASTG, and a gap register.
- Status: research proposal; not an accepted ADR, implementation or gate approval (no Gate 9 or Gate 15 decision). Every rule, check ID (S-nn) and gap ID (G-nn) below is **proposed**.
- Tracking: [#29](https://github.com/ahliweb/awcms-lynx/issues/29). Owner decision of 2026-11-29: the research is accepted as a proposal and #29 is closed when this document is merged. Any implementation is a **new issue** opened after review and Gate 9.
- Evidence snapshot: `main` at `ef54d57`. Every "found" or "not found" below is a reading of that tree, not a run on a device, a browser or a store build.

## Scope, method and limits

In scope: which permissions each supported Lynx client target declares or could reach, whether default-deny is evidenced, and how to check that no collection happens without a visible, user-initiated, revocable feature. Targets: iOS, Android, HarmonyOS, Web, and macOS and Windows through Lynxtron.

Out of scope and not done: implementation, production changes, real personal data, covert monitoring, interception of any traffic, new dependencies, any policy or ADR approval. Nothing was installed or run on a device; no browser test of the headers was made; no store listing, signing or privacy form was inspected.

Method: read the manifests, host sources, deploy examples and desktop sources in `hosts/`, `apps/web/` and `apps/desktop/`; search the TypeScript, Kotlin, Swift and ArkTS sources for sensor, clipboard, file and notification APIs; compare with the host contract ([ADR-0003](adr/0003-one-host-bridge-contract-for-every-lynx-host.md)) and [status](status.md). Evidence levels: **found** (text in the tree), **not found** (searched, absent), **unverified** (needs a device, a build or a source outside the tree).

## Permission evidence per target

| Target | Declaration evidence (source) | Default-deny evidence | Gap or unknown | Status |
|---|---|---|---|---|
| Android | `hosts/android/app/src/main/AndroidManifest.xml` declares one permission, `android.permission.INTERNET`; no camera, microphone, location, storage, contacts or notification permission. `allowBackup="false"`, `usesCleartextTraffic="false"`; backup and device-transfer rules exclude `awcms_lynx_secure.xml` | Found: the manifest is minimal and `hosts/README.md` release checklist says only `INTERNET` (plus `POST_NOTIFICATIONS` when push ships) | No automated check keeps it minimal; no `FLAG_SECURE` or recents protection (not found); the debug-only network security config that the README requires is not in the tree (only `main` and `test` source sets exist); behavior on a device not run | Found, device unverified |
| iOS | No `Info.plist`, `PrivacyInfo.xcprivacy` or entitlements file in `hosts/ios/` (reference sources only). The README describes debug-only `NSAllowsLocalNetworking` and `NSLocalNetworkUsageDescription`, and a checklist item for `PrivacyInfo.xcprivacy` | Not found: no usage-description keys exist to read; ATS fully on in Release is a checklist item | The product's own plist decides every sensor description; nothing compiled | Unverified |
| HarmonyOS | No `module.json5` in `hosts/harmony/`. The README names `ohos.permission.INTERNET` taken from the official sample | Not found | Declared permissions of the real module unknown; push documented as unsupported; least verified host | Unverified |
| Web | `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` in `apps/web/deploy/Caddyfile.example` (one header block), `apps/web/deploy/nginx.conf.example` (two `location` blocks) and the `preview` headers of `apps/web/rsbuild.config.ts` | Found for four features. Other policy-controlled features (for example display capture, clipboard read and write, motion sensors, USB, Bluetooth) are not named; their defaults depend on the browser and were not verified. The `dev` server sends no such header. No test asserts the header | Header is a deploy example; the real deployment belongs to the derived product. No `allow=` attribute found in `apps/web/src` | Found, not browser-tested |
| macOS and Windows (Lynxtron) | `apps/desktop/src/main/main.ts` creates a `LynxWindow` with size and title only: no permission handler, no sandbox option and no `webPreferences` equivalent. `electron-builder.yml` has entitlements, hardened runtime and signing as commented TODOs; `identity: null` | Not found | Lynxtron 0.0.30 permission and sandbox model not documented in this repository and not verified; packaged windowed run never done (status.md) | Unverified |

Surfaces beyond permissions that were observed, not assessed in depth: the Android launcher activity is exported with a `BROWSABLE` custom scheme `awcmslynx` (a link surface covered by `hosts/README.md`, not a sensor); remote images are fetched by `<image src>` in the catalog screen on every target (an egress path, tracked for the web CSP in #16).

## Application and host-contract evidence

- **No sensor code.** Searching `packages/`, `apps/`, `hosts/` and `tools/` for `getUserMedia`, `geolocation`, `clipboard`, `Notification` and `navigator.` finds no use in application or host code (the only hits are the Permissions-Policy string and an unrelated Keychain comment). [status](status.md) lists camera, location, barcode, deep links, push-token retrieval and offline cache as not in v1.
- **The host contract is the choke point.** v1 has five methods: `secureStorage.get|set|delete`, `app.info` and `link.open` (http and https only). No method reaches a sensor, the clipboard, a file or a notification, and adding one is a contract bump (ADR-0003 D5, AGENTS.md rule 4).
- **What the contract does not protect.** `hosts/README.md` states that a compromised bundle can call `secureStorage.get` for any well-formed key, and that screenshots, screen recording and accessibility services are out of the secure store's protection. Default-deny of sensors holds today because the capability does not exist, not because a policy checks each call.
- **Inputs.** `TextField` passes `type` through (`email`, `tel`, `digit`, `password`, `text`) and sets no attribute for keyboard caching or autofill; whether Lynx `<input>` offers such attributes was not verified.
- **Honesty rule.** The settings screen names the real session storage; it does not claim hardware-backed storage on `memory`, `app-file` or browser storage.

## Default-deny specification (proposed)

Applies to any future feature that wants a sensor, the clipboard, files or notifications. It is a proposal for review, not a rule in force.

1. **Declare nothing unused.** A manifest, plist, module descriptor or header lists only what a shipped, approved feature needs. Baseline today: Android `INTERNET` only. Removing a declaration is preferred over justifying it.
2. **Necessity first.** A feature that needs a sensor has a written record before code: purpose, exact data, retention (default none), who sees it, the backend consumer, and the privacy review under UU 27/2022. No record, no capability.
3. **Foreground and user-initiated only.** Capture starts from an explicit tap on the current screen, per capture session, never at launch, never from a push, a deep link, a timer or a background event. Capture stops when the app goes to the background, the screen locks, the user leaves the screen, or the session ends.
4. **Clear UX.** A plain-text explanation of why, what is captured and where it goes, shown before the system prompt; a visible in-app indicator while capturing (the operating-system indicator is not relied on alone); a visible stop control; every state in both locales and readable by assistive technology (see [UI guidelines](ui-guidelines.md)).
5. **Denial is a working state.** Denied, restricted or revoked permission leaves the rest of the app fully usable, shows what is unavailable and how the user can change it, and never loops the system prompt. A settings shortcut would be a new capability (`link.open` is http and https only) and is not assumed.
6. **Revocation is honored at use time.** The permission state is read at every use, not cached; revoking in the system or browser stops capture on the next frame or sample, and logout clears any in-memory capture. Captured data is not persisted unless the approved record says so.
7. **No covert collection.** No hidden listeners, no background sampling, no clipboard or keystroke or screen observation, no analytics or tracking identifiers, no transmission the user cannot see in the feature's description. The template ships no analytics SDK ([security](security.md)); that stays true.
8. **One choke point.** Sensors enter only through a versioned host method with host-side validation on both sides and test vectors; the bundle never talks to a platform API directly.
9. **Web.** The `Permissions-Policy` names every sensor the product does not use with an empty allowlist, and a product that adopts a sensor relaxes only that one feature, for its own origin.

## Data surfaces: clipboard, files and notification previews

| Surface | Evidence today | Specification (proposed) | MASVS and MASTG |
|---|---|---|---|
| Clipboard | Not found: no code reads or writes it; the web header does not name clipboard features. A user can paste into a `TextField` through the system, which is outside app code | Never read the clipboard programmatically; never write a token, OTP or session value to it; a future "copy" action is user-initiated, writes non-sensitive text only, and says it copied | MASVS-PRIVACY-1; no clipboard-specific MASTG test was located in the indexes opened, so none is cited |
| Files and attachments | Not found: no picker, no file permission, no storage permission on Android. Desktop keeps `secure-storage.json` and may keep a `.corrupt` copy (#13) | A future attachment uses the system picker, not broad storage access; needs a contract bump and a necessity record; [carikbot-conversation-reference](carikbot-conversation-reference.md) already lists attachment as a future approved capability only | MASVS-PRIVACY-1, MASVS-STORAGE-1, MASTG-TEST-0009 (backups) |
| Notification preview | Not found: no push method in v1; Android `POST_NOTIFICATIONS` is documented as future; iOS goes through FCM per `hosts/README.md`; Harmony unsupported | A payload carries no personal data, secret or approval detail beyond a generic line; the lock-screen text is generic; details load after opening, under the current session. Relates to the approval prompt of #27 | MASTG-TEST-0005, MASTG-BEST-0027 |
| Screenshots and recents | Not found: no `FLAG_SECURE` or recents protection; `hosts/README.md` states screenshots and recording are not covered | A screen that shows an approval or personal data is treated as sensitive in a product's review; a derived product decides whether to protect it | MASTG-TEST-0010, MASTG-BEST-0014, MASTG-BEST-0015 |
| Keyboard cache | Unverified: `TextField` sets no related attribute | Sensitive fields (password, OTP) should opt out of caching where Lynx and the platform allow; verify on a device | MASTG-TEST-0006, MASTG-BEST-0026 |

## Synthetic checks mapped to MASVS and MASTG

All checks use invented data and a mock or fake `fetch`; none needs a real person, a real backend or production. "Existing" means a test or rule already in the repository; none of these checks is implemented today.

| ID | Check | Expected result | Layer | MASVS and MASTG | Existing coverage, owner |
|---|---|---|---|---|---|
| S-01 | Compare the Android manifest permission list with an allowlist (`INTERNET`) | Any extra permission fails | Static, build | MASVS-PRIVACY-1; MASTG-TEST-0024, MASTG-TEST-0255, MASTG-DEMO-0033 | None; read by hand in this research |
| S-02 | iOS: list usage-description keys and privacy manifest of the product build | No key for an unused sensor; keys match approved features | Static, product | MASVS-PRIVACY-1; MASTG-BEST-0051 | Not applicable in this tree (no plist) |
| S-03 | HarmonyOS: list requested permissions of the product module | Only approved permissions | Static, product | MASVS-PRIVACY-1; no Harmony-specific MASTG test cited | Unverified; product |
| S-04 | Web: assert `Permissions-Policy` on the preview server and in both deploy examples denies camera, microphone, geolocation and every sensor not used; in a real browser, a capture request rejects | Header present and rejection observed | Static and browser | MASVS-PRIVACY-1 applied by analogy; no web-specific MASTG test cited | Header in three places; no test (G-01); web CSP owner #16 |
| S-05 | Mock feature with permission denied | Degraded state shown; zero calls to the capture API; fake `fetch` records zero requests carrying capture data | Mock, unit | MASVS-PRIVACY-1, MASVS-PRIVACY-4; MASTG-TEST-0024 | None |
| S-06 | Mock feature while the permission is revoked mid-session | Capture stops at the next use; state shown; no retry loop | Mock, device | MASVS-PRIVACY-4; MASTG-TEST-0024 | None |
| S-07 | App goes to the background during a mock capture | Capture stopped, buffers dropped, nothing sent; platform limits stated per target (background sensor policy differs by operating system and was not verified) | Mock, emulator, device | MASVS-PRIVACY-1 | None |
| S-08 | Logout while a mock capture or approval view is open | Server logout is called, local session record cleared even if the call fails (ADR-0004 D3), in-memory capture and approval state cleared | Mock, unit | MASVS-STORAGE-2 | The clearing rule is documented and a client test pins customer logout; no test for capture state |
| S-09 | Static scan of the built bundle and sources for clipboard, camera, location and notification APIs | Zero matches unless an approved record exists | Static | MASVS-PRIVACY-1 | Zero matches by manual search today |
| S-10 | Synthetic push payload with a marker string | Marker never appears in the lock-screen preview; generic text only | Device | MASTG-TEST-0005, MASTG-BEST-0027 | Blocked: no push in v1 |
| S-11 | Sensitive screen in the app switcher; keyboard cache for password and OTP fields | No readable content in recents where the product protects it; no cached suggestions | Device | MASTG-TEST-0010, MASTG-TEST-0006 | None; G-07, G-08 |
| S-12 | Network log of a synthetic run through denial, revocation and backgrounding | No request beyond the documented API calls | Proxy, mock | MASVS-PRIVACY-3 (transparency), MASVS-NETWORK; #18 transport owner | Existing http-only-on-loopback rule; no run |

Platform limitations: emulators and browsers do not reproduce hardware indicators, background restrictions, lock-screen previews or system permission dialogs faithfully; S-06, S-07, S-10 and S-11 need a device per target, and no device run exists for Android, iOS or HarmonyOS (status.md). The desktop windowed run has not been done on macOS or Windows. Results from a mock prove only the app's own logic.

## Gap register and ownership

Columns follow the issue's definition of done. Source and version for every row: the tree at `main` `ef54d57`. Gate for every row: Gate 9 before any implementation; no release or deploy gate is touched.

| ID | Finding | Risk | Owner | Existing issue | Proposed disposition | Test |
|---|---|---|---|---|---|---|
| G-01 | Web `Permissions-Policy` names four features and no test asserts it; the `dev` server sends none | Medium for a future sensor; low today (no sensor code) | Web deploy | #16 owns CSP and header drift; Permissions-Policy is adjacent, not named there | Add the header extension and an assertion as a new issue after review, to avoid widening #16 | S-04 |
| G-02 | No automated check keeps Android permissions minimal | Low now, rises with any new feature | Android host | None | New issue after review | S-01 |
| G-03 | No iOS plist, privacy manifest or entitlements in the tree | Unknown | Derived product, iOS host | None | Document as product-owned; verify in the first product PoC | S-02 |
| G-04 | No HarmonyOS module descriptor; permissions unverified | Unknown | Derived product, Harmony host | None | Verify in a PoC | S-03 |
| G-05 | Lynxtron permission and sandbox model unverified; entitlements, hardened runtime and signing are TODO | Unknown | Desktop | #13 and #14 cover session storage only | New research item after review; do not assume parity with a browser | S-09, S-12 |
| G-06 | Android debug-only network security config is required by the README but absent from the tree | Low; dev convenience versus release safety | Android host | #18 owns transport policy | Report to #18 as an observation; no new issue | S-12 |
| G-07 | No recents or screenshot protection; acknowledged limit for screenshots and recording | Medium for approval or personal-data screens | Derived product | Related to #27 | Product decision per screen | S-11 |
| G-08 | Keyboard-cache attributes on password and OTP inputs unverified | Low to medium | App UI | None | Verify on a device, then decide | S-11 |
| G-09 | Notification preview rules absent because push does not exist | Prospective | Host contract owner | #27 for the approval prompt | Specify with the contract bump that adds push | S-10 |
| G-10 | Desktop session file and `.corrupt` copy | Known | Desktop | #13, #14 | No new work; referenced only | None here |

Existing owners reused, no duplicate: session storage and the desktop file (#13, #14), web CSP (#16), plain http and certificate pinning (#18), approval UX (#27). The sibling research `docs/openbot-hermes-reference-2026-11-25.md` (draft PR 28) covers approval states and shares the no-new-capability stance.

## Impact assessment

- **Security.** The strongest control today is absence: no sensor code and one Android permission. Weakest points are the unverified targets and the unasserted web header. No sensitive finding was exposed in this document; no secret or real identifier was read.
- **Privacy.** No real personal data was used or stored for this research. UU 27/2022 and its data-subject, minimization and consent expectations are referenced by link; the article text was not read here and no legal conclusion is drawn (counsel needed). Any feature under the specification above needs its own privacy review.
- **Accessibility.** The specification requires permission states, explanations and stop controls to be text, in both locales and reachable by assistive technology. Live-region behavior in Lynx is not verified (see the approval research in draft PR #28).
- **No bypass.** This is research only: no production change, no Gate 9 or Gate 15 decision, no change to an accepted ADR.

## Reference status (opened 2026-11-29)

"Opened" means the address returned a successful response when requested. "Read" means text was read. "Not verified" means not checked here.

| Reference | Status |
|---|---|
| [OWASP MASVS](https://mas.owasp.org/MASVS/) | Opened; control IDs MASVS-STORAGE-1 and -2, MASVS-PLATFORM-1 to -3 and MASVS-PRIVACY-1 to -4 seen in the index; text read for MASVS-PRIVACY-1 only ("minimizes access to sensitive data and resources"); other control wording not restated |
| [OWASP MASTG](https://mas.owasp.org/MASTG/) | Opened; test, best-practice and demo IDs cited above were read from the index titles (TEST-0003, -0005, -0006, -0009, -0010, -0024, -0255; BEST-0014, -0015, -0026, -0027, -0051; DEMO-0033); test procedures not read or run |
| [MITRE ATT&CK T1123 Audio Capture](https://attack.mitre.org/techniques/T1123/) | Opened; title confirmed; used as a threat reference for covert microphone capture, procedure text not restated |
| [Issue #16](https://github.com/ahliweb/awcms-lynx/issues/16) | Opened; opening section read (web CSP and header drift) |
| UU 27/2022, official text on the ministry site (linked in #29) | Opened (successful response); article text **not read**; no article quoted |
| Android permissions overview and W3C Permissions Policy specification | Opened; not read; not relied on for any claim above |
| Background video in #29 | Not opened; the issue itself says the transcript is unavailable and it is not evidence of specific claims |
| Apple privacy and Harmony permission documentation | **Not verified at takeover**: no page was opened; platform-specific statements are limited to what the tree itself contains |
| Browser defaults for policy-controlled features not named in the header, Lynx `<input>` attributes, Lynxtron permission model, any device behavior | **Not verified at takeover** |

## Changelog
- v0.1.0 (2026-11-29): permission evidence per target, default-deny specification, data surfaces, synthetic checks S-01 to S-12 mapped to MASVS and MASTG, gap register G-01 to G-10, impact assessment, reference status; tracker status per the owner decision of 2026-11-29 (closed on merge; implementation is a new issue after review and Gate 9).
