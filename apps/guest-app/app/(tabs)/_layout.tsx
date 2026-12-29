import { Tabs } from 'expo-router';
import * as React from 'react';

export const unstable_settings = { anchor: '(explore)' };

/** The four tabs. Their bar is part of the four first screens, so none is drawn here. */
export default function TabsLayout(): React.JSX.Element {
  return (
    <Tabs tabBar={() => null} backBehavior="initialRoute" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(explore)" options={{ title: 'Explore' }} />
      <Tabs.Screen name="(hosts)" options={{ title: 'Hosts' }} />
      <Tabs.Screen name="(tickets)" options={{ title: 'Tickets' }} />
      <Tabs.Screen name="(profile)" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
