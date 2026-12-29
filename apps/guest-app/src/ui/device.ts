import * as Brightness from 'expo-brightness';
import * as Clipboard from 'expo-clipboard';
import * as React from 'react';
import { Linking, Platform, Share } from 'react-native';

import { onWeb } from './style';

/** Puts a link or address on the phone's clipboard. */
export const copyText = (text: string): void => {
  void Clipboard.setStringAsync(text).catch(() => undefined);
};

/** Opens Messages with the text ready to send. */
export const textSomeone = (text: string): void => {
  const mark = Platform.OS === 'ios' ? '&' : '?';
  void Linking.openURL(`sms:${mark}body=${encodeURIComponent(text)}`).catch(() => undefined);
};

/** Opens the phone's own share sheet. */
export const shareText = (text: string): void => {
  void Share.share({ message: text }).catch(() => undefined);
};

/** Turns the screen right up while it is shown, so the door scanner can read the code. */
export function BrightScreen(): null {
  React.useEffect(() => {
    if (onWeb) return undefined;
    let before: number | null = null;
    let gone = false;
    void Brightness.getBrightnessAsync()
      .then(async (now) => {
        if (gone) return;
        before = now;
        await Brightness.setBrightnessAsync(1);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      if (before !== null) void Brightness.setBrightnessAsync(before).catch(() => undefined);
    };
  }, []);
  return null;
}

/** Opens a web page or another app. Nothing happens when the phone cannot. */
export const openLink = (url: string): void => {
  void Linking.openURL(url).catch(() => undefined);
};

/** Opens this app's page in the phone's settings. */
export const openSettings = (): void => {
  void Linking.openSettings().catch(() => undefined);
};
