import { Stack } from 'expo-router';
import * as React from 'react';

import { RISE, slugOf } from '@/nav/nav';
import { calm } from '@/ui';

export const unstable_settings = {
  anchor: 'index',
  hosts: { anchor: 'hosts' },
  tickets: { anchor: 'tickets' },
  profile: { anchor: 'profile' },
};

/** One tab's own stack of screens. */
export default function TabStack(): React.JSX.Element {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#000' },
        animation: calm() ? 'none' : 'slide_from_right',
      }}
    >
      {RISE.map((name) => (
        <Stack.Screen
          key={name}
          name={slugOf(name)}
          options={{
            animation: calm() ? 'none' : 'slide_from_bottom',
            gestureDirection: 'vertical',
          }}
        />
      ))}
    </Stack>
  );
}
