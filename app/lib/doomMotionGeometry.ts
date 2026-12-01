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
