import { router, useFocusEffect, usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { doomArc, doomFrame, frameHeight, frameWidth, type DoomBounds } from '@/lib/doomMotionGeometry';
import { measureDoomWaypoint, type NativeView } from '@/lib/doomWaypoints';

import { DoomVector, type DoomPose } from './DoomVector';
import { DoomVectorTravel } from './DoomVectorTravel';

type Landing = DoomBounds & { pose: DoomPose };
type Waypoint = { view: NativeView; pose: DoomPose };
type Journey = { id: number; origin: string; start: Landing; destination?: string; end?: Landing; reverse: boolean };
type MotionOptions = { to?: string; reverse?: boolean };
type Motion = {
  run: (action: () => void, options?: MotionOptions) => void;
  register: (name: string, view: NativeView, pose: DoomPose) => () => void;
  hidden: (name: string) => boolean;
};

const Context = createContext<Motion | null>(null);

export function useDoomMotion() {
  const motion = useContext(Context);
  if (!motion) throw new Error('DOOM motion must be inside DoomMotionProvider');
  return motion;
}

export function useDoomBack(action: (() => void) | null) {
  useFocusEffect(useCallback(() => {
    if (!action || Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      action();
      return true;
    });
    return () => back.remove();
  }, [action]));
}

export function useDoomStackBack() {
  const { run } = useDoomMotion();
  const back = () => run(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, { reverse: true });
  useDoomBack(back);
  return back;
}

export function DoomSpot({ name, pose = 'seated', width, style }: {
  name: string;
  pose?: DoomPose;
  width?: number;
  style?: ViewStyle;
}) {
  const { register, hidden } = useDoomMotion();
  const { width: windowWidth } = useWindowDimensions();
  const view = useRef<NativeView>(null);
  const displayWidth = width === undefined
    ? Math.min(156, windowWidth * 0.4)
    : Math.min(width, windowWidth * 0.6);
  const frame = doomFrame(displayWidth);

  useLayoutEffect(() => {
    if (view.current) return register(name, view.current, pose);
  }, [register, name, pose]);

  return (
    <View ref={view} collapsable={false} pointerEvents="none" importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden style={[styles.spot, {
        width: displayWidth, height: frame.visibleHeight, opacity: hidden(name) ? 0 : 1,
      }, style]}>
      <View style={{ position: 'absolute', top: -frame.insetY, left: -frame.insetX }}>
        <DoomVector pose={pose} width={frame.width} height={frame.height} />
      </View>
    </View>
  );
}

export function DoomMotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const path = useRef(pathname);
  useLayoutEffect(() => { path.current = pathname; }, [pathname]);

  const root = useRef<NativeView>(null);
  const waypoints = useRef(new Map<string, Waypoint>());
  const sequence = useRef(0);
  const probeFrame = useRef<number | undefined>(undefined);
  const reducedMotion = useRef(true);
  const screenReader = useRef(true);
  const [journey, setJourney] = useState<Journey>();
  const progress = useSharedValue(0);

  const finish = useCallback((id: number) => {
    if (id === sequence.current) setJourney(undefined);
  }, []);

  const cancelPendingMotion = useCallback(() => {
    sequence.current++;
    if (probeFrame.current !== undefined) cancelAnimationFrame(probeFrame.current);
    probeFrame.current = undefined;
    cancelAnimation(progress);
  }, [progress]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    let motionUpdated = false;
    let readerUpdated = false;
    const reduce = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      motionUpdated = true;
      reducedMotion.current = enabled;
      if (enabled) finish(sequence.current);
    });
    const reader = AccessibilityInfo.addEventListener('screenReaderChanged', (enabled) => {
      readerUpdated = true;
      screenReader.current = enabled;
      if (enabled) finish(sequence.current);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted && !motionUpdated) reducedMotion.current = enabled;
    }).catch(() => undefined);
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (mounted && !readerUpdated) screenReader.current = enabled;
    }).catch(() => undefined);
    return () => {
      mounted = false;
      reduce.remove();
      reader.remove();
      cancelPendingMotion();
    };
  }, [cancelPendingMotion, finish]);

  const register = useCallback((name: string, view: NativeView, pose: DoomPose) => {
    const entry = { view, pose };
    waypoints.current.set(name, entry);
    return () => {
      if (waypoints.current.get(name) === entry) waypoints.current.delete(name);
    };
  }, []);

  function locate(name: string, done: (landing: Landing | null) => void) {
    const entry = waypoints.current.get(name);
    const parent = root.current;
    if (!entry || !parent) return done(null);
    measureDoomWaypoint(parent, entry.view, (bounds) => {
      done(bounds && waypoints.current.get(name) === entry ? { ...bounds, pose: entry.pose } : null);
    });
  }

  function run(action: () => void, { to, reverse = false }: MotionOptions = {}) {
    cancelPendingMotion();
    const id = sequence.current;
    setJourney(undefined);
    if (reducedMotion.current || screenReader.current || Platform.OS === 'web') {
      action();
      return;
    }

    const origin = path.current;
    locate(origin, (start) => {
      if (id !== sequence.current) return;
      if (!start || reducedMotion.current || screenReader.current) {
        action();
        return;
      }
      const source = start;
      progress.set(0);
      setJourney({ id, start: source, origin, reverse });
      try {
        action();
      } catch (error) {
        finish(id);
        throw error;
      }

      const deadline = Date.now() + 360;
      function probe() {
        if (id !== sequence.current) return;
        if (reducedMotion.current || screenReader.current || Date.now() > deadline) {
          finish(id);
          return;
        }
        const name = path.current;
        if ((to && name !== to) || (!to && name === origin)) {
          probeFrame.current = requestAnimationFrame(probe);
          return;
        }
        locate(name, (end) => {
          if (id !== sequence.current) return;
          if (reducedMotion.current || screenReader.current || Date.now() > deadline) {
            finish(id);
            return;
          }
          if (end && name === origin && end.pose === source.pose &&
              end.x === source.x && end.y === source.y && end.width === source.width) {
            finish(id);
            return;
          }
          if (end && path.current === name) setJourney({ id, origin, start: source, destination: name, end, reverse });
          else probeFrame.current = requestAnimationFrame(probe);
        });
      }
      probeFrame.current = requestAnimationFrame(probe);
    });
  }

  useLayoutEffect(() => {
    if (!journey?.end) return;
    const { id } = journey;
    progress.set(withTiming(1, { duration: 560, easing: Easing.inOut(Easing.cubic) }, (completed) => {
      if (completed) scheduleOnRN(finish, id);
    }));
  }, [finish, journey, progress]);

  const start = journey?.start;
  const end = journey?.end ?? start;
  const overlay = useAnimatedStyle(() => {
    if (!start || !end) return { opacity: 0 };
    const { x, y, width } = doomArc(start, end, progress.get());
    return { opacity: 1, transform: [
      { translateX: x + (width - frameWidth) / 2 },
      { translateY: y + (width - frameWidth) * frameHeight / frameWidth / 2 },
      { scale: width / frameWidth },
    ] };
  });

  const facingLeft = Boolean(journey && end && (end.x === journey.start.x ? journey.reverse : end.x < journey.start.x));
  return (
    <Context.Provider value={{
      run, register, hidden: (name) => journey?.origin === name || journey?.destination === name,
    }}>
      <View ref={root} collapsable={false} style={styles.root}>
        {children}
        {journey && end && <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          pointerEvents="none" style={[styles.overlay, overlay]}>
          <DoomVectorTravel startPose={journey.start.pose} endPose={end.pose} facingLeft={facingLeft} progress={progress} />
        </Animated.View>}
      </View>
    </Context.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  spot: { overflow: 'hidden', flexShrink: 0 },
  overlay: { position: 'absolute', left: 0, top: 0, width: frameWidth, height: frameHeight, zIndex: 10 },
});
