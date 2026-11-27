import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class CursorTiltPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    const settings = this.getSettings();
    const page = new Adw.PreferencesPage();
    const group = new Adw.PreferencesGroup({title: 'Cursor movement'});
    page.add(group);
    window.add(page);

    const direction = new Adw.SwitchRow({
      title: 'Follow movement direction',
      subtitle: 'Turn the cursor toward where it moves, including up and down',
    });
    settings.bind('follow-direction', direction, 'active', Gio.SettingsBindFlags.DEFAULT);
    group.add(direction);

    const alignment = new Adw.ActionRow({
      title: 'Direction alignment offset',
      subtitle: 'Adjust the arrow’s built-in slant in degrees. Positive turns clockwise.',
    });
    const offset = Gtk.SpinButton.new_with_range(-180, 180, 0.5);
    offset.digits = 1;
    offset.valign = Gtk.Align.CENTER;
    offset.update_property([Gtk.AccessibleProperty.LABEL], [alignment.title]);
    alignment.add_suffix(offset);
    alignment.activatable_widget = offset;
    settings.bind('alignment-offset', offset, 'value', Gio.SettingsBindFlags.DEFAULT);
    direction.bind_property('active', alignment, 'sensitive', GObject.BindingFlags.SYNC_CREATE);
    group.add(alignment);

    const controls = [
      ['maximum-turn-angle', 'Maximum turn angle', '180° allows a full turn in direction-following mode', 10, 180, 5],
      ['maximum-tilt', 'Maximum tilt', 'Largest lean angle when direction following is off (degrees)', 2, 35, 1],
      ['sensitivity', 'Sensitivity', 'How much the cursor leans at a given speed (%)', 25, 250, 5],
      ['settling-time', 'Settling time', 'Higher values give a slower return to center (ms)', 40, 220, 5],
    ];

    for (const [key, title, subtitle, min, max, step] of controls) {
      const row = Adw.SpinRow.new_with_range(min, max, step);
      row.title = title;
      row.subtitle = subtitle;
      settings.bind(key, row, 'value', Gio.SettingsBindFlags.DEFAULT);
      if (key === 'maximum-turn-angle')
        direction.bind_property('active', row, 'sensitive', GObject.BindingFlags.SYNC_CREATE);
      if (key === 'maximum-tilt')
        direction.bind_property('active', row, 'sensitive',
          GObject.BindingFlags.INVERT_BOOLEAN | GObject.BindingFlags.SYNC_CREATE);
      group.add(row);
    }
  }
}
