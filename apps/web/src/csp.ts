/**
 * Content-Security-Policy of the Lynx for Web host page, as a pure function so it
 * unit-tests under `bun test` (src/__tests__/csp.test.ts) and so rsbuild.config.ts
 * (`preview`) and the deploy examples cannot drift apart: the test compares the
 * examples in deploy/ with `buildCsp()` of an empty configuration.
 *
 * Each source was verified in Chromium against main.web.bundle by removing it in turn.
 *
 *  - script-src 'unsafe-eval':  STILL REQUIRED by @lynx-js/web-core 0.26.5 (re-read of its
 *                               dist, see apps/web/README.md): the background worker
 *                               (web-core-worker-chunk.js) builds the app JS with
 *                               `Function("postMessage","module","exports","lynxCoreInject",...)`
 *                               and lynx-core-chunk.js `eval()`s dynamic component scripts.
 *                               There is deliberately no switch to drop it: the app does not
 *                               start without it. Re-check on every web-core upgrade.
 *  - script-src blob:           web-core loads decoded bundle chunks from blob: URLs.
 *  - script-src <hash>:         the one inline script web-core injects into its sandboxed iframe.
 *  - script-src 'wasm-unsafe-eval': web-core compiles WebAssembly; implied by 'unsafe-eval'
 *                               today, listed so dropping 'unsafe-eval' later is a one-line change.
 *  - style-src 'unsafe-inline' + blob: Lynx writes element styles inline and attaches a blob:
 *                               stylesheet in the shadow root.
 *  - connect-src blob:          web-core reads the blob: chunks with XHR.
 *  - worker-src 'self':         web-core's workers are same-origin modules.
 *  - img-src / media-src:       'self', data:/blob:, plus ONLY the origins the product
 *                               configures. `https:` (any host) is an explicit opt-in.
 */
import { createHash } from 'node:crypto';

/** The web-core version whose dist the rules above (and the hash) were verified against. */
export const VERIFIED_WEB_CORE_VERSION = '0.26.5';

/**
 * The one inline script web-core puts into the sandboxed iframe it runs the main-thread
 * script in (dist/client/mainthread/createIFrameRealm.js). A CSP hash allows exactly this
 * script without 'unsafe-inline'.
 */
export const MTS_READY_SCRIPT = 'parent.postMessage("lynx:mtsready","*")';
export const MTS_READY_HASH = `'sha256-${createHash('sha256').update(MTS_READY_SCRIPT).digest('base64')}'`;

/** Origin of an http(s) URL, or null (empty, malformed, other scheme). */
export function httpOrigin(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    // WHATWG URL accepts `'` and `;` in a host; either would inject a directive or quote into
    // the policy, so only plain host[:port] origins are allowed through.
    return /^https?:\/\/[A-Za-z0-9.:[\]-]+$/.test(url.origin) ? url.origin : null;
  } catch {
    return null;
  }
}

/** Parse a comma/whitespace separated list of URLs into unique http(s) origins; bad entries are dropped. */
export function parseOriginList(raw: string | undefined): string[] {
  const out = new Set<string>();
  for (const part of (raw ?? '').split(/[\s,]+/)) {
    const o = httpOrigin(part);
    if (o) out.add(o);
  }
  return [...out];
}

export interface CspConfig {
  /** `PUBLIC_AWCMS_API_BASE_URL` */
  apiBaseUrl?: string;
  /** `PUBLIC_AWCMS_STOREFRONT_ORIGIN` */
  storefrontOrigin?: string;
  /** `PUBLIC_AWCMS_MEDIA_ORIGINS`: extra image/media origins (CDN), comma/space separated. */
  mediaOrigins?: string;
  /** `PUBLIC_AWCMS_CSP_ALLOW_HTTPS_MEDIA=true`: allow images/media from any https host. */
  allowHttpsMedia?: boolean;
}

export function buildCsp(config: CspConfig = {}): string {
  const backend = [httpOrigin(config.apiBaseUrl), httpOrigin(config.storefrontOrigin)].filter(
    (o): o is string => o !== null,
  );
  const connect = new Set(["'self'", 'blob:', ...backend]);
  const media = new Set<string>([...backend, ...parseOriginList(config.mediaOrigins)]);
  const https = config.allowHttpsMedia ? ' https:' : '';
  const extra = media.size ? ` ${[...media].join(' ')}` : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval' blob: ${MTS_READY_HASH}`,
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline' blob:",
    `img-src 'self' data: blob:${extra}${https}`,
    "font-src 'self' data:",
    `media-src 'self' blob:${extra}${https}`,
    `connect-src ${[...connect].join(' ')}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
