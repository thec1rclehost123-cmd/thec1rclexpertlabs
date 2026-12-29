import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, ShareSheet, T, Tap, Toast, safeTop, openLink } from '@/ui';

import type { Sample } from '@/data/demo';

/** 11 Venue, The Basement */
export class VenueBasement extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    Object.assign(v, this.shareVals('thec1rcle.app/v/the-basement'));
    v.fx0 = v.openShare;
    v.fx1 = () => {
      openLink(
        'https://www.google.com/maps/dir/?api=1&destination=The+Basement+Koregaon+Park+Pune',
      );
      this.toast('Opening Google Maps');
    };
    v.fx2 = () => {
      openLink('https://www.instagram.com/');
      this.toast('Opening Instagram');
    };
    return v;
  }
  override state = {
    sent: false,
  };
  _rvF() {
    return {
      sent: demo.following('base'),
      fresh: !demo.following('base'),
      add: () => {
        const sent = !demo.following('base');
        demo.follow('base', sent);
        this.setState({
          sent,
        });
      },
    };
  }
  override render() {
    const v = this.renderVals();
    const { add, fresh, fx0, fx1, fx2, sent, sharing, toastKey, toastOn, toastT }: Sample = {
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
                title="Share The Basement"
                name="The Basement"
                about="Venue · Koregaon Park"
                img="img/poster-night-school.jpg"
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
            src="img/poster-night-school.jpg"
            at="46% 40%"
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
            to="Explore"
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
            to="35B"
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
              The Basement
            </T>
            <T
              style={{
                marginTop: 9,
                color: '#fff',
                fontSize: 16,
                lineHeight: 22.4,
              }}
            >
              Koregaon Park. Low ceiling, red room, no photos at the decks.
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
                148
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
                9.6K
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
                350
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Capacity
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
              label="Directions to The Basement"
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
              <Icon name="pin" size={22} />
            </Tap>
            <Tap
              label="The Basement on Instagram"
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
                src="img/person-tara.jpg"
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
                src="img/person-dev.jpg"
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
                src="img/person-riya.jpg"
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
              Tara, Dev and 8 more friends follow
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
                THE C1RCLE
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
            label="No Signal, Sun, 8 Nov"
            to="Event"
            event="signal@base"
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
        </Grid>
      </Page>
    );
  }
}
