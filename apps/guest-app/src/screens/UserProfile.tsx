import { default as Svg } from 'react-native-svg';

import { Screen } from '@/screens/Screen';
import {
  Box,
  DrawCircle,
  Grid,
  Icon,
  Img,
  Page,
  ShareSheet,
  T,
  Tap,
  Toast,
  safeTop,
  openLink,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 7 User profile */
export class UserProfile extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    Object.assign(v, this.shareVals('thec1rcle.app/p/arya-3f9k'));
    v.fx0 = v.openShare;
    v.fx1 = () => {
      openLink('https://www.instagram.com/');
      this.toast('Opening Instagram');
    };
    return v;
  }
  override state = {
    sent: false,
    menu: false,
  };
  _rvF() {
    return {
      menu: this.state.menu,
      toggleMenu: () =>
        this.setState({
          menu: !this.state.menu,
        }),
      sent: this.state.sent,
      fresh: !this.state.sent,
      sentA: String(this.state.sent),
      fbg: !this.state.sent ? '#FF6B3F' : '#1F1F1F',
      fc: !this.state.sent ? '#000' : '#fff',
      add: () =>
        this.setState({
          sent: !this.state.sent,
        }),
    };
  }
  override render() {
    const v = this.renderVals();
    const {
      add,
      fbg,
      fc,
      fresh,
      fx0,
      fx1,
      menu,
      sent,
      sentA,
      sharing,
      toastKey,
      toastOn,
      toastT,
      toggleMenu,
    }: Sample = {
      ...this.props,
      ...v,
    };
    return (
      <Page
        scroll
        pinned={
          <>
            {sharing ? (
              <ShareSheet
                share={v}
                title="Share Arya’s profile"
                name="Arya"
                about="On THE C1RCLE"
                img="img/person-arya-large.jpg"
              />
            ) : null}
            {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
          </>
        }
      >
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 560,
            overflow: 'hidden',
          }}
        >
          <Img
            src="img/person-arya-large.jpg"
            at="60% 30%"
            style={{
              position: 'absolute',
              inset: -24,
              width: 438,
              height: 608,
              filter: 'blur(9px) brightness(.42)',
            }}
          />
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.1) 40%,#000 98%)',
            }}
          />
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: safeTop(54),
            alignItems: 'center',
            gap: 8,
            zIndex: 6,
            flexDirection: 'row',
          }}
        >
          <Tap
            label="Back"
            to="Guests"
            back
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(0,0,0,.45)',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <Icon name="back" size={22} />
          </Tap>
          <Box
            style={{
              flex: 1,
            }}
          />
          <Tap
            label="Share profile"
            onPress={fx0}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(0,0,0,.45)',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <Icon name="share" size={22} />
          </Tap>
          <Tap
            label="Report or block"
            onPress={toggleMenu}
            expanded={menu}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(0,0,0,.45)',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <Icon name="more" size={22} />
          </Tap>
        </Box>
        {menu ? (
          <>
            <Tap
              label="Close menu"
              onPress={toggleMenu}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 8,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              style={{
                position: 'absolute',
                right: 16,
                top: 106,
                zIndex: 9,
                minWidth: 200,
                backgroundColor: '#1F1F1F',
                borderRadius: 20,
                overflow: 'hidden',
                boxShadow: '0 0 0 1px rgba(255,255,255,.14),0 18px 50px rgba(0,0,0,.6)',
                transformOrigin: 'calc(100% - 22px) -12px',
                animation: 'menu .22s cubic-bezier(.2,.9,.3,1.1) both',
              }}
            >
              <Tap
                to="Report"
                style={{
                  alignItems: 'center',
                  gap: 12,
                  height: 52,
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                  boxSizing: 'content-box',
                }}
              >
                <Icon name="flag" size={21} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 16,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  Report Arya
                </T>
              </Tap>
              <Tap
                to="Block"
                style={{
                  alignItems: 'center',
                  gap: 12,
                  height: 52,
                  paddingHorizontal: 18,
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                  boxSizing: 'content-box',
                }}
              >
                <Icon name="blocked" size={21} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 16,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  Block Arya
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
        <Box
          style={{
            paddingTop: 142,
            paddingHorizontal: 16,
            alignItems: 'center',
          }}
        >
          <Box
            style={{
              width: 136,
              height: 136,
            }}
          >
            <Img
              src="img/person-arya.jpg"
              label="Arya"
              style={{
                position: 'absolute',
                left: 6,
                top: 6,
                width: 124,
                height: 124,
                borderRadius: '50%',
              }}
            />
            <Svg
              width={136}
              height={136}
              viewBox="0 0 136 136"
              fill="none"
              color="#fff"
              style={{
                position: 'absolute',
                inset: 0,
                transform: [{ rotate: '-90deg' }],
              }}
            >
              <DrawCircle
                cx={68}
                cy={68}
                r={65}
                stroke="#FF4400"
                strokeWidth={3.5}
                strokeLinecap="round"
                length={409}
                ms={900}
              />
            </Svg>
          </Box>
          <T
            heading
            style={{
              marginTop: 16,
              color: '#fff',
              fontSize: 44,
              lineHeight: 46.2,
              fontWeight: '700',
              letterSpacing: -0.7,
            }}
          >
            Arya
          </T>
          <T
            style={{
              marginTop: 6,
              color: '#C8C8C8',
              fontSize: 15,
            }}
          >
            Joined Mar 2026
          </T>
          <Grid
            cols={3}
            style={{
              width: '100%',
              marginTop: 22,
            }}
          >
            <Box>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                23
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Nights out
              </T>
            </Box>
            <Box>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                148
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Friends
              </T>
            </Box>
            <Box>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                9
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Hosts
              </T>
            </Box>
          </Grid>
          <Box
            style={{
              gap: 10,
              width: '100%',
              marginTop: 22,
              flexDirection: 'row',
            }}
          >
            <Tap
              onPress={add}
              on={sentA}
              style={{
                flex: 1,
                height: 56,
                borderRadius: 28,
                background: fbg,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                overflow: 'hidden',
                transition: 'background .35s cubic-bezier(.2,.8,.2,1),color .35s',
                flexDirection: 'row',
              }}
            >
              {fresh ? (
                <Box
                  style={{
                    animation: 'rise3 .3s ease-out',
                    flexShrink: 1,
                  }}
                >
                  <T
                    style={{
                      color: fc,
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Add friend
                  </T>
                </Box>
              ) : null}
              {sent ? (
                <>
                  <Box
                    style={{
                      animation: 'pop3 .5s ease-out',
                    }}
                  >
                    <Icon name="check" size={22} color="#FF4400" />
                  </Box>
                  <Box
                    style={{
                      animation: 'rise3 .3s ease-out',
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: fc,
                        fontSize: 18,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Request sent
                    </T>
                  </Box>
                </>
              ) : null}
            </Tap>
            <Tap
              label="Arya on Instagram"
              onPress={fx1}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#1F1F1F',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="instagram" size={22} />
            </Tap>
          </Box>
          <Box
            style={{
              alignItems: 'center',
              gap: 12,
              marginTop: 18,
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                flexDirection: 'row',
                flexShrink: 1,
              }}
            >
              <Img
                src="img/person-kabir.jpg"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  marginLeft: 0,
                  boxShadow: '0 0 0 2px #0A0604',
                  zIndex: 9,
                }}
              />
              <Img
                src="img/person-tara.jpg"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  marginLeft: -10,
                  boxShadow: '0 0 0 2px #0A0604',
                  zIndex: 8,
                }}
              />
              <Img
                src="img/person-dev.jpg"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  marginLeft: -10,
                  boxShadow: '0 0 0 2px #0A0604',
                  zIndex: 7,
                }}
              />
            </Box>
            <T
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 15,
                lineHeight: 20.3,
              }}
            >
              Friends with Kabir, Tara and Dev
            </T>
          </Box>
          <Tap
            to="Event"
            style={{
              width: '100%',
              alignItems: 'center',
              gap: 16,
              backgroundColor: '#1A1A1A',
              borderRadius: 24,
              padding: 12,
              marginTop: 34,
              boxShadow: '0 0 0 1px rgba(255,255,255,.08),0 0 38px rgba(255,68,0,.34)',
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                width: 96,
                height: 104,
                borderRadius: 14,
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
                  top: 24,
                  transform: 'scaleY(1.12)',
                  transformOrigin: '50% 0',
                  color: '#FFE3DB',
                  fontFamily: 'SixCaps',
                  fontSize: 50,
                  lineHeight: 50,
                  textAlign: 'center',
                  textShadow: '0 0 7px rgba(255,60,60,.8)',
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
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Arya's next event
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#fff',
                  fontSize: 21,
                  lineHeight: 25.2,
                  fontWeight: '600',
                  letterSpacing: -0.21,
                }}
              >
                Red Lamp
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                Sat, 19 Dec at 10 PM
              </T>
              <T
                style={{
                  marginTop: 6,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Get tickets
              </T>
            </Box>
          </Tap>
          <Box
            style={{
              marginTop: 40,
              width: '100%',
            }}
          >
            <Box
              style={{
                paddingLeft: 24,
                paddingBottom: 26,
              }}
            >
              <Box
                quiet
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 6,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: '#FF4400',
                }}
              />
              <Box
                quiet
                style={{
                  position: 'absolute',
                  left: 4,
                  top: 22,
                  bottom: 2,
                  width: 1,
                  backgroundColor: 'rgba(255,255,255,.24)',
                }}
              />
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 20.3,
                  fontWeight: '500',
                }}
              >
                Sunday, 29 November
              </T>
              <Box
                style={{
                  gap: 16,
                  marginTop: 12,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 78,
                    height: 102,
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-eclipse.jpg"
                    label="Eclipse"
                    at="50% 0"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      transform: 'scale(1.05)',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    flex: 1,
                    paddingTop: 4,
                    paddingBottom: 2,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 20,
                      lineHeight: 24,
                      fontWeight: '600',
                      letterSpacing: -0.2,
                    }}
                  >
                    Eclipse
                  </T>
                  <Tap
                    to="Host"
                    style={{
                      alignItems: 'center',
                      minHeight: 44,
                      marginVertical: -10,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#C8C8C8',
                        fontSize: 15,
                        flexShrink: 1,
                      }}
                    >
                      Hosted by THE C1RCLE
                    </T>
                  </Tap>
                  <Box
                    style={{
                      marginTop: 'auto',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 7,
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Icon name="ticketStub" size={19} color="#C8C8C8" />
                      <T
                        style={{
                          color: '#C8C8C8',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        Attended
                      </T>
                    </Box>
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      1 VIP
                    </T>
                  </Box>
                </Box>
              </Box>
            </Box>
            <Box
              style={{
                paddingLeft: 24,
                paddingBottom: 26,
              }}
            >
              <Box
                quiet
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 6,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: '#FF4400',
                }}
              />
              <Box
                quiet
                style={{
                  position: 'absolute',
                  left: 4,
                  top: 22,
                  bottom: 2,
                  width: 1,
                  backgroundColor: 'rgba(255,255,255,.24)',
                }}
              />
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 20.3,
                  fontWeight: '500',
                }}
              >
                Saturday, 14 November
              </T>
              <Box
                style={{
                  gap: 16,
                  marginTop: 12,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 78,
                    height: 102,
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-red-room.jpg"
                    label="Red Room"
                    at="50% 0"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      transform: 'scale(1.05)',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    flex: 1,
                    paddingTop: 4,
                    paddingBottom: 2,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 20,
                      lineHeight: 24,
                      fontWeight: '600',
                      letterSpacing: -0.2,
                    }}
                  >
                    Red Room
                  </T>
                  <Tap
                    to="Host"
                    style={{
                      alignItems: 'center',
                      minHeight: 44,
                      marginVertical: -10,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#C8C8C8',
                        fontSize: 15,
                        flexShrink: 1,
                      }}
                    >
                      Hosted by THE C1RCLE
                    </T>
                  </Tap>
                  <Box
                    style={{
                      marginTop: 'auto',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 7,
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Icon name="ticketStub" size={19} color="#C8C8C8" />
                      <T
                        style={{
                          color: '#C8C8C8',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        Attended
                      </T>
                    </Box>
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      1 General
                    </T>
                  </Box>
                </Box>
              </Box>
            </Box>
            <Box
              style={{
                paddingLeft: 24,
                paddingBottom: 0,
              }}
            >
              <Box
                quiet
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 6,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: '#FF4400',
                }}
              />
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 20.3,
                  fontWeight: '500',
                }}
              >
                Saturday, 31 October
              </T>
              <Box
                style={{
                  gap: 16,
                  marginTop: 12,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 78,
                    height: 102,
                    borderRadius: 12,
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-neon-district.jpg"
                    label="Neon District"
                    at="50% 0"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      transform: 'scale(1.05)',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    flex: 1,
                    paddingTop: 4,
                    paddingBottom: 2,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 20,
                      lineHeight: 24,
                      fontWeight: '600',
                      letterSpacing: -0.2,
                    }}
                  >
                    Neon District
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#C8C8C8',
                      fontSize: 15,
                    }}
                  >
                    Hosted by District Club
                  </T>
                  <Box
                    style={{
                      marginTop: 'auto',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 7,
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Icon name="ticketStub" size={19} color="#C8C8C8" />
                      <T
                        style={{
                          color: '#C8C8C8',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        Attended
                      </T>
                    </Box>
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      1 General
                    </T>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Page>
    );
  }
}
