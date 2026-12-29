import { demo } from '@/data/demo';
import { claimKabirs } from '@/data/gifts';
import { Screen } from '@/screens/Screen';
import { Box, Dash, Icon, Img, Page, T, Tap, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 23 Notifications */
export class Notifications extends Screen {
  override state = {
    tab: 'All',
    read: false,
    pass: demo.get('claimed:laser') ? 'claimed' : 'offer',
    req: 'ask',
  };
  renderVals() {
    const { tab, read, pass, req } = this.state;
    const v: Sample = {};
    v.tabs = ['All', 'Tickets', 'Friends', 'Hosts'].map((n) => ({
      n,
      on: tab === n,
      bg: tab === n ? '#FF6B3F' : 'rgba(255,255,255,.12)',
      c: tab === n ? '#000' : '#fff',
      go: () =>
        this.setState({
          tab: n,
        }),
    }));
    ['Tickets', 'Friends', 'Hosts'].forEach((n) => {
      v['s_' + n] = tab === 'All' || tab === n;
    });
    v.secNeeds = tab !== 'Hosts';
    v.secToday = tab === 'All' || tab === 'Tickets' || tab === 'Hosts';
    v.secWeek = true;
    v.secEarlier = true;
    v.unread = !read;
    v.readAll = () =>
      this.setState({
        read: true,
      });
    v.new_meher = !read && req === 'ask';
    v.new_lampday = !read;
    v.new_artist = !read;
    ['offer', 'claimed', 'declined'].forEach((s) => {
      v[s] = pass === s;
    });
    v.claim = () => {
      claimKabirs();
      this.setState({
        pass: 'claimed',
      });
    };
    v.decline = () =>
      this.setState({
        pass: 'declined',
      });
    v.undo = () =>
      this.setState({
        pass: 'offer',
      });
    ['ask', 'friend', 'later'].forEach((s) => {
      v[s] = req === s;
    });
    v.accept = () =>
      this.setState({
        req: 'friend',
      });
    v.ignore = () =>
      this.setState({
        req: 'later',
      });
    v.any = !this.props.empty;
    v.none = !!this.props.empty;
    return v;
  }
  override render() {
    const {
      accept,
      any,
      ask,
      claim,
      claimed,
      decline,
      declined,
      friend,
      ignore,
      later,
      new_artist,
      new_lampday,
      new_meher,
      none,
      offer,
      readAll,
      s_Friends,
      s_Hosts,
      s_Tickets,
      secEarlier,
      secNeeds,
      secToday,
      secWeek,
      tabs,
      undo,
      unread,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page scroll>
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
            minHeight: 50,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
            boxSizing: 'content-box',
          }}
        >
          <Tap
            label="Back to Explore"
            to="Explore"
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
            Notifications
          </T>
          <Box
            quiet
            style={{
              width: 44,
            }}
          />
        </Box>
        {any ? (
          <>
            <Box
              style={{
                gap: 8,
                paddingTop: 18,
                paddingHorizontal: 16,
                flexDirection: 'row',
              }}
            >
              {tabs.map((k: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={k.go}
                  on={k.on}
                  style={{
                    height: 44,
                    paddingHorizontal: 17,
                    borderRadius: 22,
                    background: k.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      color: k.c,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {k.n}
                  </T>
                </Tap>
              ))}
            </Box>
            <Box
              style={{
                paddingTop: 14,
                paddingHorizontal: 16,
                paddingBottom: 44,
                gap: 18,
              }}
            >
              {secNeeds ? (
                <Box
                  style={{
                    animation: 'rise2 .5s cubic-bezier(.2,.8,.2,1) 0ms backwards',
                  }}
                >
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      heading
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        lineHeight: 18,
                        fontWeight: '600',
                        letterSpacing: 0.15,
                      }}
                    >
                      Needs you
                    </T>
                    {unread ? (
                      <Tap
                        onPress={readAll}
                        style={{
                          height: 44,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <T
                          style={{
                            color: '#FF6A33',
                            fontSize: 15,
                            fontWeight: '600',
                          }}
                        >
                          Mark all read
                        </T>
                      </Tap>
                    ) : null}
                  </Box>
                  {s_Tickets ? (
                    <Box
                      label="Pass from Kabir"
                      style={{
                        marginTop: 6,
                        filter: 'drop-shadow(0 14px 34px rgba(0,201,75,.22))',
                      }}
                    >
                      <Box
                        notch={[11, 148]}
                        style={{
                          backgroundColor: '#fff',
                          borderRadius: 24,
                          overflow: 'hidden',
                        }}
                      >
                        <Tap
                          label="See the Laser Church pass from Kabir"
                          to="ClaimPass"
                          style={{
                            height: 148,
                            padding: 14,
                            gap: 15,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            measure
                            style={{
                              width: 90,
                              height: 120,
                              borderRadius: 14,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                            }}
                          >
                            <Img
                              src="img/poster-laser-church.jpg"
                              at="50% 60%"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 18,
                                color: '#C9FFD3',
                                textAlign: 'center',
                                fontFamily: 'Jacquard24',
                                fontSize: 27,
                                lineHeight: 20,
                                textShadow: '0 0 22px #00C94B',
                              }}
                            >
                              Laser
                              {'\n'}
                              Church
                            </T>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <Box
                              style={{
                                alignItems: 'center',
                                gap: 8,
                                flexDirection: 'row',
                              }}
                            >
                              <Img
                                src="img/person-kabir.jpg"
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: '50%',
                                }}
                              />
                              <T
                                style={{
                                  color: 'inherit',
                                  fontSize: 15,
                                  fontWeight: '500',
                                  flexShrink: 1,
                                }}
                              >
                                Kabir sent you a pass
                              </T>
                            </Box>
                            <T
                              lines={1}
                              style={{
                                marginTop: 11,
                                color: 'inherit',
                                fontSize: 25,
                                lineHeight: 27.5,
                                fontWeight: '600',
                                letterSpacing: -0.35,
                              }}
                            >
                              Laser Church
                            </T>
                            <T
                              style={{
                                marginTop: 4,
                                color: '#4A4A4A',
                                fontSize: 15,
                                lineHeight: 21,
                              }}
                            >
                              Fri, 18 Dec at 10 PM
                              {'\n'}
                              Bunker X, General entry
                            </T>
                          </Box>
                        </Tap>
                        <Box
                          quiet
                          style={{
                            marginHorizontal: 18,
                          }}
                        >
                          <Dash edge="top" width={2} color="#B9B9B9" />
                        </Box>
                        <Box
                          style={{
                            paddingTop: 13,
                            paddingHorizontal: 14,
                            paddingBottom: 14,
                            height: 79,
                          }}
                        >
                          {offer ? (
                            <Box
                              style={{
                                gap: 8,
                                flexDirection: 'row',
                              }}
                            >
                              <Tap
                                onPress={claim}
                                style={{
                                  flex: 1,
                                  height: 52,
                                  borderRadius: 26,
                                  backgroundColor: '#FF6B3F',
                                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}
                              >
                                <T
                                  style={{
                                    color: '#fff',
                                    fontSize: 17,
                                    fontWeight: '600',
                                    letterSpacing: -0.14,
                                  }}
                                >
                                  Claim pass
                                </T>
                              </Tap>
                              <Tap
                                onPress={decline}
                                style={{
                                  height: 52,
                                  paddingHorizontal: 22,
                                  borderRadius: 26,
                                  backgroundColor: '#EDEDED',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}
                              >
                                <T
                                  style={{
                                    color: '#000',
                                    fontSize: 17,
                                    fontWeight: '600',
                                    letterSpacing: -0.14,
                                  }}
                                >
                                  Decline
                                </T>
                              </Tap>
                            </Box>
                          ) : null}
                          {claimed ? (
                            <Box
                              style={{
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                height: 52,
                                paddingLeft: 4,
                                flexDirection: 'row',
                                boxSizing: 'content-box',
                              }}
                            >
                              <Box
                                role="status"
                                style={{
                                  alignItems: 'center',
                                  gap: 9,
                                  flexDirection: 'row',
                                  flexShrink: 1,
                                }}
                              >
                                <Box
                                  style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: '50%',
                                    backgroundColor: '#FF4400',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    animation: 'pop3 .5s ease-out',
                                    flexDirection: 'row',
                                  }}
                                >
                                  <Icon name="check" size={16} color="#000" weight={2.8} />
                                </Box>
                                <T
                                  style={{
                                    color: '#000',
                                    fontSize: 17,
                                    fontWeight: '600',
                                    letterSpacing: -0.14,
                                    flexShrink: 1,
                                  }}
                                >
                                  It’s yours
                                </T>
                              </Box>
                              <Tap
                                to="Tickets"
                                style={{
                                  alignItems: 'center',
                                  height: 52,
                                  paddingHorizontal: 22,
                                  borderRadius: 26,
                                  backgroundColor: '#000',
                                  flexDirection: 'row',
                                  boxSizing: 'content-box',
                                  flexShrink: 1,
                                }}
                              >
                                <T
                                  style={{
                                    color: '#fff',
                                    fontSize: 16,
                                    fontWeight: '600',
                                    flexShrink: 1,
                                  }}
                                >
                                  See tickets
                                </T>
                              </Tap>
                            </Box>
                          ) : null}
                          {declined ? (
                            <Box
                              style={{
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                height: 52,
                                paddingLeft: 4,
                                flexDirection: 'row',
                                boxSizing: 'content-box',
                              }}
                            >
                              <T
                                style={{
                                  flexShrink: 1,
                                  color: '#000',
                                  fontSize: 16,
                                  fontWeight: '600',
                                  letterSpacing: -0.13,
                                }}
                              >
                                Sent back to Kabir
                              </T>
                              <Tap
                                onPress={undo}
                                style={{
                                  height: 52,
                                  paddingHorizontal: 22,
                                  borderRadius: 26,
                                  backgroundColor: '#EDEDED',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}
                              >
                                <T
                                  style={{
                                    color: '#000',
                                    fontSize: 16,
                                    fontWeight: '600',
                                  }}
                                >
                                  Undo
                                </T>
                              </Tap>
                            </Box>
                          ) : null}
                        </Box>
                      </Box>
                    </Box>
                  ) : null}
                  <Box
                    style={{
                      marginTop: 2,
                    }}
                  >
                    {s_Friends ? (
                      <Box>
                        <Box
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              alignSelf: 'flex-start',
                              flexDirection: 'row',
                            }}
                          >
                            <Img
                              src="img/person-riya.jpg"
                              style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                              }}
                            />
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Meher
                              </T>{' '}
                              wants to be friends. You have 6 friends in common.
                            </T>
                            <Box
                              style={{
                                marginTop: 3,
                                flexDirection: 'row',
                                alignItems: 'center',
                                alignSelf: 'flex-start',
                              }}
                            >
                              <T
                                style={{
                                  color: '#A8A8A8',
                                  fontSize: 14,
                                }}
                              >
                                1 hour ago
                              </T>
                              {new_meher ? (
                                <Box
                                  label="Unread"
                                  role="img"
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    backgroundColor: '#FF4400',
                                    marginLeft: 7,
                                  }}
                                />
                              ) : null}
                            </Box>
                            <Box
                              style={{
                                marginTop: 11,
                              }}
                            >
                              {ask ? (
                                <Box
                                  style={{
                                    gap: 8,
                                    flexDirection: 'row',
                                  }}
                                >
                                  <Tap
                                    onPress={accept}
                                    style={{
                                      height: 44,
                                      borderRadius: 22,
                                      paddingHorizontal: 20,
                                      backgroundColor: '#fff',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                    }}
                                  >
                                    <T
                                      style={{
                                        color: '#000',
                                        fontSize: 15,
                                        fontWeight: '600',
                                      }}
                                    >
                                      Accept
                                    </T>
                                  </Tap>
                                  <Tap
                                    onPress={ignore}
                                    style={{
                                      height: 44,
                                      borderRadius: 22,
                                      paddingHorizontal: 20,
                                      backgroundColor: 'rgba(255,255,255,.12)',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                    }}
                                  >
                                    <T
                                      style={{
                                        color: '#fff',
                                        fontSize: 15,
                                        fontWeight: '600',
                                      }}
                                    >
                                      Not now
                                    </T>
                                  </Tap>
                                </Box>
                              ) : null}
                              {friend ? (
                                <Box
                                  role="status"
                                  style={{
                                    alignItems: 'center',
                                    gap: 8,
                                    height: 44,
                                    flexDirection: 'row',
                                  }}
                                >
                                  <Box
                                    style={{
                                      animation: 'pop3 .5s ease-out',
                                    }}
                                  >
                                    <Icon name="check" size={20} color="#FF4400" weight={2.6} />
                                  </Box>
                                  <T
                                    style={{
                                      color: '#fff',
                                      fontSize: 15,
                                      fontWeight: '600',
                                      flexShrink: 1,
                                    }}
                                  >
                                    You and Meher are friends
                                  </T>
                                </Box>
                              ) : null}
                              {later ? (
                                <Box
                                  role="status"
                                  style={{
                                    alignItems: 'center',
                                    height: 44,
                                    flexDirection: 'row',
                                  }}
                                >
                                  <T
                                    style={{
                                      color: '#C8C8C8',
                                      fontSize: 15,
                                      fontWeight: '600',
                                      flexShrink: 1,
                                    }}
                                  >
                                    Hidden. Meher won’t be told.
                                  </T>
                                </Box>
                              ) : null}
                            </Box>
                          </Box>
                        </Box>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              ) : null}
              {secToday ? (
                <Box
                  style={{
                    animation: 'rise2 .5s cubic-bezier(.2,.8,.2,1) 60ms backwards',
                  }}
                >
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      heading
                      style={{
                        flexShrink: 1,
                        color: '#A8A8A8',
                        fontSize: 15,
                        lineHeight: 18,
                        fontWeight: '600',
                        letterSpacing: 0.15,
                      }}
                    >
                      Today
                    </T>
                  </Box>
                  <Box
                    style={{
                      marginTop: 2,
                    }}
                  >
                    {s_Hosts ? (
                      <Box>
                        <Tap
                          to="61A"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              height: 56,
                            }}
                          >
                            <Img
                              src="img/artist-1.jpg"
                              at="50% 30%"
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                              }}
                            />
                            <Box
                              quiet
                              style={{
                                position: 'absolute',
                                right: -3,
                                bottom: -3,
                                width: 26,
                                height: 26,
                                borderRadius: '50%',
                                backgroundColor: '#FF4400',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 0 0 3px #000',
                                flexDirection: 'row',
                              }}
                            >
                              <Icon name="bell" size={14} color="#000" weight={2.4} />
                            </Box>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Ishaan V
                              </T>{' '}
                              announced a night:{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Disco Inferno
                              </T>
                              , Thu 31 Dec at Glasshouse.
                            </T>
                            <Box
                              style={{
                                marginTop: 3,
                                flexDirection: 'row',
                                alignItems: 'center',
                                alignSelf: 'flex-start',
                              }}
                            >
                              <T
                                style={{
                                  color: '#A8A8A8',
                                  fontSize: 14,
                                }}
                              >
                                1 hour ago
                              </T>
                              {new_artist ? (
                                <Box
                                  label="Unread"
                                  role="img"
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    backgroundColor: '#FF4400',
                                    marginLeft: 7,
                                  }}
                                />
                              ) : null}
                            </Box>
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                    {s_Tickets ? (
                      <Box>
                        <Tap
                          to="Pass"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                width: 52,
                                height: 68,
                                borderRadius: 11,
                                overflow: 'hidden',
                                backgroundColor: '#111',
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
                                  transform: 'scaleY(1.12)',
                                  transformOrigin: '50% 0',
                                  top: 18.2,
                                  color: '#FFE3DB',
                                  textAlign: 'center',
                                  fontFamily: 'SixCaps',
                                  fontSize: 24.44,
                                  lineHeight: 24.4,
                                  textShadow: '0 0 7px rgba(255,60,60,.8)',
                                }}
                              >
                                RED LAMP
                              </T>
                            </Box>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Red Lamp
                              </T>{' '}
                              is this Saturday. Doors open at 10 PM.
                            </T>
                            <Box
                              style={{
                                marginTop: 3,
                                flexDirection: 'row',
                                alignItems: 'center',
                                alignSelf: 'flex-start',
                              }}
                            >
                              <T
                                style={{
                                  color: '#A8A8A8',
                                  fontSize: 14,
                                }}
                              >
                                3 hours ago
                              </T>
                              {new_lampday ? (
                                <Box
                                  label="Unread"
                                  role="img"
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    backgroundColor: '#FF4400',
                                    marginLeft: 7,
                                  }}
                                />
                              ) : null}
                            </Box>
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              ) : null}
              {secWeek ? (
                <Box
                  style={{
                    animation: 'rise2 .5s cubic-bezier(.2,.8,.2,1) 120ms backwards',
                  }}
                >
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      heading
                      style={{
                        flexShrink: 1,
                        color: '#A8A8A8',
                        fontSize: 15,
                        lineHeight: 18,
                        fontWeight: '600',
                        letterSpacing: 0.15,
                      }}
                    >
                      This week
                    </T>
                  </Box>
                  <Box
                    style={{
                      marginTop: 2,
                    }}
                  >
                    {s_Hosts ? (
                      <Box>
                        <Tap
                          to="Host"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Img
                              src="img/crowd.jpg"
                              at="44% 22%"
                              style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                              }}
                            />
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                THE C1RCLE
                              </T>{' '}
                              announced{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                No Signal
                              </T>{' '}
                              for Sun, 20 Dec.
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              Yesterday
                            </T>
                          </Box>
                          <Box
                            measure
                            style={{
                              width: 52,
                              height: 68,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                            }}
                          >
                            <Img
                              src="img/poster-no-signal.jpg"
                              at="50% 0"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                    {s_Friends ? (
                      <Box>
                        <Tap
                          to="Guests"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                              }}
                            >
                              <Img
                                src="img/person-tara.jpg"
                                style={{
                                  width: 38,
                                  height: 38,
                                  borderRadius: '50%',
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                }}
                              />
                              <Img
                                src="img/person-dev.jpg"
                                style={{
                                  width: 38,
                                  height: 38,
                                  borderRadius: '50%',
                                  position: 'absolute',
                                  right: 0,
                                  bottom: 0,
                                  boxShadow: '0 0 0 3px #000',
                                }}
                              />
                            </Box>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Tara
                              </T>{' '}
                              and{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Dev
                              </T>{' '}
                              are going to{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Red Lamp
                              </T>
                              .
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              Saturday
                            </T>
                          </Box>
                          <Box
                            measure
                            style={{
                              width: 52,
                              height: 68,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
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
                                transform: 'scaleY(1.12)',
                                transformOrigin: '50% 0',
                                top: 18.2,
                                color: '#FFE3DB',
                                textAlign: 'center',
                                fontFamily: 'SixCaps',
                                fontSize: 24.44,
                                lineHeight: 24.4,
                                textShadow: '0 0 7px rgba(255,60,60,.8)',
                              }}
                            >
                              RED LAMP
                            </T>
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                    {s_Tickets ? (
                      <Box>
                        <Tap
                          to="Tickets"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                width: 52,
                                height: 68,
                                borderRadius: 11,
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src="img/poster-gold-rush.jpg"
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  width: '100%',
                                  height: '100%',
                                }}
                              />
                              <T
                                quiet
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  right: 0,
                                  top: 20.8,
                                  color: '#FFE39A',
                                  textAlign: 'center',
                                  fontFamily: 'GravitasOne',
                                  fontSize: 13,
                                  lineHeight: 12,
                                }}
                              >
                                Gold
                                {'\n'}
                                Rush
                              </T>
                            </Box>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              Kila Hall has your guestlist request for{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Gold Rush
                              </T>
                              . Expect an answer by Friday.
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              Friday
                            </T>
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              ) : null}
              {secEarlier ? (
                <Box
                  style={{
                    animation: 'rise2 .5s cubic-bezier(.2,.8,.2,1) 180ms backwards',
                  }}
                >
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      heading
                      style={{
                        flexShrink: 1,
                        color: '#A8A8A8',
                        fontSize: 15,
                        lineHeight: 18,
                        fontWeight: '600',
                        letterSpacing: 0.15,
                      }}
                    >
                      Earlier
                    </T>
                  </Box>
                  <Box
                    style={{
                      marginTop: 2,
                    }}
                  >
                    {s_Tickets ? (
                      <Box>
                        <Box
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                                backgroundColor: '#1F1F1F',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexDirection: 'row',
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 22,
                                  fontWeight: '600',
                                }}
                              >
                                ₹
                              </T>
                            </Box>
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                ₹699
                              </T>{' '}
                              is back in your UPI account for{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Midnight Club
                              </T>
                              .
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              2 December
                            </T>
                          </Box>
                        </Box>
                      </Box>
                    ) : null}
                    {s_Hosts ? (
                      <Box>
                        <Tap
                          to="VenueBasement"
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Img
                              src="img/poster-night-school.jpg"
                              at="50% 40%"
                              style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                              }}
                            />
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                The Basement
                              </T>{' '}
                              added{' '}
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                House of Afro
                              </T>{' '}
                              on Fri, 25 Dec.
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              25 November
                            </T>
                          </Box>
                          <Box
                            measure
                            style={{
                              width: 52,
                              height: 68,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                            }}
                          >
                            <Img
                              src="img/poster-house-of-afro.jpg"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                          </Box>
                        </Tap>
                      </Box>
                    ) : null}
                    {s_Friends ? (
                      <Box>
                        <Box
                          style={{
                            alignItems: 'center',
                            gap: 13,
                            paddingVertical: 11,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 56,
                              justifyContent: 'center',
                              flexDirection: 'row',
                            }}
                          >
                            <Img
                              src="img/person-neil.jpg"
                              style={{
                                width: 52,
                                height: 52,
                                borderRadius: '50%',
                              }}
                            />
                          </Box>
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#D0D0D0',
                                fontSize: 16,
                                lineHeight: 21.6,
                              }}
                            >
                              <T
                                style={{
                                  fontWeight: '600',
                                  color: '#fff',
                                }}
                              >
                                Neil
                              </T>{' '}
                              accepted your friend request.
                            </T>
                            <T
                              style={{
                                marginTop: 3,
                                color: '#A8A8A8',
                                fontSize: 14,
                              }}
                            >
                              28 November
                            </T>
                          </Box>
                        </Box>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              ) : null}
            </Box>
          </>
        ) : null}
        {none ? (
          <Box
            style={{
              paddingTop: 70,
            }}
          >
            <EmptyState
              kind="notifs"
              head="No notifications"
              text="Reminders, passes from friends and guestlist updates will appear here."
              cta="Browse events"
              href="Explore"
            />
          </Box>
        ) : null}
      </Page>
    );
  }
}
