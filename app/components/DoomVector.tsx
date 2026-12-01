import { StyleSheet } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import outlines from '@/assets/images/doom-vectors.json';

export type DoomPose = 'phone' | 'seated' | 'chart' | 'invite';
type DrawingName = keyof typeof outlines;
type Drawing = { ink: string; paper: string; shade?: string };

export function DoomVector({ pose, width, height }: { pose: DrawingName; width: number; height: number }) {
  const drawing: Drawing = outlines[pose];
  return (
    <Svg width={width} height={height} viewBox="0 0 640 480" accessible={false}>
      <Path fill="#111111" d={drawing.ink} />
      <Path fill="#ffffff" d={drawing.paper} />
      {drawing.shade && <Path fill="#dedede" d={drawing.shade} />}
    </Svg>
  );
}

export function DoomVectorJourney({ progress, landing, width, height }: {
  progress: SharedValue<number>;
  landing: DoomPose;
  width: number;
  height: number;
}) {
  const rest = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.62, 3], [1, 0, 0], 'clamp'),
  }));
  const arrival = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 2.25, 3], [0, 0, 1], 'clamp'),
  }));
  const travel = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.2, 0.75, 2.15, 3], [0, 0, 1, 1, 0], 'clamp'),
  }));
  const couch = useAnimatedStyle(() => {
    const time = progress.get();
    const stride = Math.sin(time * Math.PI * 6);
    return { transform: [{ translateY: -1.8 - Math.abs(stride) * 1.5 }, { rotate: `${stride * 1.3}deg` }] };
  });
  const actor = useAnimatedStyle(() => {
    const time = progress.get();
    const stride = Math.sin(time * Math.PI * 6);
    return { transform: [{ translateY: -Math.abs(stride) * 2.6 }, { rotate: `${-stride * 1.1}deg` }] };
  });

  return (
    <>
      <Animated.View style={[styles.layer, rest]}>
        <DoomVector pose="phone" width={width} height={height} />
      </Animated.View>
      <Animated.View style={[styles.layer, travel]}>
        <Animated.View style={[styles.layer, couch]}>
          <DoomVector pose="couch" width={width} height={height} />
        </Animated.View>
        <Animated.View style={[styles.layer, actor]}>
          <DoomVector pose="actor" width={width} height={height} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.layer, arrival]}>
        <DoomVector pose={landing} width={width} height={height} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  layer: StyleSheet.absoluteFill,
});
