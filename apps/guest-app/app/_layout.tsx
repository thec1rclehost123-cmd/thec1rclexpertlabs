import { useFonts } from 'expo-font';
import { Stack, useNavigationContainerRef } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as React from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { demo } from '@/data/demo';
import { nav } from '@/nav/nav';
import { FONTS } from '@/theme/fonts';

export const unstable_settings = { anchor: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

export default function RootLayout(): React.JSX.Element | null {
  const ref = useNavigationContainerRef();
  const [ready, failed] = useFonts(FONTS);
  const shown = ready || failed !== null;

  React.useEffect(() => {
    nav.connect(ref, (id) => demo.curEv(demo.shown[id]) as string);
  }, [ref]);
  React.useEffect(() => {
    if (shown) void SplashScreen.hideAsync();
  }, [shown]);

  if (!shown) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
      {/* In a browser the app keeps to the width of a large phone. */}
      <View
        style={[
          { flex: 1 },
          Platform.OS === 'web' && { width: '100%', maxWidth: 430, alignSelf: 'center' },
        ]}
      >
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' } }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </View>
    </GestureHandlerRootView>
  );
}
