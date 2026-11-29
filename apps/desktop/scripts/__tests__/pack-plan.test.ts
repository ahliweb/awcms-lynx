import { describe, expect, test } from 'bun:test';
import { planPack, UNSIGNED_MAC_NAME, UNSIGNED_NSIS_NAME } from '../pack-plan.ts';

const APPLE_ID = { APPLE_ID: 'a', APPLE_APP_SPECIFIC_PASSWORD: 'b', APPLE_TEAM_ID: 'c' };

describe('planPack', () => {
  test('no identity: unsigned, explicit identity=null, labelled artifacts, warning', () => {
    for (const platform of ['darwin', 'win32', 'linux']) {
      const plan = planPack({}, platform);
      expect(plan.mode).toBe('unsigned');
      expect(plan.errors).toEqual([]);
      expect(plan.args).toContain('-c.mac.identity=null');
      expect(plan.args).toContain(`-c.mac.artifactName=${UNSIGNED_MAC_NAME}`);
      expect(plan.args).toContain(`-c.nsis.artifactName=${UNSIGNED_NSIS_NAME}`);
      expect(plan.warnings.join(' ')).toContain('UNSIGNED');
    }
    expect(UNSIGNED_MAC_NAME).toContain('-UNSIGNED.');
    expect(UNSIGNED_NSIS_NAME).toContain('-UNSIGNED.');
  });

  test('empty or blank variables count as not configured', () => {
    expect(planPack({ CSC_LINK: '', CSC_NAME: '  ' }, 'darwin').mode).toBe('unsigned');
  });

  test('release flag without identity fails clearly and builds nothing', () => {
    const plan = planPack({ AWCMS_DESKTOP_RELEASE: '1' }, 'win32');
    expect(plan.errors).toHaveLength(1);
    expect(plan.errors[0]).toContain('Refusing to build a release');
    expect(plan.args).toEqual([]);
  });

  test('macOS identity with notarisation credentials: signed, hardened runtime, notarize', () => {
    const plan = planPack({ CSC_LINK: 'x', ...APPLE_ID }, 'darwin');
    expect(plan.mode).toBe('signed');
    expect(plan.errors).toEqual([]);
    expect(plan.args).toEqual(['-c.mac.hardenedRuntime=true', '-c.mac.notarize=true']);
    expect(
      planPack(
        {
          CSC_NAME: 'Developer ID',
          APPLE_API_KEY: '1',
          APPLE_API_KEY_ID: '2',
          APPLE_API_ISSUER: '3',
        },
        'darwin',
      ).errors,
    ).toEqual([]);
  });

  test('macOS identity without notarisation credentials is an error, not a silent downgrade', () => {
    const plan = planPack({ CSC_LINK: 'x', APPLE_ID: 'a' }, 'darwin');
    expect(plan.errors[0]).toContain('notarisation credentials');
  });

  test('Windows identity: signed with no extra args; CSC_LINK alone does not sign on macOS-only keys', () => {
    expect(planPack({ WIN_CSC_LINK: 'x' }, 'win32')).toMatchObject({
      mode: 'signed',
      args: [],
      errors: [],
    });
    expect(planPack({ WIN_CSC_LINK: 'x' }, 'darwin').mode).toBe('unsigned');
  });
});
