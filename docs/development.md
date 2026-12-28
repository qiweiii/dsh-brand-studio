# Development

Use the pnpm version specified by `packageManager` and a Node version supported by `engines` in `package.json`. Run commands from this repository.

## Dependencies

There are no regular runtime dependencies. DSH supplies React and its client services; our client bundle imports the host's React instance. Keep the development React version aligned with supported DSH hosts. Adopt new React APIs only when the supported hosts provide them.

Development tools are TypeScript, tsdown, and Biome, plus the pinned Cordis/DSH contracts. Installing this repository does not install the complete DSH application or need an upstream checkout. `autoInstallPeers: false` prevents the optional application peer from being installed automatically.

For a fresh checkout, review the lockfile and dependencies before installing:

```sh
pnpm audit --audit-level=high
pnpm install --frozen-lockfile --ignore-scripts
```

When deliberately changing dependencies, first resolve them with `pnpm install --lockfile-only --ignore-scripts`, inspect the lockfile and audit, then install the reviewed resolution. The workspace retains release-age, trust, and lifecycle-script restrictions. Inspect any policy rejection rather than bypassing it.

## Code map

| File | Responsibility |
| --- | --- |
| `package.json`, `cordis.patch.yml` | Package identity, DSH client declaration, and profile plugin row |
| `pnpm-workspace.yaml`, `pnpm-lock.yaml` | Installation policy and pinned dependency resolution |
| `tsdown.config.ts`, `build/web-platform.ts` | Host/browser bundles, loader wrapper, and host-provided module IDs |
| `src/index.ts` | Minimal host entry; no server routes or backend services |
| `src/client/index.tsx` | Registers slots, settings, locale, and lifecycle cleanup |
| `src/client/settings.ts`, `store.ts` | Validates stored data and coordinates persisted observable settings |
| `src/client/images.ts` | Checks image formats, rejects animation, and normalizes local images |
| `src/client/Brand.tsx` | Logo, name, badge, and wordmark components |
| `src/client/BrandingPanel.tsx` | Draft editor, preview, Apply/Cancel, and reset controls |
| `src/client/title.ts` | Optional title adapter with ownership and loop protection |
| `src/client/locales.ts`, `styles.ts` | English/Chinese strings and scoped, disposable styles |
| `tests/` | Settings/image/title checks and built-bundle slot/lifecycle verification |
| `lib/` | Prebuilt entry points for installation without a consumer-side build |

## Checks and build

```sh
pnpm prepare
pnpm typecheck
pnpm check
pnpm test
pnpm build
pnpm test:bundle
```

`test:bundle` needs the current build. It loads `lib/client.js` through the DSH module-loader contract and checks replacements, reset, and disposal against the real pinned slot registry with a simulated browser and stubbed host UI components; it does not render the settings panel. Unit tests cover storage errors, untrusted settings/images, and title ownership. These checks do not prove visual behavior or live Desktop compatibility.

## First local trial

Build first, then install the local repository yourself into the Web profile:

```sh
dsh plugin --profile web add "$PWD"
```

Alternatively, paste the repository's absolute path into **Plugins → Add plugin**. Restart `dsh web` and reload the PWA. Open **Settings → Branding**.

Try Text/Image modes, an empty badge, logo size and rounding, and the new-chat logo; check preview, Apply/Cancel, reload, sidebar collapse, and **Reset all → Apply**. Test optional titles while switching sessions. Disable the plugin and confirm the original branding returns. Installing the plugin is a manual step, not part of the build.

Settings are browser-local and keyed by origin. Different server addresses, devices, and Desktop have separate storage. Removing the plugin restores the official UI but retains saved branding for a later reinstall. **Reset all → Apply** clears custom values before removal.

Desktop uses a separate profile. Its current installation flow rejects the local repository path used above; test Desktop after publishing the prebuilt package to GitHub or npm, through its Plugins page. The regular `dsh plugin --profile desktop ...` command intentionally refuses to manage that profile. The current shared renderer accepts this bundle; live macOS/Windows checks remain necessary. Document titles may affect the native window title, but hidden captions may not display it. Installed app names, system icons, native menus, and the welcome screen are outside this plugin's scope.

## Distribution

TypeScript, lint, 14 unit tests, the build, and the slot/lifecycle bundle test passed with DSH `0.4.0-rc.1`, Cordis `4.3.0`, and React `19.3.1`. The test loads the slot registry from its browser bundle and checks the new-chat logo with only the size supplied by DSH. Keep the UI primitives import at the package root; DSH `0.4.0-rc.1` resolves the browser exports there from its platform module table. These checks do not establish visual or Desktop compatibility.

The optional `@deepseek-ai/dsh` peer keeps its DSH 0.2 lower bound and now covers 0.4 release candidates. The title adapter accepts only known DSH product titles (including the localized `brand.localBuild` fallbacks) and leaves unknown `DSH_CLIENT_TITLE` values untouched. Later 0.4 releases remain unverified.

The workspace retains its 48-hour `minimumReleaseAge` policy. Until the `0.4.0-rc.1` packages mature, a default `pnpm install` rejects the lockfile; the verification build used a transient `pnpm install --config.minimumReleaseAge=0` without changing `pnpm-workspace.yaml`.

Commit reviewed `lib/` artifacts with a release so GitHub installations do not require a build. The `prepare` script only configures local Git hooks; there are no `postinstall` or automatic compilation hooks. Update the artifacts after source changes, and record the DSH release actually verified.

GitHub installation and npm publication use the same package. See [release setup](release.md) for automatic betas, manual stable releases, and npm trusted publishing. Review the package contents before publishing.
