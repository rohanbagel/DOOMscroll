import { memo } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import outlines from '@/assets/images/doom-vectors.json';

export type DoomPose = 'phone' | 'seated' | 'chart' | 'invite';
type DrawingName = keyof typeof outlines;
type Drawing = { ink: string; paper: string; shade?: string };

export const DoomVector = memo(function DoomVector({ pose, width, height, torsoOnly = false }: {
  pose: DrawingName;
  width: number;
  height: number;
  torsoOnly?: boolean;
}) {
  const drawing: Drawing = outlines[pose];
  return (
    <Svg width={width} height={height} viewBox="0 0 640 480" accessible={false}>
      {torsoOnly && <Defs>
        <ClipPath id="walking-torso">
          <Path d="M 0 0 H 640 V 315 H 506 V 319 H 490 V 307 H 0 Z" />
        </ClipPath>
      </Defs>}
      <G clipPath={torsoOnly ? 'url(#walking-torso)' : undefined}>
        <Path fill="#111111" d={drawing.ink} />
        <Path fill="#ffffff" d={drawing.paper} />
        {drawing.shade && <Path fill="#dedede" d={drawing.shade} />}
      </G>
    </Svg>
  );
});
