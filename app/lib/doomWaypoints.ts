import type { ComponentRef } from 'react';
import type { View } from 'react-native';

import { fullDoomBounds, type DoomBounds } from './doomMotionGeometry';

export type NativeView = ComponentRef<typeof View>;

export function measureDoomWaypoint(
  root: NativeView,
  view: NativeView,
  complete: (bounds: DoomBounds | null) => void,
) {
  let pending = true;
  function finish(bounds: DoomBounds | null) {
    if (!pending) return;
    pending = false;
    clearTimeout(timeout);
    complete(bounds);
  }
  const timeout = setTimeout(() => finish(null), 72);
  root.measureInWindow((left, top, rootWidth, rootHeight) => {
    view.measureInWindow((x, y, width, height) => {
      const localX = x - left;
      const localY = y - top;
      const visible = width > 0 && height > 0 && rootWidth > 0 && rootHeight > 0 &&
        localX + width > 0 && localX < rootWidth && localY + height > 0 && localY < rootHeight;
      finish(visible ? fullDoomBounds(localX, localY, width) : null);
    });
  });
}
