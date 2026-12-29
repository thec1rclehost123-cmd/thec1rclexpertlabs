import { Screen } from '@/screens/Screen';
import { Settings } from '@/screens/Settings';
import { Box, Field, Grid, Icon, Page, Scroll, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 49 Change phone number */
export class ChangePhone extends Screen {
  seen: Sample;
  override state = {
    step: 'check',
    code: '',
    raw: '',
    again: false,
    mail: false,
    out: false,
  };
  box = (el: Sample) => {
    if (el && this.seen !== this.state.step) {
      this.seen = this.state.step;
      el.focus({
        preventScroll: true,
      });
    }
  };
  renderVals() {
    const s = this.state;
    const mail = this.props.kind === 'email';
    const step = s.step;
    const full = s.code.length === 6;
    const digits = s.raw.replace(/\D/g, '');
    const shown = digits.length > 5 ? digits.slice(0, 5) + ' ' + digits.slice(5) : digits;
    let bad = null;
    let ok = false;
    if (mail) {
      const e = s.raw.trim().toLowerCase();
      ok = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e);
      if (e === 'aayush@example.com') {
        ok = false;
        bad = 'That’s already your email.';
      } else if (e.length > 4 && !ok && e.includes('@') && e.includes('.'))
        bad = 'That doesn’t look like an email yet.';
    } else {
      ok = digits.length === 10 && /^[6-9]/.test(digits);
      if (digits === '9876543210') {
        ok = false;
        bad = 'That’s already your number.';
      } else if (digits.length === 10 && !ok)
        bad = 'Indian mobile numbers start with 6, 7, 8 or 9.';
    }
    const newT = mail ? s.raw.trim().toLowerCase() : '+91 ' + shown;
    const can = step === 'new' ? ok : full;
    const T = {
      check: [
        'First, check it’s you',
        s.mail
          ? 'Enter the code we sent to aayush@example.com.'
          : 'Enter the code we sent to the number ending in 210.',
      ],
      new: [
        mail ? 'Your new email' : 'Your new number',
        mail
          ? 'Tickets, invoices and refund updates go here.'
          : 'You’ll use it to sign in and get door updates.',
      ],
      code: ['Enter the new code', 'We sent it to ' + newT + '.'],
    }[step] || ['', ''];
    const go = (x: Sample) =>
      this.setState({
        ...x,
        code: '',
        again: false,
      });
    return {
      first: step === 'check',
      later: step !== 'check' && step !== 'done',
      going: step !== 'done' && !s.out,
      done: step === 'done' && !s.out,
      back2: s.out,
      n: {
        check: 1,
        new: 2,
        code: 3,
      }[step],
      t: T[0],
      p: T[1],
      isCode: step !== 'new',
      isNew: step === 'new',
      isPhone: !mail,
      isMail: mail,
      canSwap: step === 'check' && !mail,
      swap: () =>
        go({
          mail: !s.mail,
        }),
      swapL: s.mail
        ? 'Send it to my phone instead'
        : 'I don’t have this phone. Send it to my email.',
      box: this.box,
      code: s.code,
      typeCode: (text: Sample) =>
        this.setState({
          code: text.replace(/\D/g, '').slice(0, 6),
        }),
      cells: Array.from(
        {
          length: 6,
        },
        (_, i) => ({
          n: s.code[i] || '',
          b: i === s.code.length ? '#FF4400' : s.code[i] ? '#6A6A6A' : '#333',
        }),
      ),
      again: () =>
        this.setState({
          again: true,
          code: '',
        }),
      againL: s.again ? 'New code sent' : 'Send a new code',
      raw: s.raw,
      shown,
      typeNew: (text: Sample) =>
        this.setState({
          raw: mail ? text.slice(0, 60) : text.replace(/\D/g, '').slice(0, 10),
        }),
      ring: bad ? '#FF4400' : ok ? '#FFFFFF' : 'transparent',
      note: bad || (ok ? 'Looks good.' : ''),
      noteC: bad ? '#FF8A66' : '#A8A8A8',
      cant: !can,
      cbg: can ? '#FF6B3F' : '#262626',
      cc: can ? '#000' : '#A8A8A8',
      cta: step === 'new' ? 'Send code' : step === 'code' ? 'Confirm' : 'Continue',
      next: () => {
        if (!can) return;
        go({
          step: step === 'check' ? 'new' : step === 'new' ? 'code' : 'done',
        });
      },
      prev: () =>
        go({
          step: step === 'code' ? 'new' : 'check',
        }),
      old: mail ? 'aayush@example.com' : '+91 98765 43210',
      fresh: newT,
      size: mail ? '24px' : '30px',
      dt: mail ? 'Your email is changed' : 'Your number is changed',
      dp: mail
        ? 'We’ve also told your old email, in case this wasn’t you.'
        : 'We’ve also told your old number, in case this wasn’t you.',
      finish: () =>
        this.setState({
          out: true,
        }),
      sPhone: mail ? 'Ends in 210' : 'Ends in ' + digits.slice(-3),
      sMail: mail ? s.raw.trim().toLowerCase() : 'aayush@example.com',
    };
  }
  override render() {
    const {
      again,
      againL,
      back2,
      box,
      canSwap,
      cant,
      cbg,
      cc,
      cells,
      code,
      cta,
      done,
      dp,
      dt,
      finish,
      first,
      fresh,
      going,
      isCode,
      isMail,
      isNew,
      isPhone,
      later,
      n,
      next,
      note,
      noteC,
      old,
      p,
      prev,
      raw,
      ring,
      sMail,
      sPhone,
      shown,
      size,
      swap,
      swapL,
      t,
      typeCode,
      typeNew,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
          }}
        >
          {first ? (
            <Tap
              label="Back to settings"
              to="Settings"
              back
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,.12)',
                flexDirection: 'row',
              }}
            >
              <Icon name="back" size={22} />
            </Tap>
          ) : null}
          {later ? (
            <Tap
              label="Back"
              onPress={prev}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,.12)',
                flexDirection: 'row',
              }}
            >
              <Icon name="back" size={22} />
            </Tap>
          ) : null}
        </Box>
        {going ? (
          <>
            <Box
              style={{
                paddingTop: 30,
                paddingHorizontal: 16,
              }}
            >
              <T
                style={{
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Step {n} of 3
              </T>
              <T
                heading
                style={{
                  marginTop: 6,
                  color: '#fff',
                  lineHeight: 35.8,
                  fontWeight: '600',
                  letterSpacing: -0.38,
                  fontSize: 32,
                }}
              >
                {t}
              </T>
              <T
                style={{
                  marginTop: 8,
                  color: '#C8C8C8',
                  fontSize: 16,
                  lineHeight: 23.2,
                }}
              >
                {p}
              </T>
              {isCode ? (
                <>
                  <Box
                    style={{
                      marginTop: 28,
                    }}
                  >
                    <Field
                      ref={box}
                      label="6-digit code"
                      placeholderColor="#8C8C8C"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={typeCode}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: 64,
                        opacity: 0,
                        zIndex: 1,
                        color: '#fff',
                        fontSize: 16,
                      }}
                    />
                    <Grid quiet cols={6} gap={8}>
                      {cells.map((c: Sample, i: Sample) => (
                        <Box
                          key={i}
                          style={{
                            height: 64,
                            borderRadius: 18,
                            backgroundColor: '#1A1A1A',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'border-color .15s',
                            flexDirection: 'row',
                            borderWidth: 2,
                            borderColor: c.b,
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 26,
                              fontWeight: '600',
                              fontVariant: ['tabular-nums'],
                              flexShrink: 1,
                            }}
                          >
                            {c.n}
                          </T>
                        </Box>
                      ))}
                    </Grid>
                  </Box>
                  <Tap
                    onPress={again}
                    style={{
                      minHeight: 48,
                      marginTop: 8,
                      alignSelf: 'flex-start',
                      justifyContent: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#FF6A33',
                        fontSize: 16,
                        fontWeight: '600',
                        textAlign: 'left',
                      }}
                    >
                      {againL}
                    </T>
                  </Tap>
                </>
              ) : null}
              {isNew ? (
                <>
                  {isPhone ? (
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 12,
                        height: 72,
                        marginTop: 28,
                        paddingHorizontal: 22,
                        borderRadius: 22,
                        backgroundColor: '#1A1A1A',
                        boxShadow: `inset 0 0 0 2px ${ring}`,
                        flexDirection: 'row',
                        boxSizing: 'content-box',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#8C8C8C',
                          fontSize: 26,
                          fontWeight: '600',
                        }}
                      >
                        +91
                      </T>
                      <Field
                        ref={box}
                        label="New phone number"
                        placeholderColor="#8C8C8C"
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="98765 43210"
                        value={shown}
                        onChange={typeNew}
                        style={{
                          flex: 1,
                          height: 72,
                          color: '#fff',
                          fontSize: 26,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                          letterSpacing: 0.26,
                        }}
                      />
                    </Box>
                  ) : null}
                  {isMail ? (
                    <Box
                      style={{
                        alignItems: 'center',
                        height: 64,
                        marginTop: 28,
                        paddingHorizontal: 22,
                        borderRadius: 22,
                        backgroundColor: '#1A1A1A',
                        boxShadow: `inset 0 0 0 2px ${ring}`,
                        flexDirection: 'row',
                        boxSizing: 'content-box',
                      }}
                    >
                      <Field
                        ref={box}
                        label="New email"
                        placeholderColor="#8C8C8C"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        placeholder="you@example.com"
                        value={raw}
                        onChange={typeNew}
                        style={{
                          flex: 1,
                          height: 64,
                          color: '#fff',
                          fontSize: 20,
                          fontWeight: '500',
                        }}
                      />
                    </Box>
                  ) : null}
                  <T
                    style={{
                      marginTop: 10,
                      marginLeft: 4,
                      minHeight: 20,
                      color: noteC,
                      fontSize: 15,
                    }}
                  >
                    {note}
                  </T>
                </>
              ) : null}
              {canSwap ? (
                <Tap
                  onPress={swap}
                  style={{
                    minHeight: 48,
                    alignSelf: 'flex-start',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '500',
                      textDecorationLine: 'underline',
                    }}
                  >
                    {swapL}
                  </T>
                </Tap>
              ) : null}
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 32,
              }}
            >
              <Tap
                onPress={next}
                disabled={cant === 'true'}
                style={{
                  width: '100%',
                  height: 64,
                  borderRadius: 32,
                  background: cbg,
                  transition: 'background .2s,color .2s',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: cc,
                    fontSize: 19,
                    fontWeight: '600',
                  }}
                >
                  {cta}
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
        {done ? (
          <>
            <Box
              style={{
                position: 'absolute',
                left: 24,
                right: 24,
                top: 180,
                alignItems: 'center',
              }}
            >
              <Box
                style={{
                  maxWidth: '100%',
                  overflow: 'hidden',
                }}
              >
                <T
                  lines={1}
                  style={{
                    color: '#8C8C8C',
                    textAlign: 'center',
                    fontSize: size,
                    fontWeight: '600',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {old}
                </T>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: -4,
                    right: -4,
                    top: '52%',
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: '#FF4400',
                    transformOrigin: '0 50%',
                    animation: 'strike .5s .25s cubic-bezier(.4,0,.2,1) both',
                  }}
                />
              </Box>
              <Box
                style={{
                  marginTop: 10,
                  maxWidth: '100%',
                  overflow: 'hidden',
                  animation: 'rise .45s .6s cubic-bezier(.2,.8,.2,1) both',
                }}
              >
                <T
                  lines={1}
                  style={{
                    color: '#fff',
                    textAlign: 'center',
                    fontSize: size,
                    fontWeight: '700',
                    letterSpacing: size * -0.01,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {fresh}
                </T>
              </Box>
              <T
                heading
                style={{
                  marginTop: 44,
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                {dt}
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                {dp}
              </T>
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 32,
              }}
            >
              <Tap
                onPress={finish}
                style={{
                  width: '100%',
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: '#fff',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#000',
                    fontSize: 18,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                  }}
                >
                  Done
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
        {back2 ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 60,
              backgroundColor: '#000',
              animation: 'fade2 .2s ease-out both',
            }}
          >
            <Settings phone={sPhone} email={sMail} />
          </Scroll>
        ) : null}
      </Page>
    );
  }
}
