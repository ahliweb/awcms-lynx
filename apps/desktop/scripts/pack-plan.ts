// Decides how `lynxtron-builder` is invoked so an unsigned build can never be mistaken for a
// release (issue #17). Pure and side-effect free: `pack.ts` runs the plan, the tests pin it.
//
// The template holds no signing identity (ADR-0001 D2). A derived product supplies it through
// environment variables in ITS OWN CI; this file only reads which variables are present.

export type PackMode = 'signed' | 'unsigned';

export interface PackPlan {
  mode: PackMode;
  /** Extra electron-builder CLI overrides (`-c.<key>=<value>`), appended after `--publish never`. */
  args: string[];
  /** Human-readable problems; when non-empty the pack must not run. */
  errors: string[];
  /** Non-fatal notices to print. */
  warnings: string[];
}

type Env = Record<string, string | undefined>;

const has = (env: Env, key: string): boolean => (env[key] ?? '').trim() !== '';

// The artifact names mirror electron-builder.yml with an `-UNSIGNED` marker before the extension.
// biome-ignore lint/suspicious/noTemplateCurlyInString: electron-builder macros, expanded by electron-builder
export const UNSIGNED_MAC_NAME = '${productName}-v${version}-mac-${arch}-UNSIGNED.${ext}';
// biome-ignore lint/suspicious/noTemplateCurlyInString: electron-builder macros, expanded by electron-builder
export const UNSIGNED_NSIS_NAME = '${productName}-v${version}-win-${arch}-Setup-UNSIGNED.${ext}';

function macNotarizeCredentials(env: Env): boolean {
  const appleId =
    has(env, 'APPLE_ID') && has(env, 'APPLE_APP_SPECIFIC_PASSWORD') && has(env, 'APPLE_TEAM_ID');
  const apiKey =
    has(env, 'APPLE_API_KEY') && has(env, 'APPLE_API_KEY_ID') && has(env, 'APPLE_API_ISSUER');
  return appleId || apiKey;
}

/**
 * - No identity variable set: build UNSIGNED (explicit `identity=null`, `-UNSIGNED` in the file
 *   names, loud warning). With `AWCMS_DESKTOP_RELEASE=1` this is an error instead.
 * - Identity set: build signed. On macOS that also requires notarisation credentials and turns on
 *   hardened runtime; a half-configured identity is an error, never a silent unsigned build.
 */
export function planPack(env: Env, platform: string): PackPlan {
  const release = env.AWCMS_DESKTOP_RELEASE === '1';
  const macIdentity = has(env, 'CSC_LINK') || has(env, 'CSC_NAME');
  const winIdentity = has(env, 'WIN_CSC_LINK') || has(env, 'CSC_LINK');
  const identity = platform === 'darwin' ? macIdentity : platform === 'win32' ? winIdentity : false;

  if (!identity) {
    if (release) {
      return {
        mode: 'unsigned',
        args: [],
        warnings: [],
        errors: [
          `AWCMS_DESKTOP_RELEASE=1 but no signing identity is configured for ${platform} ` +
            '(macOS: CSC_LINK or CSC_NAME; Windows: WIN_CSC_LINK or CSC_LINK). Refusing to build a release. See apps/desktop/README.md.',
        ],
      };
    }
    return {
      mode: 'unsigned',
      args: [
        '-c.mac.identity=null',
        `-c.mac.artifactName=${UNSIGNED_MAC_NAME}`,
        `-c.nsis.artifactName=${UNSIGNED_NSIS_NAME}`,
      ],
      errors: [],
      warnings: [
        'UNSIGNED build: no signing identity configured. The artifacts are named *-UNSIGNED.* and must NOT be distributed (Gatekeeper/SmartScreen block or warn, and tampering is undetectable).',
      ],
    };
  }

  const errors: string[] = [];
  const args: string[] = [];
  if (platform === 'darwin') {
    if (!macNotarizeCredentials(env)) {
      errors.push(
        'macOS identity is set but notarisation credentials are missing: set APPLE_ID + APPLE_APP_SPECIFIC_PASSWORD + APPLE_TEAM_ID, or APPLE_API_KEY + APPLE_API_KEY_ID + APPLE_API_ISSUER.',
      );
    }
    args.push('-c.mac.hardenedRuntime=true', '-c.mac.notarize=true');
  }
  return { mode: 'signed', args, errors, warnings: [] };
}
