/**
 * Regression tests for LCX-333 (HackenProof): the developer's SECRET-KEY
 * must never leave the machine in cleartext.
 *
 * The bug: Configuration used to place the raw secret in the shared axios
 * instance's default `x-access-sign` header. Authenticated methods
 * override it with a per-request HMAC, but market-data methods don't set
 * auth headers at all — and axios MERGES per-request headers with
 * instance defaults — so every public market-data call emitted the raw
 * secret on the wire.
 *
 * These tests run fully offline: the axios adapter is stubbed so we can
 * assert on the FINAL merged headers exactly as they would be sent.
 */
import { Configuration } from '../src/config';
import { LcxApi } from '../src/api/lcxApi';

const API_KEY = 'test-api-key-LCX333';
const SECRET_KEY = 'test-secret-key-LCX333';

const makeConfig = () =>
  new Configuration({
    baseOptions: {
      headers: {
        'API-KEY': API_KEY,
        'SECRET-KEY': SECRET_KEY,
      },
    },
  });

// Stub the instance adapter: no network I/O, captures the merged request
// config (headers as they would go on the wire).
const captureAdapter = (config: Configuration) => {
  const captured: { headers: any | null } = { headers: null };
  config.axiosInstance.defaults.adapter = async (requestConfig: any) => {
    captured.headers =
      typeof requestConfig.headers?.toJSON === 'function'
        ? requestConfig.headers.toJSON()
        : requestConfig.headers;
    return {
      data: { status: 'success', data: [] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: requestConfig,
    } as any;
  };
  return captured;
};

const lowerKeys = (headers: any) =>
  Object.keys(headers || {}).map((k) => k.toLowerCase());

describe('LCX-333: secret key must never be sent in cleartext', () => {
  test('default axios instance carries no auth/secret headers', () => {
    const config = makeConfig();
    const defaults: any = config.axiosInstance.defaults.headers;

    // axios v1 nests shared defaults under `common` as well as top level —
    // check both buckets.
    const buckets = [defaults, defaults?.common].filter(Boolean);
    for (const bucket of buckets) {
      expect(bucket['x-access-key'] ?? undefined).toBeUndefined();
      expect(bucket['x-access-sign'] ?? undefined).toBeUndefined();
    }

    // Belt and braces: the raw secret must not appear anywhere in the
    // serialized defaults.
    expect(JSON.stringify(defaults)).not.toContain(SECRET_KEY);
  });

  const marketDataCalls: Array<[string, (client: LcxApi) => Promise<any>]> = [
    ['orderBookDetailsGet (GET)', (c) => c.orderBookDetailsGet({ pair: 'LCX/EUR' })],
    [
      'marketKlineDetailsGet (POST)',
      (c) =>
        c.marketKlineDetailsGet({
          pair: 'LCX/EUR',
          resolution: '60',
          from: 1633776000,
          to: 1633779600,
        }),
    ],
    ['marketPairsGet (no payload)', (c) => c.marketPairsGet()],
    ['marketTickersGet (no payload)', (c) => c.marketTickersGet()],
  ];

  test.each(marketDataCalls)(
    'market-data request emits no auth headers — %s',
    async (_name, invoke) => {
      const config = makeConfig();
      const captured = captureAdapter(config);
      const client = new LcxApi(config);

      await invoke(client);

      expect(captured.headers).not.toBeNull();
      const keys = lowerKeys(captured.headers);
      expect(keys).not.toContain('x-access-key');
      expect(keys).not.toContain('x-access-sign');
      expect(JSON.stringify(captured.headers)).not.toContain(SECRET_KEY);
    },
  );

  test('authenticated request signs with an HMAC — never the raw secret', async () => {
    const config = makeConfig();
    const captured = captureAdapter(config);
    const client = new LcxApi(config);

    await client.openOrdersGet({ pair: 'LCX/EUR', offset: 1 });

    expect(captured.headers).not.toBeNull();
    const headers: any = captured.headers;

    // Auth headers must be present on authenticated calls…
    expect(headers['x-access-key']).toBe(API_KEY);
    expect(headers['x-access-sign']).toBeDefined();

    // …but x-access-sign must be a Base64 HMAC digest, not the secret.
    expect(headers['x-access-sign']).not.toBe(SECRET_KEY);
    expect(JSON.stringify(headers)).not.toContain(SECRET_KEY);
    // Base64 of a SHA-256 digest is 44 chars ending in '='.
    expect(String(headers['x-access-sign'])).toMatch(/^[A-Za-z0-9+/]{43}=$/);
  });
});
