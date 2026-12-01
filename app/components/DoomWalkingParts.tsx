import Svg, { Path } from 'react-native-svg';

export function DoomWalkingLeg({ width, height, rear }: {
  width: number;
  height: number;
  rear: boolean;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 48 134" accessible={false}>
      <Path d="M 16 3 Q 24 0 31 5 L 28 56 Q 26 66 28 76 L 30 115
        Q 37 118 44 125 Q 45 129 33 130 L 19 129 Q 15 128 15 123
        L 12 79 Q 10 69 13 56 Z"
      fill={rear ? '#dedede' : '#fff'} stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <Path d="M 30 124 L 34 128 M 36 123 L 40 127" stroke="#111" strokeWidth={2} />
    </Svg>
  );
}

export function DoomWalkingTail({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 58 95" accessible={false}>
      <Path d="M 48 6 C 40 26 11 40 11 65 C 11 88 35 90 42 76
        C 45 69 36 66 33 74 C 29 80 22 76 22 67 C 22 49 46 31 55 10 Z"
      fill="#dedede" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <Path d="M 35 32 L 43 38 M 24 44 L 32 51 M 16 58 L 24 62 M 15 74 L 23 72"
        stroke="#111" strokeWidth={3} />
    </Svg>
  );
}
