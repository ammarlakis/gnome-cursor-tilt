# Contributing

Run `just check` before opening a pull request. If you change cursor behavior, also try the extension in GNOME Shell 51 with straight, diagonal, and small pointer movements. While the arrow is still tilted, move onto text or a resize handle and check that GNOME switches cursor shape immediately. Include your GNOME version, cursor theme, and the settings needed to reproduce the behavior.

Use [Conventional Commits](https://www.conventionalcommits.org/) so git-cliff can group changes in release notes.

## Releases

Push release-worthy changes to `master`. GitHub Actions uses git-cliff to choose the next version from Conventional Commits, starting at `v0.1.0`. It tests and packages the extension, updates the changelog and GNOME's integer build number, then pushes a release commit and tag. The GitHub Release includes the ZIP, its SHA-256 checksum, and the release notes.

Preview the next release locally:

```sh
git cliff --unreleased --bumped-version --offline
git cliff --unreleased --bump --offline
just package
```

Rerun the Release workflow if publishing fails after the tag was pushed. The workflow can publish from the existing tag without advancing the build number again.

## GNOME Extensions review

Run `just package-review` to build the upload ZIP in `dist/review/`. The review bundle leaves out the numeric build number assigned by GNOME Extensions. Validate the ZIP with [Shexli](https://extensions.gnome.org/upload/) and check the [review guidelines](https://gjs.guide/extensions/review-guidelines/review-guidelines.html) before uploading it.
