---
bump: patch
type: dependency
impact: internal
---

# Close 27 of 28 high advisories in the desktop packaging chain

`bun audit` reported 43 advisories on `main`, 28 of them high. All sit in build and packaging tools, and their fixes are outside the ranges those tools ask for. `overrides` and three patches bring in the fixed versions; five advisories stay, one of them high.

- `tar` 7.5.22 to 8.1.12 (22 high). `pacote` 21.5.1 and `node-gyp` 12.4.0 stream into `tar`, which version 8 no longer accepts, so `patches/` passes the archive as `input`.
- `plist` 3.1.0 to 5.2.2. It has no default export any more, so `patches/` changes the import in `@electron/osx-sign` 1.3.3, which reads macOS provisioning profiles through it.
- `domutils` 3.2.2 to 4.1.2, `css-what` 7.0.0 to 8.1.0, `builder-util-runtime` 9.6.3 to 9.7.0, `tmp` 0.0.33 to 0.2.7, `semver` 7.7.4 to 7.8.6 for `app-builder-lib` only, and `postcss-selector-parser` 7.1.7 to 7.2.1.
- Still open: GHSA-7g7r-gx96-252g (high) in `app-builder-lib` 26.13.0, about AppImage files that this template does not build, and four moderate advisories in `glob` and `minimatch`.
- `apps/desktop/README.md` says why the packager itself stays, and why a newer `@lynx-js/lynxtron-builder` does not help.

When `pacote`, `node-gyp` or `@electron/osx-sign` moves to a new version, review or drop its patch. Not tested: `pack` and signing, which need macOS or Windows.
