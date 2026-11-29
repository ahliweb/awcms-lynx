import { describe, expect, test } from 'bun:test';
import { createHostBridge, createMemoryHostBridge, createSecureKeyValueStore } from '../bridge.ts';
import { HOST_BRIDGE_MODULE, parseHostReply, validateHostParams } from '../contract.ts';
import {
  type BaseUrlPolicy,
  isLoopbackHost,
  isPrivateLanHost,
  normaliseBaseUrl,
  RuntimeConfigError,
  resolveRuntimeConfig,
} from '../runtime-config.ts';

describe('parseHostReply', () => {
  test('accepts an object and its JSON string identically', () => {
    const reply = { ok: true as const, result: { value: 'x' } };
    expect(parseHostReply(reply)).toEqual(reply);
    expect(parseHostReply(JSON.stringify(reply))).toEqual(reply);
  });
  test('turns garbage into a HOST_ERROR instead of throwing', () => {
    expect(parseHostReply('not json')).toMatchObject({ ok: false, error: { code: 'HOST_ERROR' } });
    expect(parseHostReply(undefined)).toMatchObject({ ok: false });
  });
});

describe('validateHostParams', () => {
  test('restricts storage keys to the awcms-lynx namespace', () => {
    expect(validateHostParams('secureStorage.get', { key: 'awcms-lynx:session' })).toBeNull();
    expect(validateHostParams('secureStorage.get', { key: 'other:session' })).toBe('key');
    expect(validateHostParams('secureStorage.set', { key: 'awcms-lynx:s', value: 1 })).toBe(
      'value',
    );
  });
  test('link.open only allows http(s)', () => {
    expect(validateHostParams('link.open', { url: 'https://example.id' })).toBeNull();
    expect(validateHostParams('link.open', { url: 'javascript:alert(1)' })).toBe('url');
    expect(validateHostParams('link.open', { url: 'file:///etc/passwd' })).toBe('url');
  });
});

describe('createHostBridge', () => {
  test('falls back to memory when no host module exists (Lynx Explorer)', async () => {
    const bridge = createHostBridge({ nativeModules: {} });
    expect(bridge.transport).toBe('memory');
    expect((await bridge.invoke('app.info', {})).secureStorage).toBe('memory');
  });

  test('prefers the custom native module over the built-in bridge', async () => {
    const calls: string[] = [];
    const nativeModules = {
      [HOST_BRIDGE_MODULE]: {
        call: (method: string, _p: object, cb: (r: unknown) => void) => {
          calls.push(`native:${method}`);
          cb(JSON.stringify({ ok: true, result: { value: 'from-native' } }));
        },
      },
      bridge: { call: () => calls.push('builtin') },
    };
    const bridge = createHostBridge({ nativeModules });
    expect(bridge.transport).toBe('native-module');
    expect(await bridge.invoke('secureStorage.get', { key: 'awcms-lynx:k' })).toEqual({
      value: 'from-native',
    });
    expect(calls).toEqual(['native:secureStorage.get']);
  });

  test('uses the built-in bridge on Web/Lynxtron and surfaces host errors', async () => {
    const nativeModules = {
      bridge: {
        call: (_m: string, _p: object, cb: (r: unknown) => void) =>
          cb({ ok: false, error: { code: 'STORAGE_UNAVAILABLE', message: 'nope' } }),
      },
    };
    const bridge = createHostBridge({ nativeModules });
    expect(bridge.transport).toBe('lynx-bridge');
    await expect(bridge.invoke('secureStorage.get', { key: 'awcms-lynx:k' })).rejects.toMatchObject(
      {
        code: 'STORAGE_UNAVAILABLE',
      },
    );
  });

  test('rejects invalid params before reaching the host', async () => {
    let reached = false;
    const bridge = createHostBridge({
      nativeModules: { bridge: { call: () => (reached = true) } },
    });
    await expect(bridge.invoke('link.open', { url: 'intent://x' })).rejects.toMatchObject({
      code: 'FORBIDDEN_SCHEME',
    });
    await expect(bridge.invoke('link.open', { url: 'https://a@b.example' })).rejects.toMatchObject({
      code: 'INVALID_PARAMS',
    });
    expect(reached).toBe(false);
  });

  test('times out a host that never answers', async () => {
    const bridge = createHostBridge({
      nativeModules: { bridge: { call: () => {} } },
      timeoutMs: 20,
    });
    await expect(bridge.invoke('app.info', {})).rejects.toMatchObject({ code: 'HOST_TIMEOUT' });
  });
});

test('createSecureKeyValueStore round-trips through the bridge', async () => {
  const kv = createSecureKeyValueStore(createMemoryHostBridge());
  await kv.setItem('awcms-lynx:session', 'token');
  expect(await kv.getItem('awcms-lynx:session')).toBe('token');
  await kv.removeItem('awcms-lynx:session');
  expect(await kv.getItem('awcms-lynx:session')).toBeNull();
});

describe('runtime config', () => {
  test('globalProps override build-time defaults field by field', () => {
    const config = resolveRuntimeConfig(
      { backend: 'awcms-one', apiBaseUrl: 'https://cms.example.id/', locale: 'id' },
      { apiBaseUrl: 'https://staging-cms.example.id' },
    );
    expect(config).toMatchObject({
      backend: 'awcms-one',
      apiBaseUrl: 'https://staging-cms.example.id',
      locale: 'id',
      tenantId: null,
      storefrontOrigin: null,
    });
  });
  test('refuses credentials, query strings and non-http schemes', () => {
    expect(() => normaliseBaseUrl('https://u:p@cms.example.id', 'apiBaseUrl')).toThrow(
      /credentials/,
    );
    expect(() => normaliseBaseUrl('https://cms.example.id/?x=1', 'apiBaseUrl')).toThrow(/query/);
    expect(() => normaliseBaseUrl('ftp://cms.example.id', 'apiBaseUrl')).toThrow(
      RuntimeConfigError,
    );
    expect(normaliseBaseUrl('https://cms.example.id/api/', 'apiBaseUrl')).toBe(
      'https://cms.example.id/api',
    );
  });

  describe('plain http policy', () => {
    const release: BaseUrlPolicy = { environment: 'production', allowInsecureLanHttp: false };
    const releaseLan: BaseUrlPolicy = { environment: 'production', allowInsecureLanHttp: true };
    const dev: BaseUrlPolicy = { environment: 'development', allowInsecureLanHttp: false };
    const accepts = (url: string, policy?: BaseUrlPolicy) => {
      expect(normaliseBaseUrl(url, 'apiBaseUrl', policy)).toBe(url);
    };
    const refuses = (url: string, policy?: BaseUrlPolicy) => {
      expect(() => normaliseBaseUrl(url, 'apiBaseUrl', policy)).toThrow(RuntimeConfigError);
    };
    const loopback = [
      'http://localhost:4321',
      'http://127.0.0.1:4321',
      'http://127.255.255.254',
      'http://[::1]:4321',
    ];
    const lan = [
      'http://192.168.1.20:4321',
      'http://10.1.2.3',
      'http://10.0.2.2:4321',
      'http://172.16.0.5',
      'http://172.31.255.255',
      'http://kasir.local:4321',
    ];

    test('a release build (and the default policy) accepts http only on loopback', () => {
      for (const url of loopback) {
        accepts(url, release);
        accepts(url);
      }
      for (const url of lan) {
        refuses(url, release);
        refuses(url);
      }
      refuses('http://cms.example.id', release);
    });

    test('the emulator alias 10.0.2.2 is LAN, not loopback, in a release build', () => {
      refuses('http://10.0.2.2:4321', release);
      accepts('http://10.0.2.2:4321', releaseLan);
      accepts('http://10.0.2.2:4321', dev);
    });

    test('the offline-LAN flag opens private LAN and .local, never the internet', () => {
      for (const url of [...loopback, ...lan]) accepts(url, releaseLan);
      refuses('http://cms.example.id', releaseLan);
      refuses('http://172.32.0.1', releaseLan);
      refuses('http://172.15.0.1', releaseLan);
      refuses('http://192.169.0.1', releaseLan);
      refuses('http://11.0.0.1', releaseLan);
    });

    test('a development build accepts loopback and LAN, still not the internet', () => {
      for (const url of [...loopback, ...lan]) accepts(url, dev);
      refuses('http://cms.example.id', dev);
    });

    test('https is accepted everywhere', () => {
      for (const policy of [release, releaseLan, dev]) accepts('https://cms.example.id', policy);
    });

    test('IPv4 octets are validated, so out-of-range and lookalike hosts are not "local"', () => {
      for (const url of [
        'http://10.0.0.999',
        'http://10.256.0.1',
        'http://192.168.1.300',
        'http://172.16.0.256',
        'http://127.0.0.256',
        'http://010.0.0.1',
        'http://127.1',
        'http://10.0.0.1.evil.example',
        'http://127.0.0.1.evil.example',
        'http://localhost.evil.example',
        'http://evil.example.local.example',
      ]) {
        refuses(url, dev);
        refuses(url, releaseLan);
      }
      expect(isLoopbackHost('127.0.0.256')).toBe(false);
      expect(isPrivateLanHost('10.0.0.999')).toBe(false);
      expect(isPrivateLanHost('172.16.0.1')).toBe(true);
    });

    test('the error tells a release build how to opt in, a dev build does not', () => {
      expect(() => normaliseBaseUrl('http://192.168.1.2', 'apiBaseUrl', release)).toThrow(
        /PUBLIC_AWCMS_ALLOW_INSECURE_LAN_HTTP/,
      );
      expect(() => normaliseBaseUrl('http://cms.example.id', 'apiBaseUrl', dev)).toThrow(
        /loopback \/ private LAN/,
      );
    });
  });

  describe('resolveRuntimeConfig applies the policy', () => {
    const lanUrl = 'http://192.168.1.20:4321';
    test('a production build refuses a LAN backend unless the build flag is set', () => {
      expect(() => resolveRuntimeConfig({ apiBaseUrl: lanUrl, environment: 'production' })).toThrow(
        /apiBaseUrl/,
      );
      expect(
        resolveRuntimeConfig({
          apiBaseUrl: lanUrl,
          environment: 'production',
          allowInsecureLanHttp: true,
        }),
      ).toMatchObject({ apiBaseUrl: lanUrl, allowInsecureLanHttp: true });
    });
    test('a production build still accepts loopback; development accepts LAN', () => {
      expect(
        resolveRuntimeConfig({ apiBaseUrl: 'http://localhost:4321', environment: 'production' }),
      ).toMatchObject({ environment: 'production' });
      expect(resolveRuntimeConfig({ apiBaseUrl: lanUrl })).toMatchObject({
        environment: 'development',
        apiBaseUrl: lanUrl,
        allowInsecureLanHttp: false,
      });
    });
    test('globalProps cannot relax a production build', () => {
      const defaults = { apiBaseUrl: 'https://cms.example.id', environment: 'production' };
      expect(resolveRuntimeConfig(defaults, { environment: 'development' }).environment).toBe(
        'production',
      );
      expect(() =>
        resolveRuntimeConfig(defaults, { environment: 'development', apiBaseUrl: lanUrl }),
      ).toThrow(/apiBaseUrl/);
      expect(() =>
        resolveRuntimeConfig(defaults, { allowInsecureLanHttp: true, apiBaseUrl: lanUrl }),
      ).toThrow(/apiBaseUrl/);
    });
    test('globalProps can tighten a development build to production', () => {
      expect(() =>
        resolveRuntimeConfig({ apiBaseUrl: lanUrl }, { environment: 'production' }),
      ).toThrow(/apiBaseUrl/);
    });
    test('storefrontOrigin follows the same policy', () => {
      expect(() =>
        resolveRuntimeConfig({
          apiBaseUrl: 'https://cms.example.id',
          storefrontOrigin: lanUrl,
          environment: 'production',
        }),
      ).toThrow(/storefrontOrigin/);
    });
  });
  test('validates backend and tenant id', () => {
    expect(() =>
      resolveRuntimeConfig({ backend: 'wordpress', apiBaseUrl: 'https://a.id' }),
    ).toThrow(/backend/);
    expect(() => resolveRuntimeConfig({ apiBaseUrl: 'https://a.id', tenantId: 'acme' })).toThrow(
      /UUID/,
    );
    expect(() => resolveRuntimeConfig({})).toThrow(/apiBaseUrl/);
  });
});
