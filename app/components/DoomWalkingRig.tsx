import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { doomStride } from '@/lib/doomGait';

import { DoomVector } from './DoomVector';
import { DoomWalkingLeg, DoomWalkingTail } from './DoomWalkingParts';

type RigProps = { progress: SharedValue<number>; width: number; height: number; facingLeft: boolean };

export const DoomWalkingRig = memo(function DoomWalkingRig({ progress, width, height, facingLeft }: RigProps) {
  const scale = width / 640;
  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: -doomStride(progress.get() * 2, 2) * scale }],
  }));
  const couch = useAnimatedStyle(() => ({
    transform: [{ rotate: doomStride(progress.get() * 2, 3) + 'deg' }],
  }));
  const tail = useAnimatedStyle(() => ({
    transform: [{ rotate: doomStride(progress.get() * 2, 4) + 'deg' }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: facingLeft ? -1 : 1 }] }]}>
      <Animated.View renderToHardwareTextureAndroid style={[StyleSheet.absoluteFill, couch]}>
        <DoomVector pose="couch" width={width} height={height} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, body]}>
        <Animated.View style={[styles.part, {
          left: 443 * scale, top: 304 * scale, transformOrigin: [50 * scale, 5 * scale, 0],
        }, tail]}>
          <DoomWalkingTail width={58 * scale} height={95 * scale} />
        </Animated.View>
        <WalkingLeg progress={progress} scale={scale} rear />
        <WalkingLeg progress={progress} scale={scale} rear={false} />
        <Animated.View renderToHardwareTextureAndroid style={StyleSheet.absoluteFill}>
          <DoomVector pose="actor" width={width} height={height} torsoOnly />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

function WalkingLeg({ progress, scale, rear }: { progress: SharedValue<number>; scale: number; rear: boolean }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: doomStride(progress.get() * 2, rear ? 0 : 1) + 'deg' }],
  }));
  return (
    <Animated.View style={[styles.part, {
      left: (rear ? 469 : 491) * scale, top: 299 * scale, transformOrigin: [23 * scale, 8 * scale, 0],
    }, style]}>
      <DoomWalkingLeg width={48 * scale} height={134 * scale} rear={rear} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ part: { position: 'absolute' } });
