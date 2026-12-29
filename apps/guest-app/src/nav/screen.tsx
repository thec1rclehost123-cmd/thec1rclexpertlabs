import { useIsFocused, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

import { nav } from './nav';
import { useKept } from './props';

type Any = React.ComponentType<Record<string, unknown>>;

/** Lets scrolling pages know they are the first screen of a tab. */
export const TabRoot = React.createContext<string | null>(null);

/** Makes a route out of a screen: hands it what it was opened with. */
export const route = (Screen: unknown): (() => React.JSX.Element) => {
  const Shown = Screen as Any;
  return function Route() {
    // A link from outside carries its own details, such as c1rcle://event?ev=gold.
    const { k, ...link } = useLocalSearchParams<{ k?: string }>();
    return <Shown {...link} {...useKept(k)} />;
  };
};

/** The first screen of a tab. It starts again when something it lists has changed. */
export const tabRoute = (name: string, Screen: unknown): (() => React.JSX.Element) => {
  const Shown = Screen as Any;
  return function TabRoute() {
    const version = React.useSyncExternalStore(
      nav.subscribe,
      () => nav.version(name),
      () => 0,
    );
    // Start again out of sight, not while the guest is looking.
    const focused = useIsFocused();
    const [shown, setShown] = React.useState(version);
    if (!focused && shown !== version) setShown(version);
    return (
      <TabRoot.Provider value={name}>
        <Shown key={shown} />
      </TabRoot.Provider>
    );
  };
};
