import { AccessibilityInfo } from 'react-native';

let reduced = false;
void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
  reduced = on;
});
AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
  reduced = on;
});

/** True when the guest asked their phone for less movement. */
export const calm = (): boolean => reduced;
