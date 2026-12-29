import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 31 Privacy and safety */
export class Privacy extends Screen {
  override state: Sample = {
    who: 'Friends',
    phone: true,
    insta: true,
  };
  renderVals() {
    const sw = (k: Sample) => ({
      on: !!this.state[k],
      bg: this.state[k] ? '#FF4400' : '#4A4A4A',
      x: this.state[k] ? '22px' : '0px',
      go: () =>
        this.setState({
          [k]: !this.state[k],
        }),
    });
    const w = this.state.who;
    const seen = (on: Sample) => ({
      on,
      off: !on,
      w: on ? '38px' : '0px',
      o: on ? 1 : 0,
      s: on ? 1 : 0.4,
      c: on ? '#FF6A33' : '#B0B0B0',
      t: on ? "You're there" : "You're hidden",
    });
    return {
      phone: sw('phone'),
      insta: sw('insta'),
      a: seen(w !== 'No one'),
      b: seen(w === 'Everyone'),
      who: ['Friends', 'Everyone', 'No one'].map((n) => ({
        n,
        on: n === w,
        bg: n === w ? '#fff' : 'transparent',
        c: n === w ? '#000' : '#fff',
        go: () =>
          this.setState({
            who: n,
          }),
      })),
    };
  }
  override render() {
    const { a, b, insta, phone, who } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page scroll>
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
            Privacy and safety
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
            paddingTop: 28,
            paddingHorizontal: 16,
            paddingBottom: 44,
            gap: 36,
          }}
        >
          <Box>
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Who's going
            </T>
            <T
              style={{
                marginTop: 6,
                color: '#B0B0B0',
                fontSize: 15,
                lineHeight: 21,
              }}
            >
              Pick who sees your photo when you're going to something.
            </T>
            <Grid
              label="Who sees you"
              cols={3}
              style={{
                marginTop: 16,
                backgroundColor: '#1F1F1F',
                borderRadius: 26,
                padding: 3,
              }}
            >
              {who.map((k: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={k.go}
                  on={k.on}
                  style={{
                    height: 46,
                    borderRadius: 23,
                    background: k.bg,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: k.c,
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.06,
                    }}
                  >
                    {k.n}
                  </T>
                </Tap>
              ))}
            </Grid>
            <Grid
              cols={2}
              gap={10}
              style={{
                marginTop: 10,
              }}
            >
              <Box
                style={{
                  backgroundColor: '#141414',
                  borderRadius: 22,
                  paddingVertical: 16,
                  paddingHorizontal: 14,
                  boxSizing: 'content-box',
                }}
              >
                <T
                  style={{
                    color: '#B0B0B0',
                    fontSize: 15,
                  }}
                >
                  Your friends see
                </T>
                <Box
                  quiet
                  style={{
                    marginTop: 14,
                    marginBottom: 12,
                    height: 50,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: a.w,
                      opacity: a.o,
                      transform: `scale(${a.s})`,
                      transition:
                        'width .34s cubic-bezier(.3,.9,.3,1),opacity .2s,transform .34s cubic-bezier(.3,1.3,.5,1)',
                    }}
                  >
                    <Box
                      style={{
                        width: 50,
                        height: 50,
                        borderRadius: '50%',
                        padding: 3,
                        borderWidth: 2,
                        borderColor: '#FF4400',
                        backgroundColor: '#141414',
                      }}
                    >
                      <Img
                        src="img/person-aayush.jpg"
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                  </Box>
                  <Img
                    src="img/person-kabir.jpg"
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      marginLeft: 0,
                      boxShadow: '0 0 0 3px #141414',
                    }}
                  />
                  <Img
                    src="img/person-tara.jpg"
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      marginLeft: -12,
                      boxShadow: '0 0 0 3px #141414',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 7,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    {a.on ? <Icon name="check" size={18} color={a.c} weight={2.6} /> : null}
                    {a.off ? <Icon name="hide" size={18} color={a.c} weight={2} /> : null}
                  </Box>
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    {a.t}
                  </T>
                </Box>
              </Box>
              <Box
                style={{
                  backgroundColor: '#141414',
                  borderRadius: 22,
                  paddingVertical: 16,
                  paddingHorizontal: 14,
                  boxSizing: 'content-box',
                }}
              >
                <T
                  style={{
                    color: '#B0B0B0',
                    fontSize: 15,
                  }}
                >
                  Everyone else sees
                </T>
                <Box
                  quiet
                  style={{
                    marginTop: 14,
                    marginBottom: 12,
                    height: 50,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: b.w,
                      opacity: b.o,
                      transform: `scale(${b.s})`,
                      transition:
                        'width .34s cubic-bezier(.3,.9,.3,1),opacity .2s,transform .34s cubic-bezier(.3,1.3,.5,1)',
                    }}
                  >
                    <Box
                      style={{
                        width: 50,
                        height: 50,
                        borderRadius: '50%',
                        padding: 3,
                        borderWidth: 2,
                        borderColor: '#FF4400',
                        backgroundColor: '#141414',
                      }}
                    >
                      <Img
                        src="img/person-aayush.jpg"
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                  </Box>
                  <Img
                    src="img/person-arya.jpg"
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      marginLeft: 0,
                      boxShadow: '0 0 0 3px #141414',
                    }}
                  />
                  <Img
                    src="img/person-neil.jpg"
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      marginLeft: -12,
                      boxShadow: '0 0 0 3px #141414',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 7,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    {b.on ? <Icon name="check" size={18} color={b.c} weight={2.6} /> : null}
                    {b.off ? <Icon name="hide" size={18} color={b.c} weight={2} /> : null}
                  </Box>
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    {b.t}
                  </T>
                </Box>
              </Box>
            </Grid>
            <T
              style={{
                marginTop: 14,
                color: '#B0B0B0',
                fontSize: 15,
                lineHeight: 21,
              }}
            >
              Hosts still see the names on their tickets and guestlists.
            </T>
          </Box>
          <Box>
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Finding you
            </T>
            <Box
              style={{
                marginTop: 6,
              }}
            >
              <Tap
                onPress={phone.go}
                on={phone.on}
                role="switch"
                style={{
                  width: '100%',
                  paddingVertical: 14,
                  alignItems: 'center',
                  gap: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    By phone number
                  </T>
                  <T
                    style={{
                      marginTop: 3,
                      color: '#B0B0B0',
                      textAlign: 'left',
                      fontSize: 15,
                      lineHeight: 21,
                    }}
                  >
                    People who have your number saved can find you.
                  </T>
                </Box>
                <Box
                  quiet
                  style={{
                    width: 54,
                    height: 32,
                    borderRadius: 16,
                    background: phone.bg,
                    transition: 'background .22s',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      left: 3,
                      top: 3,
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      transform: `translateX(${phone.x})`,
                      transition: 'transform .26s cubic-bezier(.3,1.4,.5,1)',
                    }}
                  />
                </Box>
              </Tap>
              <Tap
                onPress={insta.go}
                on={insta.on}
                role="switch"
                style={{
                  width: '100%',
                  paddingVertical: 14,
                  alignItems: 'center',
                  gap: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    Instagram on my profile
                  </T>
                  <T
                    style={{
                      marginTop: 3,
                      color: '#B0B0B0',
                      textAlign: 'left',
                      fontSize: 15,
                      lineHeight: 21,
                    }}
                  >
                    Hosts still get your Instagram when you ask for a guestlist spot.
                  </T>
                </Box>
                <Box
                  quiet
                  style={{
                    width: 54,
                    height: 32,
                    borderRadius: 16,
                    background: insta.bg,
                    transition: 'background .22s',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      left: 3,
                      top: 3,
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      transform: `translateX(${insta.x})`,
                      transition: 'transform .26s cubic-bezier(.3,1.4,.5,1)',
                    }}
                  />
                </Box>
              </Tap>
              <Tap
                to="ContactSync"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingVertical: 8,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Icon name="people" size={22} />
                <T
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Find friends from contacts
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#B0B0B0',
                    textAlign: 'right',
                    fontSize: 15,
                  }}
                >
                  Off
                </T>
                <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
              </Tap>
            </Box>
          </Box>
          <Box>
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Staying safe
            </T>
            <Box
              style={{
                marginTop: 6,
              }}
            >
              <Tap
                to="Blocked"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingVertical: 8,
                  alignItems: 'center',
                  gap: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                }}
              >
                <Icon name="blocked" size={22} />
                <T
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Blocked people
                </T>
                <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
              </Tap>
              <Tap
                to="Policies"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingVertical: 8,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Icon name="page" size={22} />
                <T
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Community guidelines
                </T>
                <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
              </Tap>
            </Box>
          </Box>
        </Box>
      </Page>
    );
  }
}
