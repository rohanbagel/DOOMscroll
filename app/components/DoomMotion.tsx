import { router, useFocusEffect, usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import atlas from '@/assets/images/doom-motion.json';

import { DoomVector, DoomVectorJourney, type DoomPose } from './DoomVector';

const artwork = require('../assets/images/doom-motion.png');
const poses = { phone: 0, seated: 1, chart: 2, invite: 3 };
const poseNames = ['phone', 'seated', 'chart', 'invite'] as const;
const vectorMotionEnabled = process.env.EXPO_PUBLIC_DOOM_VECTOR_MOTION === '1';
const frameRatio = atlas.width / atlas.height;
// The resting poses share these bounds inside the full animation cell.
const restCropTop = 44;
const restCropHeight = 67;
const restZoom = 80 / restCropHeight;
type Landing = { x: number; y: number; width: number; pose: number };
type NativeView = ComponentRef<typeof View>;
type Waypoint = { view: NativeView; pose: number };
type MotionOptions = { to?: string; reverse?: boolean };
type Motion = {
  run: (action: () => void, options?: MotionOptions) => void;
  register: (name: string, view: NativeView, pose: number) => () => void;
  playing: boolean;
  movingFrom: string | null;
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
  const { register, playing, movingFrom } = useDoomMotion();
  const { width: windowWidth } = useWindowDimensions();
  const view = useRef<NativeView>(null);
  const displayWidth = width === undefined
    ? Math.min(156, windowWidth * 0.4)
    : Math.min(width, windowWidth * 0.6);
  const frameWidth = displayWidth * restZoom;
  const frameHeight = frameWidth / frameRatio;
  const cropTop = frameWidth * restCropTop / atlas.width;
  const cropLeft = (frameWidth - displayWidth) / 2;
  const index = poses[pose];

  useEffect(() => {
    if (view.current) return register(name, view.current, index);
  }, [register, name, index]);

  return (
    <View
      ref={view}
      collapsable={false}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.spot, {
        width: displayWidth,
        height: frameWidth * restCropHeight / atlas.width,
        opacity: playing && movingFrom === name ? 0 : 1,
      }, style]}>
      <View style={[styles.image, { top: -cropTop, left: -cropLeft }]}>
        <DoomVector pose={pose} width={frameWidth} height={frameHeight} />
      </View>
    </View>
  );
}

export function DoomMotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const path = useRef(pathname);
  useLayoutEffect(() => { path.current = pathname; }, [pathname]);
  const viewport = useWindowDimensions();
  const root = useRef<NativeView>(null);
  const waypoints = useRef(new Map<string, Waypoint>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const active = useRef(false);
  const reducedMotion = useRef(true);
  const screenReader = useRef(true);
  const [artReady, setArtReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [movingFrom, setMovingFrom] = useState<string | null>(null);
  const [vectorMotion, setVectorMotion] = useState(false);
  const [vectorLanding, setVectorLanding] = useState<DoomPose>('seated');
  const cell = useSharedValue(0);
  const vectorProgress = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    let mounted = true;
    let updated = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      updated = true;
      reducedMotion.current = enabled;
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted && !updated) reducedMotion.current = enabled;
    }).catch(() => undefined);
    let screenReaderUpdated = false;
    const screenReaderSubscription = AccessibilityInfo.addEventListener('screenReaderChanged', (enabled) => {
      screenReaderUpdated = true;
      screenReader.current = enabled;
    });
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (mounted && !screenReaderUpdated) screenReader.current = enabled;
    }).catch(() => undefined);
    const pending = timers.current;
    return () => {
      mounted = false;
      subscription.remove();
      screenReaderSubscription.remove();
      pending.forEach(clearTimeout);
      pending.clear();
      cancelAnimation(cell);
      cancelAnimation(vectorProgress);
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(zoom);
      cancelAnimation(opacity);
    };
  }, [cell, vectorProgress, x, y, zoom, opacity]);

  const register = useCallback((name: string, view: NativeView, pose: number) => {
    const entry = { view, pose };
    waypoints.current.set(name, entry);
    return () => {
      if (waypoints.current.get(name) === entry) waypoints.current.delete(name);
    };
  }, []);

  function later(callback: () => void, delay: number) {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      callback();
    }, delay);
    timers.current.add(timer);
    return timer;
  }

  function locate(name: string, done: (landing: Landing) => void) {
    const entry = waypoints.current.get(name);
    const parent = root.current;
    const fallback = {
      x: viewport.width * 0.58, y: viewport.height * 0.58,
      width: Math.min(128 * restZoom, viewport.width * 0.4), pose: entry?.pose ?? poses.seated,
    };
    if (!entry || !parent) {
      done(fallback);
      return;
    }

    // A screen can unmount or scroll away while a navigation event is queued.
    let settled = false;
    function finish(landing: Landing) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      timers.current.delete(timeout);
      done(landing);
    }
    const timeout = later(() => finish(fallback), 72);
    parent.measureInWindow((left, top) => {
      entry.view.measureInWindow((pageX, pageY, width, height) => {
        const localY = pageY - top;
        // Recover the full animation cell from the visible resting viewport.
        const frameWidth = width * restZoom;
        finish(width > 0 && localY + height > 0 && localY < viewport.height
          ? {
            x: pageX - left - (frameWidth - width) / 2,
            y: localY - frameWidth * restCropTop / atlas.width,
            width: frameWidth,
            pose: entry.pose,
          }
          : fallback);
      });
    });
  }

  function strip(sequence: { start: number; count: number }, duration: number) {
    cell.set(sequence.start);
    cell.set(withTiming(sequence.start + sequence.count - 0.001, {
      duration, easing: Easing.linear,
    }));
  }

  function move(landing: Landing, duration: number) {
    const config = { duration, easing: Easing.inOut(Easing.cubic) };
    // Scaling runs around the center of one atlas cell.
    x.set(withTiming(landing.x + (landing.width - atlas.width) / 2, config));
    y.set(withTiming(landing.y + (landing.width / frameRatio - atlas.height) / 2, config));
    zoom.set(withTiming(landing.width / atlas.width, config));
  }

  function finishMotion() {
    opacity.set(0);
    active.current = false;
    setPlaying(false);
    setMovingFrom(null);
    setVectorMotion(false);
  }

  function run(action: () => void, { to, reverse = false }: MotionOptions = {}) {
    if (active.current) return;
    if (reducedMotion.current || screenReader.current || !artReady || Platform.OS === 'web') {
      action();
      return;
    }

    active.current = true;
    const origin = path.current;
    const direction = reverse ? 0 : 1;
    const useVector = vectorMotionEnabled && origin === '/' && to === '/activity' && !reverse;
    locate(origin, (start) => {
      const rise = 650;
      const haul = 1050;
      const park = 510;
      setMovingFrom(origin);
      setPlaying(true);
      setVectorMotion(useVector);
      if (useVector) {
        setVectorLanding('seated');
        vectorProgress.set(0);
        vectorProgress.set(withTiming(1, { duration: rise, easing: Easing.linear }));
      }
      cell.set(atlas.rest[start.pose]);
      x.set(start.x + (start.width - atlas.width) / 2);
      y.set(start.y + (start.width / frameRatio - atlas.height) / 2);
      zoom.set(start.width / atlas.width);
      opacity.set(1);
      if (!useVector) strip(atlas.rise[direction][start.pose], rise);
      const center = { ...start, x: (viewport.width - start.width) / 2 };
      move(center, rise + 400);

      later(() => {
        if (useVector) vectorProgress.set(withTiming(2, { duration: haul, easing: Easing.linear }));
        else strip(atlas.haul[direction], haul);
        later(() => {
          try {
            action();
          } catch (error) {
            finishMotion();
            throw error;
          }
          later(() => {
            locate(to ?? path.current, (landing) => {
              if (useVector) setVectorLanding(poseNames[landing.pose] ?? 'seated');
              setMovingFrom(to ?? path.current);
              move(landing, 495);
              later(() => {
                if (useVector) vectorProgress.set(withTiming(3, { duration: park, easing: Easing.linear }));
                else strip(atlas.park[direction][landing.pose], park);
                later(finishMotion, park);
              }, 495);
            });
          }, 85);
        }, 400);
      }, rise);
    });
  }

  const overlay = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }],
  }));
  const image = useAnimatedStyle(() => {
    const index = Math.floor(cell.get());
    return {
      transform: [
        { translateX: -(index % atlas.columns) * atlas.width },
        { translateY: -Math.floor(index / atlas.columns) * atlas.height },
      ],
    };
  });

  return (
    <Context.Provider value={{ run, register, playing, movingFrom }}>
      <View ref={root} collapsable={false} style={styles.root}>
        {children}
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[styles.overlay, overlay]}>
          <Animated.Image
            source={artwork}
            onLoad={() => setArtReady(true)}
            resizeMode="stretch"
            fadeDuration={0}
            style={[styles.image, { width: atlas.atlasWidth, height: atlas.atlasHeight, opacity: vectorMotion ? 0 : 1 }, image]}
          />
          {vectorMotion && <DoomVectorJourney progress={vectorProgress} landing={vectorLanding}
            width={atlas.width} height={atlas.height} />}
        </Animated.View>
      </View>
    </Context.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  spot: { overflow: 'hidden', flexShrink: 0 },
  overlay: {
    position: 'absolute', left: 0, top: 0, width: atlas.width, height: atlas.height,
    overflow: 'hidden', zIndex: 10,
  },
  image: { position: 'absolute', left: 0, top: 0 },
});
