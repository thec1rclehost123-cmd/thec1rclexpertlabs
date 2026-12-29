import { Dimensions, Platform } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

/*
 * The design is drawn on a phone with a 47 point top bar and a 34 point home bar. These two move a
 * drawn distance by the difference on the phone in hand. In a browser there are no bars, so the
 * drawn ones are used.
 */
const bars =
  Platform.OS === 'web'
    ? { top: 47, bottom: 34 }
    : (initialWindowMetrics?.insets ?? { top: 47, bottom: 34 });

export const safeTop = (drawn: number): number => drawn + bars.top - 47;
export const safeBottom = (drawn: number): number => drawn + Math.max(bars.bottom, 18) - 34;

/** The app's width. In a browser it stops at the width of a large phone. */
export const screenWidth = (): number => {
  const { width } = Dimensions.get('window');
  return Platform.OS === 'web' ? Math.min(width, 430) : width;
};
