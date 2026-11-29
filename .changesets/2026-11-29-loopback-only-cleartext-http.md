---
bump: minor
type: fix
impact: public
---

# Production builds accept plain http only for loopback

Issue #18. `normaliseBaseUrl` accepted plain `http` for any private-LAN or `*.local` host in every build, so a release build on hostile Wi-Fi (or against an mDNS-spoofed `*.local` name) would send the bearer token in clear. The base URL can also be overridden by the host through `globalProps`.

- Production builds now accept `http` only for loopback (`localhost`, `127.0.0.0/8`, `[::1]`). The Android emulator alias `10.0.2.2` counts as LAN, not loopback, because on a real device it is an ordinary `10.0.0.0/8` address.
- New build-time flag `PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP=true` (apps/mobile, apps/desktop) restores private-LAN and `*.local` http in a production build, for offline-LAN products. `globalProps` cannot set it, and `environment: production` from either the build or the host wins, so a host cannot relax a release build. New resolved config field `allowInsecureLanHttp`.
- Development builds keep accepting loopback and LAN.
- `normaliseBaseUrl` takes an optional policy as a third argument and defaults to the strictest one (production, no LAN). New helpers `isLoopbackHost` and `isPrivateLanHost`; `isLocalHost` is their union.
- IPv4 octets are validated (0-255, no leading zeros): `10.0.0.999`, `010.0.0.1` and `127.0.0.1.evil.example` are no longer "local".
- Behaviour change for derived products: a production build pointing at a private-LAN or `.local` http backend now fails at start-up with a config error until the flag is set.
- Docs: new "Transport" section in `docs/security.md` (policy table, and the decision not to pin certificates in the template, with when a product should), `docs/development.md`, `docs/deployment.md`, `.env.example` files, with Indonesian mirrors.
