import { Screen } from '@/screens/Screen';
import { Box, Field, Grid, Icon, Img, Page, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 37 Delete account */
export class DeleteAccount extends Screen {
  seen: Sample;
  override state = {
    step: 'warn',
    code: '',
    again: false,
  };
  box = (el: Sample) => {
    if (el && !this.seen) {
      this.seen = true;
      el.focus({
        preventScroll: true,
      });
    }
  };
  renderVals() {
    const { step, code, again } = this.state;
    const full = code.length === 6;
    return {
      warn: step === 'warn',
      gone: step === 'gone',
      code,
      codeStep: step === 'code',
      box: this.box,
      next: () => {
        this.seen = false;
        this.setState({
          step: 'code',
        });
      },
      prev: () =>
        this.setState({
          step: 'warn',
          code: '',
        }),
      type: (text: Sample) =>
        this.setState({
          code: text.replace(/[^0-9]/g, '').slice(0, 6),
        }),
      again: () =>
        this.setState({
          again: true,
          code: '',
        }),
      againL: again ? 'New code sent' : 'Send a new code',
      cells: Array.from(
        {
          length: 6,
        },
        (_, i) => ({
          n: code[i] || '',
          b: i === code.length ? '#FF4400' : code[i] ? '#6A6A6A' : '#333',
        }),
      ),
      short: !full,
      del: () =>
        full &&
        this.setState({
          step: 'gone',
        }),
      dbg: full ? '#FF6B3F' : '#262626',
      dc: full ? '#000' : '#A8A8A8',
    };
  }
  override render() {
    const {
      again,
      againL,
      box,
      cells,
      code,
      codeStep,
      dbg,
      dc,
      del,
      gone,
      next,
      prev,
      short,
      type,
      warn,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        {warn ? (
          <>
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
                Delete account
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
                position: 'absolute',
                left: 16,
                right: 16,
                top: 122,
                bottom: 32,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  lineHeight: 35.8,
                  fontWeight: '600',
                  letterSpacing: -0.38,
                  fontSize: 32,
                }}
              >
                You can't undo this
              </T>
              <T
                style={{
                  marginTop: 8,
                  color: '#C8C8C8',
                  fontSize: 16,
                  lineHeight: 22.4,
                }}
              >
                Deleting your account also removes:
              </T>
              <Tap
                to="Pass"
                style={{
                  alignItems: 'center',
                  gap: 14,
                  marginTop: 18,
                  backgroundColor: '#1A1A1A',
                  borderRadius: 22,
                  padding: 12,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 72,
                    height: 88,
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-red-lamp.jpg"
                    at="50% 0"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    oneLine
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 20,
                      transform: 'scaleY(1.12)',
                      transformOrigin: '50% 0',
                      color: '#FFE3DB',
                      fontFamily: 'SixCaps',
                      fontSize: 40,
                      lineHeight: 40,
                      textAlign: 'center',
                    }}
                  >
                    RED LAMP
                  </T>
                </Box>
                <Box
                  style={{
                    flex: 1,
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
                    Your 2 passes for Red Lamp
                  </T>
                  <T
                    style={{
                      marginTop: 4,
                      color: '#FF8A66',
                      fontSize: 15,
                      lineHeight: 21,
                    }}
                  >
                    They won't work on Sat, 19 Dec
                  </T>
                </Box>
              </Tap>
              <Box
                style={{
                  marginTop: 8,
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 52,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Box>
                    <Icon name="ticket" size={22} color="#B0B0B0" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 21.6,
                    }}
                  >
                    Your guestlist request for Gold Rush
                  </T>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 52,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Box>
                    <Icon name="people" size={22} color="#B0B0B0" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 21.6,
                    }}
                  >
                    Your friends and the hosts you follow
                  </T>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 52,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Box>
                    <Icon name="music" size={22} color="#B0B0B0" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 21.6,
                    }}
                  >
                    Your nights and saved events
                  </T>
                </Box>
              </Box>
              <T
                style={{
                  marginTop: 14,
                  color: '#B0B0B0',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                [What you must keep by law, such as invoices, and for how long]
              </T>
              <Tap
                to="Privacy"
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 44,
                  marginTop: 8,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#FF6A33',
                    fontSize: 16,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  Hide from Who's going instead
                </T>
                <Icon name="forward" size={17} color="#FF6A33" weight={2.4} />
              </Tap>
              <Box
                style={{
                  gap: 10,
                  marginTop: 'auto',
                }}
              >
                <Tap
                  to="Settings"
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
                    Keep my account
                  </T>
                </Tap>
                <Tap
                  onPress={next}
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
                    Continue to delete
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
        {codeStep ? (
          <>
            <Box
              style={{
                paddingTop: safeTop(54),
                paddingHorizontal: 16,
              }}
            >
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
            </Box>
            <Box
              style={{
                paddingTop: 30,
                paddingHorizontal: 16,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  lineHeight: 35.8,
                  fontWeight: '600',
                  letterSpacing: -0.38,
                  fontSize: 32,
                }}
              >
                Check it's you
              </T>
              <T
                style={{
                  marginTop: 8,
                  color: '#C8C8C8',
                  fontSize: 16,
                  lineHeight: 23.2,
                }}
              >
                Enter the 6-digit code we sent to the number ending in 210.
              </T>
              <Box
                style={{
                  marginTop: 28,
                }}
              >
                <Field
                  ref={box}
                  label="6-digit code"
                  placeholderColor="#A8A8A8"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={type}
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
                  height: 48,
                  marginTop: 8,
                  alignSelf: 'flex-start',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#FF6A33',
                    fontSize: 16,
                    fontWeight: '600',
                  }}
                >
                  {againL}
                </T>
              </Tap>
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
                onPress={del}
                disabled={short === 'true'}
                style={{
                  width: '100%',
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  background: dbg,
                  transition: 'background .2s,color .2s',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: dc,
                    fontSize: 18,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                  }}
                >
                  Delete my account
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
        {gone ? (
          <>
            <Img
              src="img/crowd.jpg"
              at="46% 50%"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                filter: 'grayscale(1) contrast(1.15) brightness(.62)',
              }}
            />
            <Box
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg,rgba(0,0,0,.1) 30%,rgba(0,0,0,.88) 70%,#000)',
              }}
            />
            <Box
              role="status"
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 32,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  fontWeight: '600',
                  letterSpacing: -0.48,
                  fontSize: 40,
                  lineHeight: 42,
                }}
              >
                Thanks for the nights, Aayush
              </T>
              <T
                style={{
                  marginTop: 12,
                  marginBottom: 28,
                  color: '#D8D8D8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                Your account is deleted. You can make a new one whenever you like.
              </T>
              <Tap
                to="Explore"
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
      </Page>
    );
  }
}
