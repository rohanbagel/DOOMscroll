export const frameWidth = 160;
export const frameHeight = 120;
const cropTop = 44;
const cropHeight = 67;
const restZoom = 80 / cropHeight;

export function doomFrame(displayWidth: number) {
  const width = displayWidth * restZoom;
  return {
    width,
    height: width * frameHeight / frameWidth,
    visibleHeight: width * cropHeight / frameWidth,
    insetX: (width - displayWidth) / 2,
    insetY: width * cropTop / frameWidth,
  };
}

export type DoomBounds = { x: number; y: number; width: number };

export function fullDoomBounds(x: number, y: number, displayWidth: number): DoomBounds {
  const frame = doomFrame(displayWidth);
  return { x: x - frame.insetX, y: y - frame.insetY, width: frame.width };
}

export function doomArc(start: DoomBounds, end: DoomBounds, t: number): DoomBounds {
  'worklet';
  const lift = Math.min(36, 9 + Math.abs(end.x - start.x) * 0.12);
  return {
    width: start.width + (end.width - start.width) * t,
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t - Math.sin(Math.PI * t) * lift,
  };
}
