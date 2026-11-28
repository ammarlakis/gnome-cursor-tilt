import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {filterVelocity, nextTilt} from './motion.js';

const PAINT_TIMEOUT_US = 80000;

const CursorContent = GObject.registerClass({
  GTypeName: 'AmmarlakisCursorTiltContent',
  Implements: [Clutter.Content],
}, class CursorContent extends GObject.Object {
  setTexture(texture) {
    if (this.texture === texture)
      return;
    this.texture = texture;
    this.lastPaintTime = 0;
    this.invalidate();
  }

  vfunc_paint_content(actor, node) {
    if (!this.texture)
      return;

    const [minFilter, magFilter] = actor.get_content_scaling_filters();
    const image = new Clutter.TextureNode(this.texture, null, minFilter, magFilter);
    image.add_rectangle(actor.get_content_box());
    node.add_child(image);
    this.lastPaintTime = GLib.get_monotonic_time();
  }
});

export default class CursorTilt extends Extension {
  enable() {
    this._motionSettings = this.getSettings();
    this._tracker = global.backend.get_cursor_tracker();
    this._seat = global.stage.get_context().get_backend().get_default_seat();
    this._content = new CursorContent();
    this._actor = new Clutter.Actor({reactive: false, visible: false, content: this._content});
    Shell.util_set_hidden_from_pick(this._actor, true);
    global.stage.add_child(this._actor);

    this._timeline = Clutter.Timeline.new_for_actor(global.stage, 1000);
    this._timeline.repeat_count = -1;
    this._frameId = this._timeline.connect('new-frame', () => {
      try {
        this._updateFrame();
      } catch (error) {
        this._restoreCursor();
        this._tracker.disconnect(this._positionId);
        this._positionId = 0;
        console.error(error);
      }
    });

    [this._lastX, this._lastY] = global.get_pointer();
    this._lastTime = GLib.get_monotonic_time();
    this._angle = 0;
    this._watching = false;
    this._hidden = false;
    this._positionId = this._tracker.connect('position-invalidated', () => {
      if (!this._timeline.is_playing() && !Main.magnifier.isActive() &&
          this._tracker.get_pointer_visible()) {
        this._lastTime = Math.max(this._lastTime, GLib.get_monotonic_time() - 16000);
        this._timeline.start();
      }
    });
    this._watchCursorChanges();
    this._modeId = Main.sessionMode.connect('updated', () => this._restoreCursor());
  }

  _watchCursorChanges() {
    this._cursorChangedId = this._tracker.connect('cursor-changed', () => {
      if (this._hidden)
        this._cursorChanged = true;
    });
  }

  _getCursorScale(x, y) {
    const spriteScale = this._tracker.get_scale();
    const monitor = Main.layoutManager.monitors.find(m =>
      x >= m.x && x < m.x + m.width && y >= m.y && y < m.y + m.height);
    const themeScale = Math.ceil(monitor?.geometry_scale ?? 1);
    if (themeScale <= 1 || spriteScale !== 1)
      return spriteScale;

    // Mutter sizes the Shell's themed cursor with a viewport, which the
    // tracker does not expose. Application surfaces already supply their scale.
    const picked = global.stage.get_actor_at_pos(Clutter.PickMode.REACTIVE, x, y);
    for (let actor = picked; actor; actor = actor.get_parent()) {
      if (actor instanceof Meta.WindowActor)
        return spriteScale;
    }
    return 1 / themeScale;
  }

  _updateFrame() {
    const [x, y] = global.get_pointer();
    const now = GLib.get_monotonic_time();
    const seconds = Math.max(0.001, (now - this._lastTime) / 1000000);
    const dx = x - this._lastX;
    const dy = y - (this._lastY ?? y);
    this._lastX = x;
    this._lastY = y;
    this._lastTime = now;

    // Return ownership to Mutter before drawing the old cursor on another frame.
    if (this._cursorChanged || Main.sessionMode.isLocked || Main.magnifier.isActive() ||
        (!this._hidden && !this._tracker.get_pointer_visible())) {
      this._restoreCursor();
      return;
    }

    const followDirection = this._motionSettings.get_boolean('follow-direction');
    let vx = dx / seconds;
    let vy = dy / seconds;
    if (followDirection) {
      this._velocity = filterVelocity(this._velocity, vx, vy, seconds);
      [vx, vy] = this._velocity;
    } else {
      this._velocity = null;
    }

    this._angle = nextTilt(this._angle, vx, vy, seconds, {
      followDirection,
      alignmentOffset: this._motionSettings.get_double('alignment-offset'),
      maxTurn: this._motionSettings.get_double('maximum-turn-angle'),
      maxTilt: this._motionSettings.get_double('maximum-tilt'),
      sensitivity: this._motionSettings.get_double('sensitivity'),
      settlingTime: this._motionSettings.get_double('settling-time'),
    });
    if (Math.abs(this._angle) < 0.12) {
      this._restoreCursor();
      return;
    }

    if (!this._watching) {
      this._seat.inhibit_unfocus();
      this._watching = true;
    }

    const texture = this._tracker.get_sprite();
    if (!texture) {
      this._restoreCursor();
      return;
    }

    const scale = this._getCursorScale(x, y);
    const [hotX, hotY] = this._tracker.get_hot();
    const width = texture.get_width();
    const height = texture.get_height();
    this._content.setTexture(texture);
    const lastPaint = this._content.lastPaintTime;
    if (this._hidden && (!lastPaint || now - lastPaint > PAINT_TIMEOUT_US)) {
      this._restoreCursor();
      return;
    }

    this._actor.set_size(width * scale, height * scale);
    this._actor.set_pivot_point(hotX / width, hotY / height);
    this._actor.set_position(x - hotX * scale, y - hotY * scale);
    this._actor.rotation_angle_z = lastPaint ? this._angle : 0;

    if (!this._actor.visible) {
      // The tilted sprite needs a composited frame even over a scanout window.
      global.compositor.disable_unredirect();
      this._inhibitedUnredirect = true;
      global.stage.set_child_above_sibling(this._actor, null);
      this._actor.show();
      this._actor.queue_redraw();
    }

    // Keep the native cursor until Clutter has painted the current sprite.
    if (!this._hidden && lastPaint) {
      this._hidden = true;
      this._tracker.inhibit_cursor_visibility();
    }
  }

  _restoreCursor() {
    this._timeline.stop();
    this._cursorChanged = false;
    this._velocity = null;
    this._angle = 0;
    this._actor.hide();
    if (this._inhibitedUnredirect) {
      this._inhibitedUnredirect = false;
      global.compositor.enable_unredirect();
    }
    this._content.setTexture(null);
    if (this._hidden) {
      this._hidden = false;
      this._tracker.uninhibit_cursor_visibility();
    }
    if (this._watching) {
      this._watching = false;
      this._seat.uninhibit_unfocus();
    }
  }

  disable() {
    Main.sessionMode.disconnect(this._modeId);
    this._tracker.disconnect(this._cursorChangedId);
    this._timeline.disconnect(this._frameId);
    if (this._positionId)
      this._tracker.disconnect(this._positionId);
    this._restoreCursor();
    this._actor.destroy();
    this._motionSettings = null;
    this._timeline = null;
    this._actor = null;
    this._content = null;
    this._tracker = null;
    this._seat = null;
  }
}
