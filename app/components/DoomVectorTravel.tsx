import { StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { frameHeight, frameWidth } from '@/lib/doomMotionGeometry';

import { DoomVector, type DoomPose } from './DoomVector';
import { DoomWalkingRig } from './DoomWalkingRig';

export function DoomVectorTravel({ startPose, endPose, facingLeft, progress }: {
  startPose: DoomPose;
  endPose: DoomPose;
  facingLeft: boolean;
  progress: SharedValue<number>;
}) {
  const start = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.24], [1, 0], 'clamp'),
  }));
  const travel = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.22, 0.78, 1], [0, 1, 1, 0], 'clamp'),
  }));
  const end = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.76, 1], [0, 1], 'clamp'),
  }));

  return (
    <>
      <Animated.View renderToHardwareTextureAndroid style={[StyleSheet.absoluteFill, start]}>
        <DoomVector pose={startPose} width={frameWidth} height={frameHeight} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, travel]}>
        <DoomWalkingRig width={frameWidth} height={frameHeight} progress={progress} facingLeft={facingLeft} />
      </Animated.View>
      <Animated.View renderToHardwareTextureAndroid style={[StyleSheet.absoluteFill, end]}>
        <DoomVector pose={endPose} width={frameWidth} height={frameHeight} />
      </Animated.View>
    </>
  );
}
