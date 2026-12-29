import { default as Svg, Path } from 'react-native-svg';

import { Screen } from '@/screens/Screen';
import { Settings } from '@/screens/Settings';
import { Box, Icon, Page, Scroll, Shade, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 50 Sign in with */
export class SignInWith extends Screen {
  override state = {
    g: true,
    a: false,
    sheet: null,
    out: false,
  };
  renderVals() {
    const s = this.state;
    const A = s.sheet === 'onlyA';
    const v: Sample = {
      only: s.sheet === 'only' || A,
      oT: (A ? 'Apple' : 'Google') + ' is your only way in',
      oP:
        'Connect ' +
        (A ? 'Google' : 'Apple') +
        ' first, so you can still sign in and see your tickets.',
      oB: 'Connect ' + (A ? 'Google' : 'Apple'),
      oK: 'Keep ' + (A ? 'Apple' : 'Google'),
      addOther: () =>
        this.setState({
          [A ? 'g' : 'a']: true,
          sheet: null,
        }),
      drop: s.sheet === 'drop',
      out: s.out,
      shut: () =>
        this.setState({
          sheet: null,
        }),
    };
    const row = (k: Sample, on: Sample, mail: Sample, off: Sample) => {
      v[k + 'On'] = on;
      v[k + 'S'] = on ? mail : 'Not connected';
      v[k + 'C'] = on ? '#7CE29A' : '#A8A8A8';
      v[k + 'L'] = on ? 'Disconnect' : 'Connect';
      v[k + 'B'] = on ? '#262626' : '#fff';
      v[k + 'F'] = on ? '#fff' : '#000';
      v[k + 'Go'] = on
        ? off
        : () =>
            this.setState({
              [k]: true,
            });
    };
    row('g', s.g, 'aayush@example.com', () =>
      this.setState({
        sheet: s.a ? 'drop' : 'only',
      }),
    );
    row('a', s.a, 'Hidden email from Apple', () =>
      s.g
        ? this.setState({
            a: false,
          })
        : this.setState({
            sheet: 'onlyA',
          }),
    );
    v.addApple = () =>
      this.setState({
        a: true,
        sheet: null,
      });
    v.cut = () =>
      this.setState({
        g: false,
        sheet: null,
      });
    v.label = s.g && s.a ? 'Google and Apple' : s.g ? 'Google' : 'Apple';
    v.finish = () =>
      this.setState({
        out: true,
      });
    return v;
  }
  override render() {
    const {
      aB,
      aC,
      aF,
      aGo,
      aL,
      aOn,
      aS,
      addOther,
      cut,
      drop,
      finish,
      gB,
      gC,
      gF,
      gGo,
      gL,
      gOn,
      gS,
      label,
      oB,
      oK,
      oP,
      oT,
      only,
      out,
      shut,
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
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
          }}
        >
          <Tap
            label="Back to settings"
            onPress={finish}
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
          <T
            heading
            style={{
              flexShrink: 1,
              color: '#fff',
              fontSize: 19,
              fontWeight: '600',
              letterSpacing: -0.19,
            }}
          >
            Sign in with
          </T>
          <Box
            quiet
            style={{
              width: 44,
            }}
          />
        </Box>
        <Box
          style={{
            paddingTop: 26,
            paddingHorizontal: 16,
          }}
        >
          <T
            style={{
              color: '#C8C8C8',
              fontSize: 16,
              lineHeight: 23.2,
            }}
          >
            Keep at least one, so you can always get back to your tickets.
          </T>
          <Box
            style={{
              marginTop: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'center',
                gap: 14,
                minHeight: 84,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,.1)',
                flexDirection: 'row',
              }}
            >
              <Box
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  backgroundColor: '#1A1A1A',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Svg width={26} height={26} viewBox="0 0 48 48" color="#fff">
                  <Path
                    fill="#FFC107"
                    d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"
                  />
                  <Path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                  />
                  <Path
                    fill="#4CAF50"
                    d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
                  />
                  <Path
                    fill="#1976D2"
                    d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
                  />
                </Svg>
              </Box>
              <Box
                style={{
                  flex: 1,
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '600',
                  }}
                >
                  Google
                </T>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 2,
                    flexDirection: 'row',
                  }}
                >
                  {gOn ? <Icon name="check" size={15} color={gC} weight={2.8} /> : null}
                  <T
                    lines={1}
                    style={{
                      color: gC,
                      fontSize: 15,
                      flexShrink: 1,
                    }}
                  >
                    {gS}
                  </T>
                </Box>
              </Box>
              <Tap
                onPress={gGo}
                style={{
                  height: 44,
                  paddingHorizontal: 18,
                  borderRadius: 22,
                  background: gB,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: gF,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  {gL}
                </T>
              </Tap>
            </Box>
            <Box
              style={{
                alignItems: 'center',
                gap: 14,
                minHeight: 84,
                flexDirection: 'row',
              }}
            >
              <Box
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  backgroundColor: '#1A1A1A',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Svg width={26} height={26} viewBox="0 0 24 24" fill="#fff" color="#fff">
                  <Path d="M16.37 12.6c-.02-2.2 1.8-3.27 1.88-3.32-1.03-1.5-2.62-1.7-3.18-1.72-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.75.73 1.06 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.29-.88-2.31-3.5zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.55 1.31-.56.65-1.05 1.69-.92 2.68.97.08 1.96-.49 2.57-1.23z" />
                </Svg>
              </Box>
              <Box
                style={{
                  flex: 1,
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '600',
                  }}
                >
                  Apple
                </T>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 2,
                    flexDirection: 'row',
                  }}
                >
                  {aOn ? <Icon name="check" size={15} color={aC} weight={2.8} /> : null}
                  <T
                    lines={1}
                    style={{
                      color: aC,
                      fontSize: 15,
                      flexShrink: 1,
                    }}
                  >
                    {aS}
                  </T>
                </Box>
              </Box>
              <Tap
                onPress={aGo}
                style={{
                  height: 44,
                  paddingHorizontal: 18,
                  borderRadius: 22,
                  background: aB,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: aF,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  {aL}
                </T>
              </Tap>
            </Box>
          </Box>
        </Box>
        {only ? (
          <>
            <Shade
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
                zIndex: 30,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label={oT}
              role="dialog"
              style={{
                position: 'absolute',
                zIndex: 31,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: 32,
                boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
                animation: 'up .45s cubic-bezier(.2,.8,.2,1) both',
              }}
            >
              <Box
                quiet
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.35)',
                  marginHorizontal: 'auto',
                }}
              />
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                {oT}
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                {oP}
              </T>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={addOther}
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
                    {oB}
                  </T>
                </Tap>
                <Tap
                  onPress={shut}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#262626',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    {oK}
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
        {drop ? (
          <>
            <Shade
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
                zIndex: 30,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Disconnect Google"
              role="dialog"
              style={{
                position: 'absolute',
                zIndex: 31,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: 32,
                boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
                animation: 'up .45s cubic-bezier(.2,.8,.2,1) both',
              }}
            >
              <Box
                quiet
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.35)',
                  marginHorizontal: 'auto',
                }}
              />
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                Disconnect Google?
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                You’ll sign in with Apple from now on. Your tickets stay where they are.
              </T>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={cut}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Disconnect
                  </T>
                </Tap>
                <Tap
                  onPress={shut}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#262626',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Keep it
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
        {out ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 60,
              backgroundColor: '#000',
              animation: 'fade2 .2s ease-out both',
            }}
          >
            <Settings signin={label} />
          </Scroll>
        ) : null}
      </Page>
    );
  }
}
