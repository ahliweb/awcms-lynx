import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  buildCsp,
  httpOrigin,
  MTS_READY_HASH,
  parseOriginList,
  VERIFIED_WEB_CORE_VERSION,
} from '../csp.ts';

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const directive = (csp: string, name: string) =>
  csp
    .split('; ')
    .find((d) => d.startsWith(`${name} `))
    ?.split(' ')
    .slice(1) ?? [];

describe('buildCsp defaults', () => {
  const csp = buildCsp();

  test("keeps 'unsafe-eval' in script-src only (web-core needs it) and nowhere else", () => {
    expect(directive(csp, 'script-src')).toEqual([
      "'self'",
      "'wasm-unsafe-eval'",
      "'unsafe-eval'",
      'blob:',
      MTS_READY_HASH,
    ]);
    expect(csp.split("'unsafe-eval'")).toHaveLength(2);
  });

  test('is verified against the pinned @lynx-js/web-core version', () => {
    const pkg = JSON.parse(read('../../package.json')) as { dependencies: Record<string, string> };
    // Upgrading web-core fails here until the CSP rules and the hash are re-verified (README).
    expect(pkg.dependencies['@lynx-js/web-core']).toBe(VERIFIED_WEB_CORE_VERSION);
  });

  test('images and media do not allow arbitrary https hosts', () => {
    expect(directive(csp, 'img-src')).toEqual(["'self'", 'data:', 'blob:']);
    expect(directive(csp, 'media-src')).toEqual(["'self'", 'blob:']);
    expect(csp).not.toContain('https:');
    expect(csp).not.toContain('*');
  });

  test('keeps the framing, object and base restrictions', () => {
    expect(directive(csp, 'object-src')).toEqual(["'none'"]);
    expect(directive(csp, 'base-uri')).toEqual(["'none'"]);
    expect(directive(csp, 'frame-ancestors')).toEqual(["'none'"]);
    expect(directive(csp, 'form-action')).toEqual(["'self'"]);
  });
});

describe('buildCsp configuration', () => {
  test('API and storefront origins reach connect-src, img-src and media-src', () => {
    const csp = buildCsp({
      apiBaseUrl: 'https://api.example.id/v1',
      storefrontOrigin: 'https://toko.example.id',
    });
    expect(directive(csp, 'connect-src')).toEqual([
      "'self'",
      'blob:',
      'https://api.example.id',
      'https://toko.example.id',
    ]);
    expect(directive(csp, 'img-src')).toContain('https://api.example.id');
    expect(directive(csp, 'media-src')).toContain('https://toko.example.id');
  });

  test('media origins widen only img-src and media-src', () => {
    const csp = buildCsp({ mediaOrigins: 'https://cdn.example.id, https://img.example.id/x' });
    expect(directive(csp, 'img-src')).toEqual([
      "'self'",
      'data:',
      'blob:',
      'https://cdn.example.id',
      'https://img.example.id',
    ]);
    expect(directive(csp, 'connect-src')).toEqual(["'self'", 'blob:']);
    expect(directive(csp, 'script-src')).not.toContain('https://cdn.example.id');
  });

  test('https: for images and media is an explicit opt-in', () => {
    const csp = buildCsp({ allowHttpsMedia: true });
    expect(directive(csp, 'img-src')).toContain('https:');
    expect(directive(csp, 'media-src')).toContain('https:');
    expect(directive(csp, 'script-src')).not.toContain('https:');
    expect(directive(csp, 'connect-src')).not.toContain('https:');
  });

  test('ignores malformed and non-http origins instead of widening the policy', () => {
    expect(httpOrigin('javascript:alert(1)')).toBeNull();
    expect(httpOrigin('not a url')).toBeNull();
    expect(
      parseOriginList("https://a.example.id *, data:, https://b.example.id'; script-src *"),
    ).toEqual(['https://a.example.id']);
    expect(
      buildCsp({ mediaOrigins: 'x; script-src *', apiBaseUrl: "https://a.example.id'; x" }),
    ).toBe(buildCsp());
  });
});

describe('deploy examples stay in sync', () => {
  const expected = buildCsp();

  test('Caddyfile.example sends the generated CSP', () => {
    const caddy = read('../../deploy/Caddyfile.example');
    expect(caddy.match(/Content-Security-Policy "([^"]*)"/g)).toHaveLength(1);
    expect(caddy).toContain(`Content-Security-Policy "${expected}"`);
    // the /api proxy gets the same headers as the static files
    expect(caddy.match(/import security_headers/g)).toHaveLength(2);
  });

  test('nginx snippet sends the generated CSP plus HSTS and nosniff', () => {
    const snippet = read('../../deploy/nginx-security-headers.conf.example');
    expect(snippet).toContain(`add_header Content-Security-Policy "${expected}" always;`);
    expect(snippet).toContain('add_header X-Content-Type-Options "nosniff" always;');
    expect(snippet).toContain(
      'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
    );
  });

  test('every nginx location includes the snippet and repeats no header itself', () => {
    const conf = read('../../deploy/nginx.conf.example');
    const locations = conf.match(/^ {4}location [^{]*\{[\s\S]*?^ {4}\}/gm) ?? [];
    expect(locations).toHaveLength(3);
    for (const block of locations) {
      expect(block).toContain('include /etc/nginx/snippets/awcms-lynx-security-headers.conf;');
    }
    expect(conf).not.toMatch(
      /add_header (Content-Security-Policy|Strict-Transport|X-Content-Type)/,
    );
    expect(locations.some((l) => l.includes('proxy_pass'))).toBe(true);
  });
});
