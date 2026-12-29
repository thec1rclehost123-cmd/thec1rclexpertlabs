import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, ShareSheet, T, Tap, Toast, safeTop, openLink } from '@/ui';

import type { Sample } from '@/data/demo';

/** 14 Venue, Substation */
export class VenueSubstation extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    Object.assign(v, this.shareVals('thec1rcle.app/v/substation'));
    v.fx0 = v.openShare;
    v.fx1 = () => {
      openLink('https://www.google.com/maps/dir/?api=1&destination=Substation+Pune+Pune');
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
      sent: demo.following('sub'),
      fresh: !demo.following('sub'),
      add: () => {
        const sent = !demo.following('sub');
        demo.follow('sub', sent);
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
                title="Share Substation"
                name="Substation"
                about="Venue · Pune"
                img="img/poster-laser-church.jpg"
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
            src="img/poster-laser-church.jpg"
            at="50% 35%"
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
              Substation
            </T>
            <T
              style={{
                marginTop: 9,
                color: '#fff',
                fontSize: 16,
                lineHeight: 22.4,
              }}
            >
              Mundhwa. An old power station with the cables still up.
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
                33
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
                5.8K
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
                700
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
              label="Directions to Substation"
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
              label="Substation on Instagram"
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
                src="img/person-dev.jpg"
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
                src="img/person-neil.jpg"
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
                src="img/person-kabir.jpg"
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
              Dev, Neil and 4 more friends follow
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
            event="room"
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
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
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
              </Box>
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
                Red Room
              </T>
              <T
                style={{
                  marginTop: 4,
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                Fri, 18 Dec at 10 PM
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
            label="Laser Church, Fri, 4 Dec"
            to="Event"
            event="laser@sub"
            style={{
              height: 163,
              overflow: 'hidden',
              backgroundColor: '#0B0B0B',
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
              label="Laser Church"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 36,
                color: '#C9FFD3',
                textAlign: 'center',
                fontFamily: 'Jacquard24',
                fontSize: 42,
                lineHeight: 31.1,
                textShadow: '0 0 18px #00C94B',
              }}
            >
              Laser
              {'\n'}
              Church
            </T>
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
            label="After Hours, Sat, 24 Oct"
            to="Event"
            event="hours@sub"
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
