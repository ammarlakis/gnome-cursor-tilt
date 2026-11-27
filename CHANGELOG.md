# Changelog

## [unreleased]

### Features

- Initial GNOME Shell 51 extension with cursor theme preservation, directional rotation, and side-to-side tilt.
- Add movement filtering, adjustable angle limits, settling time, and an alignment offset for tilted cursor artwork.

### Bug Fixes

- Yield to the native cursor when GNOME changes its shape during a turn.
- Keep the native pointer visible until the tilted sprite paints and restore it if painting stalls.
- Request composited frames while the tilted cursor is drawn over maximized windows.
