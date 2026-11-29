---
bump: patch
type: fix
impact: public
---

# The desktop session store no longer keeps `.corrupt` copies, and the docs name the real backend per host

Issues #13 and #14. A corrupt `secure-storage.json` was renamed to `.corrupt` and kept, so a bearer token could outlive sign-out in a file nothing reads. The security docs also listed "OS keyring" for desktop although the host uses an unencrypted owner-only file.

- Fix: `FileSecretStore` logs one line (no content) and deletes an unreadable file instead of keeping it; a `.corrupt` copy left by an earlier version is removed on the next load; if removal fails the file is blanked.
- Tests: corrupt file is deleted and the log never carries its content; a legacy `.corrupt` is removed; after sign-out no file in the store directory contains the token, including after a corrupt-file event.
- Checked: Lynxtron 0.0.30 exposes no `safeStorage`, keyring, keychain or DPAPI API, so encryption at rest with an OS-keystore key is not possible without a new dependency or native helper. None was added. Desktop keeps `secureStorage: 'app-file'` (unencrypted); issue #13 item 2 stays open until a keystore is available.
- Docs: new [ADR-0007](../docs/adr/0007-desktop-session-store-stays-an-owner-only-file-until-lynxtron-has-a-keystore.md) (proposed); `docs/security.md` names `keychain`, `android-keystore`, `harmony-huks`, `app-file` (not encrypted at rest) and `browser-storage`; ADR-0004 D1, `docs/status.md`, `apps/desktop/README.md`, with Indonesian mirrors.
