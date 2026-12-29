import * as React from 'react';
import Svg, { Path } from 'react-native-svg';

import { isAdult, isEmail, readDate, typeDate, typePhone } from '@/data/account';
import { demo } from '@/data/demo';
import { nav } from '@/nav/nav';
import { Box, Cta, Field, Icon, Page, Scroll, T, Tap, Toast, safeBottom, safeTop, vh } from '@/ui';

type Step =
  | 'email'
  | 'password'
  | 'signup'
  | 'code'
  | 'forgot'
  | 'sent'
  | 'reset'
  | 'done'
  | 'su-name'
  | 'su-dob'
  | 'su-phone'
  | 'su-code'
  | 'su-likes'
  | 'verify'
  | 'verify-code';

interface Typed {
  readonly email: string;
  readonly name: string;
  readonly dob: string;
  readonly pw: string;
  readonly pw2: string;
  readonly code: string;
  readonly tel: string;
}
type Key = keyof Typed;

export interface LoginProps {
  readonly mode?: Step;
}

const EMPTY: Typed = { email: '', name: '', dob: '', pw: '', pw2: '', code: '', tel: '' };
const LIKES = [
  'House',
  'Techno',
  'Hip hop',
  'Bollywood',
  'Punjabi',
  'Afro house',
  'Disco',
  'Live music',
  'Comedy',
];
const SETUP: Partial<Record<Step, number>> = {
  'su-name': 1,
  'su-dob': 2,
  'su-phone': 3,
  'su-code': 3,
  'su-likes': 4,
};
const WORDS = {
  fontWeight: '800',
  textAlign: 'center',
  textTransform: 'uppercase',
} as const;

interface EntryProps {
  readonly name: string;
  readonly value: string;
  readonly bad: boolean;
  readonly onChange: (text: string) => void;
  readonly onEnter: () => void;
  readonly placeholder?: string;
  readonly inputMode?: string;
  readonly autoComplete?: string;
  readonly secret?: boolean;
  /** Turns the hiding of a password on and off. */
  readonly peek?: () => void;
  readonly plain?: boolean;
}

/** A field with its name inside, which moves up when you type. */
function Entry({
  name,
  value,
  bad,
  onChange,
  onEnter,
  placeholder = '',
  inputMode = 'text',
  autoComplete,
  secret = false,
  peek,
  plain,
}: EntryProps): React.JSX.Element {
  const [here, setHere] = React.useState(false);
  const up = here || value !== '';
  return (
    <Box
      style={{
        height: 56,
        marginTop: 12,
        borderRadius: 28,
        backgroundColor: '#1A1817',
        boxShadow: bad
          ? 'inset 0 0 0 2px #FF6B3F'
          : here
            ? 'inset 0 0 0 2px #fff'
            : 'inset 0 0 0 1px rgba(255,255,255,.18)',
        animation: 'rise .25s ease-out',
      }}
    >
      <Field
        label={name}
        value={value}
        placeholder={here ? placeholder : ''}
        placeholderColor="#B4B4B4"
        inputMode={inputMode}
        autoCapitalize={plain ? 'words' : 'off'}
        secret={secret}
        {...(autoComplete ? { autoComplete } : null)}
        onChange={onChange}
        onEnter={onEnter}
        onFocus={() => {
          setHere(true);
        }}
        onBlur={() => {
          setHere(false);
        }}
        style={{
          height: 56,
          paddingTop: 20,
          paddingBottom: 2,
          paddingLeft: 24,
          paddingRight: peek ? 80 : 24,
          color: '#fff',
          fontSize: 17,
          fontWeight: '500',
        }}
      />
      <Box
        quiet
        style={{
          position: 'absolute',
          left: 24,
          right: peek ? 80 : 24,
          top: up ? 9 : 18,
          pointerEvents: 'none',
          transition: 'top .15s',
        }}
      >
        <T lines={1} style={{ color: '#D8CCC7', fontSize: up ? 14 : 17, lineHeight: up ? 17 : 20 }}>
          {name}
        </T>
      </Box>
      {peek ? (
        <Tap
          onPress={peek}
          label={secret ? 'Show password' : 'Hide password'}
          style={{
            position: 'absolute',
            right: 10,
            top: 4,
            height: 48,
            paddingHorizontal: 14,
            justifyContent: 'center',
          }}
        >
          <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
            {secret ? 'Show' : 'Hide'}
          </T>
        </Tap>
      ) : null}
    </Box>
  );
}

function Google({ onPress }: { readonly onPress: () => void }): React.JSX.Element {
  return (
    <>
      <Tap
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          minHeight: 56,
          marginTop: 24,
          borderRadius: 28,
          backgroundColor: '#fff',
        }}
      >
        <Svg width={20} height={20} viewBox="0 0 48 48" aria-hidden>
          <Path
            fill="#4285F4"
            d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.500h7.100c4.200-3.800 6.600-9.500 6.600-16.200z"
          />
          <Path
            fill="#34A853"
            d="M24 46c5.900 0 10.900-2 14.500-5.300l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.900-12.300-9.100H4.300v5.700C7.900 41.100 15.400 46 24 46z"
          />
          <Path
            fill="#FBBC05"
            d="M11.700 28.200c-.4-1.300-.7-2.700-.7-4.200s.3-2.900.7-4.200v-5.700H4.300A22 22 0 0 0 2 24c0 3.600.9 6.900 2.300 9.900z"
          />
          <Path
            fill="#EA4335"
            d="M24 10.700c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.200 29.900 2 24 2 15.400 2 7.900 6.900 4.300 14.100l7.400 5.700c1.800-5.200 6.600-9.100 12.300-9.100z"
          />
        </Svg>
        <T style={{ color: '#111', fontSize: 17, fontWeight: '600' }}>Continue with Google</T>
      </Tap>
      <T
        style={{
          marginTop: 12,
          color: '#D8CCC7',
          fontSize: 15,
          lineHeight: 20,
          textAlign: 'center',
        }}
      >
        or use your email
      </T>
    </>
  );
}

function Legal(): React.JSX.Element {
  const link = (open: number, name: string): React.JSX.Element => (
    <Tap
      role="link"
      onPress={() => {
        nav.go('Policies', { props: { open } });
      }}
      style={{ minHeight: 28, justifyContent: 'center' }}
    >
      <T
        style={{ color: '#fff', fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' }}
      >
        {name}
      </T>
    </Tap>
  );
  const grey = { color: '#D8CCC7', fontSize: 15, lineHeight: 22 } as const;
  return (
    <Box style={{ alignItems: 'center', marginTop: 16 }}>
      <T style={grey}>By continuing you agree to our</T>
      <Box style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {link(0, 'Terms')}
        <T style={grey}>and</T>
        {link(1, 'Privacy policy')}
      </Box>
    </Box>
  );
}

interface Plan {
  readonly title: string;
  readonly text?: string;
  readonly fields?: readonly React.JSX.Element[];
  readonly button: string;
  /** Returns what is wrong, or carries on. */
  readonly submit: () => string | undefined;
  readonly links?: readonly (readonly [string, () => void])[];
}

/**
 * 62 Log in and sign up, 63 first-time setup.
 * Matches the website. Look not approved yet. Nothing typed here is kept or sent anywhere.
 */
export function Login({ mode = 'email' }: LoginProps): React.JSX.Element {
  const [step, setStep] = React.useState<Step>(mode);
  const [typed, setTyped] = React.useState<Typed>({
    ...EMPTY,
    email: mode === 'email' || mode.startsWith('su-') ? '' : 'aayush@example.com',
    tel: mode === 'su-code' ? '98765 43210' : '',
  });
  const [likes, setLikes] = React.useState<readonly string[]>([]);
  const [see, setSee] = React.useState(false);
  const [wrong, setWrong] = React.useState('');
  const [message, setMessage] = React.useState({ text: '', n: 0 });

  const to = (next: Step) => (): undefined => {
    setStep(next);
    setTyped((old) => ({ ...old, pw: '', pw2: '', code: '' }));
    setWrong('');
    setSee(false);
    return undefined;
  };
  const finish = (): undefined => {
    demo.set('logged-in', true);
    nav.go('Explore');
    return undefined;
  };
  const tell = (text: string) => (): void => {
    setMessage((old) => ({ text, n: old.n + 1 }));
  };
  const submit = (): void => {
    setWrong(plan.submit() ?? '');
  };
  const entry = (
    key: Key,
    name: string,
    more: Partial<EntryProps> & { readonly tidy?: (text: string) => string } = {},
  ): React.JSX.Element => {
    const { tidy = (text) => text, ...rest } = more;
    return (
      <Entry
        key={`${step}-${key}`}
        name={name}
        value={typed[key]}
        bad={wrong !== ''}
        onEnter={submit}
        onChange={(text) => {
          setTyped((old) => ({ ...old, [key]: tidy(text) }));
          setWrong('');
        }}
        {...rest}
      />
    );
  };
  const password = (key: 'pw' | 'pw2', name: string, isNew: boolean): React.JSX.Element =>
    entry(key, name, {
      secret: !see,
      autoComplete: isNew ? 'new-password' : 'current-password',
      ...(key === 'pw'
        ? {
            peek: () => {
              setSee(!see);
            },
          }
        : null),
    });
  const email = entry('email', 'Email', {
    placeholder: 'name@example.com',
    inputMode: 'email',
    autoComplete: 'email',
  });
  const name = entry('name', 'Full name, as on your ID', { plain: true, autoComplete: 'name' });
  const birthday = (label: string): React.JSX.Element =>
    entry('dob', label, {
      placeholder: 'DD/MM/YYYY',
      inputMode: 'numeric',
      autoComplete: 'birthdate-full',
      tidy: typeDate,
    });
  const code = entry('code', 'Code', {
    inputMode: 'numeric',
    autoComplete: 'one-time-code',
    tidy: (text) => text.replace(/\D/g, '').slice(0, 6),
  });
  const needCode = (next: () => undefined): string | undefined =>
    typed.code.length === 6 ? next() : 'Enter all 6 digits.';
  const short = typed.pw.length < 8 ? 'Your password needs at least 8 characters.' : undefined;
  const mailed = `We sent a 6-digit code to ${typed.email}.`;
  const again = ['Send a new code', tell('New code sent')] as const;

  const plans: Record<Step, () => Plan> = {
    email: () => ({
      title: 'Join the C1RCLE',
      fields: [email],
      button: 'Continue',
      // The server knows whether the email has an account. In the sample, "aayush" has one.
      submit: () =>
        isEmail(typed.email)
          ? to(/aayush/i.test(typed.email) ? 'password' : 'signup')()
          : 'Enter an email like name@example.com.',
    }),
    password: () => ({
      title: 'Welcome back',
      fields: [password('pw', 'Password', false)],
      button: 'Log in',
      submit: () => (typed.pw.length >= 8 ? finish() : 'That password doesn’t match this account.'),
      links: [['Forgot your password?', to('forgot')]],
    }),
    signup: () => ({
      title: 'You’re new here',
      text: 'Set up once, then book in seconds.',
      fields: [
        name,
        birthday('Date of birth, for age limits only'),
        password('pw', 'Password, 8+ characters', true),
      ],
      button: 'Create account',
      submit: () => {
        if (!typed.name.trim()) return 'Enter the name on your ID.';
        const born = readDate(typed.dob);
        if (!born) return 'Enter your date of birth.';
        if (!isAdult(born)) return 'You need to be 18 or older to join.';
        return short ?? to('code')();
      },
    }),
    code: () => ({
      title: 'Check your email',
      text: mailed,
      fields: [code],
      button: 'Confirm',
      submit: () => needCode(finish),
      links: [again, ['Use another email', to('email')]],
    }),
    forgot: () => ({
      title: 'Reset password',
      text: 'We’ll email you a link to choose a new one.',
      fields: [email],
      button: 'Send link',
      submit: () => (isEmail(typed.email) ? to('sent')() : 'Enter the email you signed up with.'),
      links: [['Back to log in', to('email')]],
    }),
    sent: () => ({
      title: 'Check your email',
      text: `If ${typed.email} has an account, a reset link is on its way. Look in spam if you can’t see it.`,
      button: 'Back to log in',
      submit: to('email'),
      links: [['Send it again', tell('Link sent again')]],
    }),
    reset: () => ({
      title: 'New password',
      text: 'This logs you out everywhere else.',
      fields: [
        password('pw', 'New password, 8+ characters', true),
        password('pw2', 'Type it again', true),
      ],
      button: 'Save password',
      submit: () =>
        short ?? (typed.pw === typed.pw2 ? to('done')() : 'The two passwords don’t match.'),
    }),
    done: () => ({
      title: 'Password changed',
      text: 'You’re logged in on this device.',
      button: 'Continue',
      submit: finish,
    }),
    'su-name': () => ({
      title: 'What should we call you?',
      fields: [name],
      button: 'Continue',
      submit: () => (typed.name.trim().length > 1 ? to('su-dob')() : 'Enter your name.'),
    }),
    'su-dob': () => ({
      title: 'When’s your birthday?',
      text: 'Only you see this. You need to be 18 or older.',
      fields: [birthday('Date of birth')],
      button: 'Continue',
      submit: () => {
        const born = readDate(typed.dob);
        if (!born) return 'Enter your date of birth.';
        return isAdult(born) ? to('su-phone')() : 'You need to be 18 or older to join.';
      },
      links: [['Back', to('su-name')]],
    }),
    'su-phone': () => ({
      title: 'What’s your number?',
      text: 'We’ll text you a 6-digit code. It’s for updates about your nights.',
      fields: [
        entry('tel', 'Phone number, +91', {
          placeholder: '98765 43210',
          inputMode: 'tel',
          autoComplete: 'tel-national',
          tidy: typePhone,
        }),
      ],
      button: 'Send code',
      submit: () =>
        typed.tel.replace(/\D/g, '').length === 10
          ? to('su-code')()
          : 'Enter a 10-digit phone number.',
      links: [['Back', to('su-dob')]],
    }),
    'su-code': () => ({
      title: 'Check your texts',
      text: `We sent a 6-digit code to +91 ${typed.tel}.`,
      fields: [code],
      button: 'Confirm',
      submit: () => needCode(to('su-likes')),
      links: [again, ['Change number', to('su-phone')]],
    }),
    'su-likes': () => ({
      title: 'What are you into?',
      text: 'Pick at least one.',
      button: 'Finish',
      submit: () => (likes.length ? finish() : 'Pick at least one.'),
      links: [['Back', to('su-phone')]],
    }),
    verify: () => ({
      title: 'Verify your email',
      text: `Your tickets and receipts go to ${typed.email}. We’ll send it a 6-digit code.`,
      button: 'Send code',
      submit: to('verify-code'),
      links: [['Skip for now', finish]],
    }),
    'verify-code': () => ({
      title: 'Check your email',
      text: mailed,
      fields: [code],
      button: 'Verify email',
      submit: () => needCode(finish),
      links: [again, ['Skip for now', finish]],
    }),
  };
  const plan = plans[step]();
  const at = SETUP[step];
  const text = { color: '#EDE6E3', fontSize: 16, lineHeight: 22.4, textAlign: 'center' } as const;

  return (
    <Page>
      <Scroll style={{ flex: 1 }} inside={{ flexGrow: 1, paddingBottom: safeBottom(40) }}>
        <Box
          quiet
          style={{
            height: Math.max(244, vh(36)),
            paddingTop: safeTop(47),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FF6B3F',
          }}
        >
          <T style={{ ...WORDS, color: '#000', fontSize: 72, lineHeight: 60, letterSpacing: -3.6 }}>
            {'GET IN\nTHE\nC1RCLE'}
          </T>
        </Box>
        <Box
          style={{ flex: 1, justifyContent: 'center', paddingVertical: 24, paddingHorizontal: 24 }}
        >
          {at ? (
            <Box
              role="img"
              label={`Step ${String(at)} of 4`}
              style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 22 }}
            >
              {[1, 2, 3, 4].map((n) => (
                <Box
                  key={n}
                  style={{
                    width: 36,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: n <= at ? '#FF6B3F' : 'rgba(255,255,255,.24)',
                  }}
                />
              ))}
            </Box>
          ) : null}
          <T
            heading
            style={{ ...WORDS, color: '#fff', fontSize: 33, lineHeight: 34, letterSpacing: -1.65 }}
          >
            {plan.title}
          </T>
          {plan.text ? <T style={{ ...text, marginTop: 8 }}>{plan.text}</T> : null}
          {step === 'email' ? <Google onPress={to('su-name')} /> : null}
          {step === 'password' || step === 'signup' ? (
            <Box
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
              }}
            >
              <T lines={1} style={{ ...text, flexShrink: 1 }}>
                {typed.email}
              </T>
              <Tap
                onPress={to('email')}
                label="Change email"
                style={{ minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' }}
              >
                <T style={{ color: '#FF6B3F', fontSize: 16, fontWeight: '600' }}>Change</T>
              </Tap>
            </Box>
          ) : null}
          {plan.fields ? (
            <Box style={{ marginTop: step === 'email' ? 0 : 12 }}>{plan.fields}</Box>
          ) : null}
          {step === 'su-likes' ? (
            <Box
              role="group"
              label="What are you into?"
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                marginTop: 26,
                marginBottom: 10,
              }}
            >
              {LIKES.map((like) => {
                const on = likes.includes(like);
                return (
                  <Tap
                    key={like}
                    role="checkbox"
                    on={on}
                    onPress={() => {
                      setLikes(on ? likes.filter((x) => x !== like) : [...likes, like]);
                      setWrong('');
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      minHeight: 44,
                      paddingHorizontal: 18,
                      borderRadius: 22,
                      backgroundColor: on ? '#fff' : 'rgba(255,255,255,.12)',
                    }}
                  >
                    {on ? <Icon name="check" size={16} color="#000" weight={2.6} /> : null}
                    <T style={{ color: on ? '#000' : '#fff', fontSize: 16, fontWeight: '600' }}>
                      {like}
                    </T>
                  </Tap>
                );
              })}
            </Box>
          ) : null}
          <Box live>
            {wrong ? <T style={{ ...text, marginTop: 10, color: '#FF6B3F' }}>{wrong}</T> : null}
          </Box>
          <Cta onPress={submit} style={{ minHeight: 56, marginTop: plan.fields ? 12 : 24 }}>
            {plan.button}
          </Cta>
          {plan.links ? (
            <Box
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                columnGap: 16,
                marginTop: 8,
              }}
            >
              {plan.links.map(([label, go]) => (
                <Tap
                  key={label}
                  onPress={() => {
                    go();
                  }}
                  style={{ minHeight: 44, paddingHorizontal: 6, justifyContent: 'center' }}
                >
                  <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>{label}</T>
                </Tap>
              ))}
            </Box>
          ) : null}
          {step === 'email' || step === 'signup' ? <Legal /> : null}
        </Box>
      </Scroll>
      {message.text ? <Toast key={message.n} text={message.text} /> : null}
    </Page>
  );
}
