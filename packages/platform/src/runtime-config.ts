/**
 * Runtime configuration: which backend this build talks to and how.
 *
 * Two layers, the later one winning field by field:
 *
 *   1. Build-time defaults — the app inlines `PUBLIC_AWCMS_*` variables when
 *      it is bundled (apps/mobile/lynx.config.ts). One bundle per environment.
 *   2. `lynx.__globalProps` — set by the host at mount time (`<lynx-view
 *      global-props>` on the Web, `globalProps` on the native LynxView builder,
 *      Lynxtron's `lynxPreference`). Lets one signed native binary point at a
 *      staging or production backend without rebuilding the bundle.
 *
 * Nothing here is secret. A value that must stay secret (a machine credential,
 * a provider key) never belongs in a client bundle or in globalProps —
 * docs/security.md explains why and what to do instead.
 */

export type BackendKind = 'awcms' | 'awcms-one';
export type AppLocale = 'en' | 'id';

export interface RuntimeConfig {
  /** `awcms` = staff/member app against ahliweb/awcms; `awcms-one` = customer app against ahliweb/awcms-one commerce. */
  backend: BackendKind;
  /** Origin (or origin + path prefix) of the AWCMS backend, e.g. `https://cms.example.id`. No trailing slash. */
  apiBaseUrl: string;
  /** awcms-one only: origin of the deployed Astro storefront that serves the static catalog index. */
  storefrontOrigin: string | null;
  /** awcms only: tenant UUID sent as `X-AWCMS-Tenant-ID`. Null = let login ask for a membership. */
  tenantId: string | null;
  locale: AppLocale;
  appName: string;
  environment: 'development' | 'production';
  /**
   * Build-time only (`PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP`); `globalProps`
   * cannot set it. Lets a production build use plain http to a private-LAN or
   * `.local` backend (offline-LAN products). See docs/security.md §Transport.
   */
  allowInsecureLanHttp: boolean;
}

export class RuntimeConfigError extends Error {
  readonly field: keyof RuntimeConfig;
  constructor(field: keyof RuntimeConfig, message: string) {
    super(`${field}: ${message}`);
    this.name = 'RuntimeConfigError';
    this.field = field;
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/**
 * Which hosts may be reached over plain http (docs/security.md §Transport):
 *
 *   - production build: loopback only (`localhost`, `127.0.0.0/8`, `[::1]`),
 *     where nothing leaves the device. A private-LAN or `.local` backend needs
 *     the explicit build flag `allowInsecureLanHttp`. `10.0.2.2` (the Android
 *     emulator's alias for the dev machine) is NOT loopback: on a real device
 *     it is an ordinary address in `10.0.0.0/8` that any hostile Wi-Fi can
 *     serve, so it counts as LAN.
 *   - development build: loopback plus the private LAN, as before.
 *
 * Every other backend must be https. The default policy is the strictest one
 * (production, no LAN), so a caller that forgets the policy fails closed.
 *
 * Parsed with regular expressions on purpose: the Lynx background thread has
 * no `URL` global (docs/lynx-runtime.md), and this code runs there.
 */
export interface BaseUrlPolicy {
  environment: RuntimeConfig['environment'];
  allowInsecureLanHttp: boolean;
}

const STRICT_POLICY: BaseUrlPolicy = { environment: 'production', allowInsecureLanHttp: false };

const BASE_URL_PATTERN = /^(https?):\/\/([a-z0-9.-]+|\[[0-9a-f:]+\])(:\d{1,5})?(\/[^?#\s]*)?$/i;

export function normaliseBaseUrl(
  raw: string,
  field: keyof RuntimeConfig,
  policy: BaseUrlPolicy = STRICT_POLICY,
): string {
  if (/^[a-z][a-z0-9+.-]*:\/\/[^/]*@/i.test(raw)) {
    throw new RuntimeConfigError(field, 'must not embed credentials');
  }
  if (/[?#]/.test(raw)) throw new RuntimeConfigError(field, 'must not carry a query or fragment');
  const match = BASE_URL_PATTERN.exec(raw);
  if (!match) throw new RuntimeConfigError(field, `"${raw}" is not an absolute http(s) URL`);
  const scheme = (match[1] ?? '').toLowerCase();
  const host = (match[2] ?? '').toLowerCase();
  const port = match[3] ?? '';
  const path = (match[4] ?? '').replace(/\/+$/, '');
  if (scheme === 'http' && !isCleartextAllowed(host, policy)) {
    throw new RuntimeConfigError(
      field,
      policy.environment === 'production'
        ? 'must be https (production builds allow http only for loopback; ' +
            'offline-LAN products opt in with PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP)'
        : 'must be https (http only for loopback / private LAN)',
    );
  }
  return `${scheme}://${host}${port}${path}`;
}

/** Dotted-quad IPv4 with each octet 0-255 and no leading zeros, else null. */
function ipv4Octets(host: string): number[] | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return null;
  const octets: number[] = [];
  for (const part of match.slice(1)) {
    if (part.length > 1 && part.startsWith('0')) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    octets.push(octet);
  }
  return octets;
}

/** `localhost`, `127.0.0.0/8` and `[::1]`: traffic that never leaves the device. */
export function isLoopbackHost(host: string): boolean {
  if (host === 'localhost' || host === '[::1]') return true;
  return ipv4Octets(host)?.[0] === 127;
}

/** RFC 1918 ranges (including the emulator alias `10.0.2.2`) and `*.local` (mDNS). */
export function isPrivateLanHost(host: string): boolean {
  const octets = ipv4Octets(host);
  if (octets) {
    const [a, b] = octets as [number, number, number, number];
    return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
  }
  return host.endsWith('.local');
}

/** Loopback or private LAN: what a development build may reach over http. */
export function isLocalHost(host: string): boolean {
  return isLoopbackHost(host) || isPrivateLanHost(host);
}

function isCleartextAllowed(host: string, policy: BaseUrlPolicy): boolean {
  if (isLoopbackHost(host)) return true;
  if (policy.environment === 'development' || policy.allowInsecureLanHttp) {
    return isPrivateLanHost(host);
  }
  return false;
}

export function resolveRuntimeConfig(
  defaults: Partial<Record<keyof RuntimeConfig, unknown>>,
  globalProps?: unknown,
): RuntimeConfig {
  const props =
    globalProps && typeof globalProps === 'object' ? (globalProps as Record<string, unknown>) : {};
  const pick = (key: keyof RuntimeConfig) => text(props[key]) ?? text(defaults[key]);

  const backend = pick('backend') ?? 'awcms-one';
  if (backend !== 'awcms' && backend !== 'awcms-one') {
    throw new RuntimeConfigError('backend', `must be "awcms" or "awcms-one", got "${backend}"`);
  }
  const apiBase = pick('apiBaseUrl');
  if (!apiBase) throw new RuntimeConfigError('apiBaseUrl', 'is required');
  const storefront = pick('storefrontOrigin');
  const tenantId = pick('tenantId');
  if (tenantId && !UUID_PATTERN.test(tenantId)) {
    throw new RuntimeConfigError('tenantId', 'must be a UUID');
  }
  const locale = pick('locale') === 'en' ? 'en' : 'id';
  // A host can tighten but never relax: `production` from either layer wins, so
  // a globalProps `environment: 'development'` cannot re-enable LAN http.
  const environment =
    text(defaults.environment) === 'production' || text(props.environment) === 'production'
      ? 'production'
      : 'development';
  // Build-time only; deliberately not read from globalProps.
  const allowInsecureLanHttp =
    defaults.allowInsecureLanHttp === true || text(defaults.allowInsecureLanHttp) === 'true';
  const policy: BaseUrlPolicy = { environment, allowInsecureLanHttp };

  return {
    backend,
    apiBaseUrl: normaliseBaseUrl(apiBase, 'apiBaseUrl', policy),
    storefrontOrigin: storefront ? normaliseBaseUrl(storefront, 'storefrontOrigin', policy) : null,
    tenantId: tenantId ?? null,
    locale,
    appName: pick('appName') ?? 'AWCMS Lynx',
    environment,
    allowInsecureLanHttp,
  };
}
