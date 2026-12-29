import { claimKabirs } from '@/data/gifts';
import { Screen } from '@/screens/Screen';
import { Box, Dash, Icon, Img, Page, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 40 Claim a pass */
export class ClaimPass extends Screen {
  override state = {
    step: null,
  };
  renderVals() {
    const k = this.state.step || this.props.about || 'offer';
    const set = (step: Sample) => () =>
      this.setState({
        step,
      });
    const TS: Sample = {
      offer: [
        'Kabir sent you a pass',
        'Fri, 18 Dec at 10 PM, Bunker X\nGeneral entry',
        'For you',
        'General entry',
      ],
      claimed: [
        'It’s yours',
        'Your QR code is in Tickets. Kabir’s code for this pass has stopped working.',
        'Aayush',
        'Your pass',
      ],
      declined: [
        'Sent back to Kabir',
        'We’ll let Kabir know the pass is free again.',
        'Kabir',
        'Back with Kabir',
      ],
      gone: [
        'Someone already claimed this',
        'Each pass works once. Ask Kabir if there’s another.',
        'Claimed',
        'General entry',
      ],
      pulled: [
        'Kabir took this pass back',
        'Ask Kabir to send it again if that was a mistake.',
        'Taken back',
        'General entry',
      ],
      own: [
        'This one is already yours',
        'You made this link. Send it to the person it’s for.',
        'Aayush',
        'Your pass',
      ],
    };
    const T = TS[k];
    const lit = ['offer', 'claimed', 'own'].includes(k);
    const white = k === 'claimed' || k === 'own';
    return {
      t: T[0],
      p: T[1],
      n: T[2],
      h: T[3],
      face: k === 'offer',
      offer: k === 'offer',
      claimed: k === 'claimed',
      declined: k === 'declined',
      dead: k === 'gone' || k === 'pulled',
      mine: k === 'own',
      claim: () => {
        this.setState({
          step: 'claimed',
        });
        claimKabirs();
      },
      decline: set('declined'),
      undo: set('offer'),
      bg: lit
        ? 'linear-gradient(180deg,#0A6B2C 0,#074A20 28%,#042611 58%,#000 90%)'
        : 'linear-gradient(180deg,#2A2A2A,#000 80%)',
      art: lit ? 'none' : 'grayscale(1) brightness(.55)',
      sb: white ? '#fff' : '#3A3A3A',
      sc: white ? '#000' : '#fff',
      cut: white ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
    };
  }
  override render() {
    const {
      art,
      bg,
      claim,
      claimed,
      cut,
      dead,
      decline,
      declined,
      face,
      h,
      mine,
      n,
      offer,
      p,
      sb,
      sc,
      t,
      undo,
    } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 600,
            background: bg,
          }}
        />
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
          }}
        >
          <Tap
            label="Close"
            to="Notifications"
            back
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(0,0,0,.34)',
              flexDirection: 'row',
            }}
          >
            <Icon name="close" size={22} />
          </Tap>
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            top: safeTop(54) + 38,
            alignItems: 'center',
          }}
        >
          <Box
            style={{
              width: 248,
              height: 344,
              filter: 'drop-shadow(0 16px 30px rgba(0,0,0,.55))',
            }}
          >
            <Box
              notch={[10, 264]}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 20,
                overflow: 'hidden',
                backgroundColor: '#04140A',
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  filter: art,
                  transition: 'filter .4s',
                }}
              >
                <Img
                  src="img/poster-laser-church.jpg"
                  at="50% 60%"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: '100%',
                    height: 268,
                  }}
                />
                <T
                  label="Laser Church"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 40,
                    color: '#C9FFD3',
                    textAlign: 'center',
                    fontFamily: 'Jacquard24',
                    fontSize: 78,
                    lineHeight: 57.7,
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
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  left: 0,
                  height: 80,
                  background: sb,
                  justifyContent: 'center',
                  paddingHorizontal: 20,
                  transition: 'background .35s,color .35s',
                }}
              >
                <T
                  style={{
                    color: sc,
                    textAlign: 'left',
                    fontSize: 24,
                    lineHeight: 26.9,
                    fontWeight: '700',
                    letterSpacing: -0.29,
                  }}
                >
                  {n}
                </T>
                <T
                  style={{
                    marginTop: 2,
                    color: sc,
                    textAlign: 'left',
                    fontSize: 15,
                    fontWeight: '500',
                  }}
                >
                  {h}
                </T>
                <Dash edge="top" width={2} color={cut} />
              </Box>
            </Box>
          </Box>
          <Box
            role="status"
            style={{
              marginTop: 26,
            }}
          >
            {face ? (
              <Box
                style={{
                  justifyContent: 'center',
                  marginBottom: 12,
                  flexDirection: 'row',
                }}
              >
                <Img
                  src="img/person-kabir.jpg"
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                  }}
                />
              </Box>
            ) : null}
            <T
              heading
              style={{
                color: '#fff',
                textAlign: 'center',
                fontSize: 28,
                lineHeight: 31.4,
                fontWeight: '600',
                letterSpacing: -0.34,
              }}
            >
              {t}
            </T>
            <T
              style={{
                marginTop: 10,
                color: '#D0D0D0',
                textAlign: 'center',
                fontSize: 17,
                lineHeight: 24.7,
              }}
            >
              {p}
            </T>
          </Box>
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 32,
            gap: 10,
          }}
        >
          {offer ? (
            <>
              <Tap
                onPress={claim}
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
                  Claim pass
                </T>
              </Tap>
              <Tap
                onPress={decline}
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
                  No thanks
                </T>
              </Tap>
            </>
          ) : null}
          {claimed ? (
            <Tap
              to="Tickets"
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
                Go to my tickets
              </T>
            </Tap>
          ) : null}
          {declined ? (
            <>
              <Tap
                onPress={undo}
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
                  Undo
                </T>
              </Tap>
              <Tap
                to="Notifications"
                back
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
                  Close
                </T>
              </Tap>
            </>
          ) : null}
          {dead ? (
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
                Find another event
              </T>
            </Tap>
          ) : null}
          {mine ? (
            <Tap
              to="Tickets"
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
                Go to my tickets
              </T>
            </Tap>
          ) : null}
        </Box>
      </Page>
    );
  }
}
