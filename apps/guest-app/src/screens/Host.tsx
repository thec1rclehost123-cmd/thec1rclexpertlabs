import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, ShareSheet, T, Tap, Toast, safeTop, openLink } from '@/ui';

import type { Sample } from '@/data/demo';

/** 10 Host profile */
export class Host extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    Object.assign(v, this.shareVals('thec1rcle.app/h/the-c1rcle'));
    v.fx0 = v.openShare;
    v.fx1 = () => this.toast('Messages to hosts are coming soon');
    v.fx2 = () => {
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
      sent: demo.following('circle'),
      fresh: !demo.following('circle'),
      add: () => {
        const sent = !demo.following('circle');
        demo.follow('circle', sent);
        this.setState({
          sent,
        });
      },
    };
  }
  override render() {
    const v = this.renderVals();
    const {
      add,
      fresh,
      fx0,
      fx1,
      fx2,
      menu,
      sent,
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
                title="Share THE C1RCLE"
                name="THE C1RCLE"
                about="Host · Pune"
                img="img/crowd.jpg"
              />
            ) : null}
            {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
          </>
        }
      >
        <Box
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 466,
            overflow: 'hidden',
          }}
        >
          <Img
            src="img/crowd.jpg"
            at="50% 0"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              animation: 'settle 1.1s cubic-bezier(.2,.8,.2,1) both',
            }}
          />
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg,rgba(0,0,0,.4),rgba(0,0,0,0) 26%,rgba(0,0,0,0) 40%,rgba(0,0,0,.76) 78%,#000)',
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
            to="Event"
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
            label="Share"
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
            label="More options"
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
                to="35B"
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
                  Report THE C1RCLE
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
        <Box
          style={{
            paddingHorizontal: 16,
          }}
        >
          <Box
            style={{
              height: 440,
              justifyContent: 'flex-end',
            }}
          >
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 56,
                lineHeight: 56,
                fontWeight: '600',
                letterSpacing: -1.01,
              }}
            >
              THE C1RCLE
            </T>
            <T
              style={{
                marginTop: 9,
                color: '#fff',
                fontSize: 16,
                lineHeight: 22.4,
              }}
            >
              Late rooms and loud systems across Pune.
            </T>
          </Box>
          <Box
            style={{
              gap: 30,
              marginTop: 20,
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                flexShrink: 1,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                64
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Nights
              </T>
            </Box>
            <Box
              style={{
                flexShrink: 1,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                18.2K
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Followers
              </T>
            </Box>
            <Box
              style={{
                flexShrink: 1,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                11
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Venues
              </T>
            </Box>
          </Box>
          <Box
            style={{
              gap: 10,
              marginTop: 20,
              flexDirection: 'row',
            }}
          >
            {fresh ? (
              <Tap
                onPress={add}
                style={{
                  flex: 1,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#FF6B3F',
                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  justifyContent: 'center',
                  alignItems: 'center',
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
                  Follow
                </T>
              </Tap>
            ) : null}
            {sent ? (
              <Tap
                onPress={add}
                style={{
                  flex: 1,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#1F1F1F',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    animation: 'pop .28s ease-out',
                  }}
                >
                  <Icon name="check" size={22} color="#FF4400" />
                </Box>
                <T
                  style={{
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                    flexShrink: 1,
                  }}
                >
                  Following
                </T>
              </Tap>
            ) : null}
            <Tap
              label="Message THE C1RCLE"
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
              <Icon name="message" size={22} />
            </Tap>
            <Tap
              label="THE C1RCLE on Instagram"
              onPress={fx2}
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
                  boxShadow: '0 0 0 2px #000',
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
                  boxShadow: '0 0 0 2px #000',
                  zIndex: 8,
                }}
              />
              <Img
                src="img/person-arya.jpg"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  marginLeft: -10,
                  boxShadow: '0 0 0 2px #000',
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
              Kabir, Tara and 12 more friends follow
            </T>
          </Box>
          <T
            heading
            style={{
              marginTop: 38,
              color: '#fff',
              fontSize: 24,
              lineHeight: 27.6,
              fontWeight: '600',
              letterSpacing: -0.29,
            }}
          >
            Next night
          </T>
          <Tap
            to="Event"
            style={{
              alignItems: 'center',
              gap: 16,
              backgroundColor: '#1A1A1A',
              borderRadius: 24,
              padding: 12,
              marginTop: 14,
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                width: 84,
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
                  top: 26,
                  transform: 'scaleY(1.12)',
                  transformOrigin: '50% 0',
                  color: '#FFE3DB',
                  fontFamily: 'SixCaps',
                  fontSize: 44,
                  lineHeight: 44,
                  textAlign: 'center',
                  textShadow: '0 0 6px rgba(255,60,60,.8)',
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
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Red Lamp
              </T>
              <T
                style={{
                  marginTop: 4,
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                Sat, 19 Dec at 10 PM
                {'\n'}
                The Basement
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
          <T
            heading
            style={{
              marginTop: 38,
              color: '#fff',
              fontSize: 24,
              lineHeight: 27.6,
              fontWeight: '600',
              letterSpacing: -0.29,
            }}
          >
            Past nights
          </T>
        </Box>
        <Grid
          cols={3}
          style={{
            marginTop: 14,
          }}
        >
          <Tap
            label="Red Room, Sat, 5 Dec"
            to="Event"
            event="room@base"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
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
          </Tap>
          <Tap
            label="No Signal, Sun, 29 Nov"
            to="Event"
            event="signal@sub"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
            }}
          >
            <Img
              src="img/poster-no-signal.jpg"
              label="No Signal"
              at="50% 0"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                transform: 'scale(1.05)',
              }}
            />
          </Tap>
          <Tap
            label="Eclipse, Sat, 7 Nov"
            to="Event"
            event="eclipse@kila"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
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
          </Tap>
          <Tap
            label="Night School, Fri, 20 Nov"
            to="Event"
            event="school@base"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
            }}
          >
            <Img
              src="img/poster-night-school.jpg"
              at="40% 40%"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
              }}
            />
            <T
              label="Night School"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 86,
                color: '#E6FF4F',
                textAlign: 'center',
                fontFamily: 'RampartOne',
                fontSize: 27,
                lineHeight: 27,
              }}
            >
              NIGHT
              {'\n'}
              SCHOOL
            </T>
          </Tap>
          <Tap
            label="Neon District, Fri, 4 Dec"
            to="Event"
            event="neon@kila"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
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
          </Tap>
          <Tap
            label="After Hours, Sat, 14 Nov"
            to="Event"
            event="hours@base"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
            }}
          >
            <Img
              src="img/poster-after-hours.jpg"
              at="50% 40%"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
              }}
            />
            <T
              label="After Hours"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 52,
                color: '#FFD0A6',
                textAlign: 'center',
                fontFamily: 'RubikGlitch',
                fontSize: 27,
                lineHeight: 25.7,
              }}
            >
              AFTER
              {'\n'}
              HOURS
            </T>
          </Tap>
        </Grid>
      </Page>
    );
  }
}
