# Cursor Tilt

Cursor Tilt is a GNOME Shell extension that rotates your current cursor as you move it. The arrow tip stays anchored to the pointer's click position. Small corrections are filtered, and the cursor eases back to its default angle when you stop.

## Install

Cursor Tilt targets **GNOME Shell 51 on Wayland**. Download `cursor-tilt@ammarlakis.github.io.shell-extension.zip` from the [latest release](https://github.com/ammarlakis/gnome-cursor-tilt/releases/latest) and run:

```sh
gnome-extensions install cursor-tilt@ammarlakis.github.io.shell-extension.zip
```

Log out and back in so GNOME can discover the extension. Open the **Extensions** app and enable **Cursor Tilt**.

If you installed v0.1.0, disable and uninstall `cursor-tilt@local` before installing the new bundle. Cursor Tilt uses the same GSettings path, so your preferences carry over.

## Settings

Open **Extensions → Cursor Tilt → Settings**.

| Setting | What it controls |
| --- | --- |
| Follow movement direction | Turns the cursor toward your movement. Turn it off for a lighter side-to-side lean. |
| Direction alignment offset | Corrects the arrow's built-in slant in half-degree steps. Positive values rotate clockwise. For Bibata Modern Classic, try −7.5°. |
| Maximum turn angle | Limits rotation when following movement direction. Keep 180° to allow full turns. |
| Maximum tilt | Limits the angle in side-to-side mode. |
| Sensitivity | Changes how readily the cursor responds to movement. |
| Settling time | Controls how quickly the cursor returns to its resting angle. |

## Development

You need Node.js 22 or later, GLib's `glib-compile-schemas`, `zip`, `unzip`, and [Just](https://just.systems/). Run `just check` for validation or `just package` to build the installable bundle in `dist/`. See [Contributing](CONTRIBUTING.md) for release details.

## License

[GNU General Public License v3.0 or later](LICENSE).
