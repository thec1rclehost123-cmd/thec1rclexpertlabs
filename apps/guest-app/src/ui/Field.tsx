import * as React from 'react';
import { Keyboard, TextInput } from 'react-native';

import { resolve } from './Box';
import { Reveal } from './reveal';

import type { Look } from './style';
import type { InputModeOptions, TextInputInstance, TextInputProps } from 'react-native';

export interface FieldProps {
  readonly ref?: React.Ref<TextInputInstance> | undefined;
  readonly style?: Look | undefined;
  readonly label?: string | undefined;
  readonly value?: string | null | undefined;
  readonly placeholder?: string | undefined;
  readonly placeholderColor?: string;
  readonly onChange?: (text: string) => void;
  readonly onEnter?: () => void;
  readonly onFocus?: () => void;
  readonly onBlur?: () => void;
  readonly inputMode?: string;
  readonly autoComplete?: string;
  readonly autoCapitalize?: string;
  readonly maxLength?: number;
  readonly multiline?: boolean;
  readonly secret?: boolean;
  readonly autoFocus?: boolean;
}

/** A text field. */
export function Field({
  ref,
  style,
  label,
  value,
  placeholder,
  placeholderColor = '#C8C8C8',
  onChange,
  onEnter,
  onFocus,
  onBlur,
  inputMode,
  autoComplete,
  autoCapitalize,
  maxLength,
  multiline,
  secret,
  autoFocus,
}: FieldProps): React.JSX.Element {
  const own = React.useRef<TextInputInstance>(null);
  React.useImperativeHandle(ref, () => own.current as unknown as TextInputInstance, []);
  const [typing, setTyping] = React.useState(false);
  const show = React.useContext(Reveal);
  React.useEffect(() => {
    if (!typing || !show) return undefined;
    const reveal = (): void => {
      if (own.current) show(own.current);
    };
    // Moving between fields: the keyboard is already up. The page settles first.
    const soon = Keyboard.isVisible() ? setTimeout(reveal, 80) : undefined;
    const listen = Keyboard.addListener('keyboardDidShow', reveal);
    return () => {
      clearTimeout(soon);
      listen.remove();
    };
  }, [typing, show]);
  return (
    <TextInput
      ref={own}
      style={[{ paddingVertical: 0, outlineWidth: 0 }, resolve(style)]}
      aria-label={label}
      {...(value === undefined ? null : { value: value ?? '' })}
      {...(placeholder === undefined ? null : { placeholder })}
      placeholderTextColor={placeholderColor}
      selectionColor="#FF4400"
      keyboardAppearance="dark"
      maxFontSizeMultiplier={1.25}
      inputMode={(inputMode ?? 'text') as InputModeOptions}
      autoComplete={(autoComplete ?? 'off') as NonNullable<TextInputProps['autoComplete']>}
      autoCapitalize={
        (autoCapitalize === 'off' ? 'none' : (autoCapitalize ?? 'sentences')) as NonNullable<
          TextInputProps['autoCapitalize']
        >
      }
      autoCorrect={false}
      multiline={multiline === true}
      secureTextEntry={secret === true}
      autoFocus={autoFocus === true}
      {...(maxLength === undefined ? null : { maxLength })}
      {...(onChange ? { onChangeText: onChange } : null)}
      {...(onEnter ? { onSubmitEditing: onEnter, returnKeyType: 'done' as const } : null)}
      onFocus={() => {
        setTyping(true);
        onFocus?.();
      }}
      onBlur={() => {
        setTyping(false);
        onBlur?.();
      }}
    />
  );
}
