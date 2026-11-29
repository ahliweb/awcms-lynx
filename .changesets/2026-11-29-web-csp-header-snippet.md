---
bump: patch
type: fix
impact: public
---

# Tighter web host CSP and a single nginx header snippet

Issue #16. The web host CSP allowed images and media from any https host, and the nginx example repeated the header set per location (drift risk) while the `/api/` proxy location sent only `nosniff`.

- The CSP is now built by `buildCsp()` in `apps/web/src/csp.ts` (used by `preview`). `img-src` and `media-src` allow only `'self'`, `data:`/`blob:`, the API and storefront origins and the new `PUBLIC_AWCMS_MEDIA_ORIGINS`; `https:` is an explicit opt-in (`PUBLIC_AWCMS_CSP_ALLOW_HTTPS_MEDIA=true`). Malformed origins, and origins that could inject a directive, are ignored.
- `'unsafe-eval'` stays: `@lynx-js/web-core` 0.26.5 still builds the app JS with `Function` and `eval` (evidence in `apps/web/README.md`). A test pins the verified web-core version so an upgrade forces a re-check.
- nginx: new `nginx-security-headers.conf.example` is `include`d by every location, so `/api/` also sends CSP, HSTS and `nosniff`. `Caddyfile.example` uses one `security_headers` snippet for static files and the `/api` proxy.
- New `apps/web/src/__tests__/csp.test.ts` locks the policy and compares the Caddy and nginx examples with the generated default.
- Docs: `apps/web/README.md`, `docs/deployment(.id).md` and the web host row of `docs/security(.id).md`. Neither Caddy nor nginx was run here.
