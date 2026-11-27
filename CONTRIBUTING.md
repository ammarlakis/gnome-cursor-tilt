# Contributing

Run `just check` before opening a pull request. If you change cursor behavior, also try the extension in GNOME Shell 51 with straight, diagonal, and small pointer movements. While the arrow is still tilted, move onto text or a resize handle and check that GNOME switches cursor shape immediately. Include your GNOME version, cursor theme, and the settings needed to reproduce the behavior.

Use [Conventional Commits](https://www.conventionalcommits.org/) so git-cliff can group changes in release notes.

## Releases

1. Increment the integer `version` in `src/metadata.json` for each new extension bundle. GNOME uses it to order extension updates.
2. Run `just package` and test the bundle in GNOME.
3. Preview release notes with `git cliff --unreleased --tag v0.1.0`, replacing the example tag with the intended version.
4. Push the release commit and its `vMAJOR.MINOR.PATCH` tag. GitHub Actions builds the ZIP, generates release notes with git-cliff, and attaches the ZIP and checksum to the GitHub Release.

Run `just changelog` to regenerate `CHANGELOG.md` from Git history.
