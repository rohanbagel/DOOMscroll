import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Pressable } from 'react-native';
import 'react-native-reanimated';

import { AppearanceProvider } from '@/components/AppearanceProvider';
import { DoomMotionProvider, useDoomMotion } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { WelcomeProvider } from '@/lib/welcome';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    <AppearanceProvider>
      <WelcomeProvider>
        <RootLayoutNav />
      </WelcomeProvider>
    </AppearanceProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const baseTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={{ ...baseTheme, colors: {
      ...baseTheme.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      primary: colors.accent,
    } }}>
      <DoomMotionProvider>
        <Stack screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          statusBarStyle: colorScheme === 'dark' ? 'light' : 'dark',
          animation: 'slide_from_right',
          headerLeft: ({ canGoBack }) => canGoBack ? <BackButton /> : null,
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="tracking-setup" options={{ title: 'Tracking setup' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="activity" options={{ title: 'Hourly activity' }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        </Stack>
      </DoomMotionProvider>
    </ThemeProvider>
  );
}

function BackButton() {
  const colors = Colors[useColorScheme()];
  const { run } = useDoomMotion();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back"
      hitSlop={6}
      style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
      onPress={() => run(() => router.back(), { reverse: true })}>
      <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
        tintColor={colors.text} size={21} />
    </Pressable>
  );
}
