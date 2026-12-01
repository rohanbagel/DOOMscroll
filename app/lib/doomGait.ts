// One 24-keyframe walk cycle. Each row holds rear and front leg rotation,
// body rise, couch tilt, and tail rotation. Neighboring poses interpolate.
const strideFrames = [
  [-24, 24, 0, -1.0, -6], [-22, 20, 1, -1.1, -7],
  [-18, 15, 2, -1.0, -8], [-12, 8, 4, -0.8, -8],
  [-5, 0, 6, -0.5, -7], [2, -8, 8, -0.1, -5],
  [8, -14, 9, 0.3, -2], [15, -19, 8, 0.6, 1],
  [21, -23, 6, 0.8, 4], [25, -25, 4, 1.0, 6],
  [28, -26, 2, 1.1, 7], [27, -25, 1, 1.1, 8],
  [24, -24, 0, 1.0, 6], [20, -22, 1, 1.1, 7],
  [15, -18, 2, 1.0, 8], [8, -12, 4, 0.8, 8],
  [0, -5, 6, 0.5, 7], [-8, 2, 8, 0.1, 5],
  [-14, 8, 9, -0.3, 2], [-19, 15, 8, -0.6, -1],
  [-23, 21, 6, -0.8, -4], [-25, 25, 4, -1.0, -6],
  [-26, 28, 2, -1.1, -7], [-25, 27, 1, -1.1, -8],
];

export function doomStride(cycles: number, channel: number) {
  'worklet';
  const phase = (cycles % 1 + 1) % 1 * strideFrames.length;
  const index = Math.floor(phase);
  const start = strideFrames[index][channel];
  const end = strideFrames[(index + 1) % strideFrames.length][channel];
  return start + (end - start) * (phase - index);
}
