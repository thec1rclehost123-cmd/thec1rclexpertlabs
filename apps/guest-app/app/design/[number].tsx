import { Redirect, useLocalSearchParams } from 'expo-router';
import * as React from 'react';

import { showDesign } from '@/config/env';
import { SCREENS } from '@/design/screens';
import { STATES } from '@/design/states';

/** One designed screen by its number: /design/9 is Checkout. */
export default function DesignState(): React.JSX.Element {
  const { number } = useLocalSearchParams<{ number: string }>();
  const state = STATES[number];
  const Shown = state && SCREENS[state.screen];
  if (!showDesign || !Shown) return <Redirect href="/" />;
  return <Shown key={number} {...state.props} />;
}
