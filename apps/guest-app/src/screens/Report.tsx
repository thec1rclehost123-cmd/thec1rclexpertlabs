import { default as Svg } from 'react-native-svg';

import { Screen } from '@/screens/Screen';
import { Box, DrawPath, Field, Icon, Img, Page, Reveal, T, Tap } from '@/ui';

import type { Sample } from '@/data/demo';

/** 35 Report */
export class Report extends Screen {
  override state: Sample = {
    r: null,
    blk: false,
    sent: false,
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
    const k = this.props.about ?? 'person';
    const DS: Sample = {
      person: [
        'Arya',
        '#UserProfile',
        "We won't tell Arya it was you.",
        [
          'Harassment or threats',
          'Fake profile',
          'Selling tickets outside the app',
          'Offensive photo or name',
          'Something else',
        ],
      ],
      event: [
        'this event',
        '#Event',
        "We won't tell the host it was you.",
        [
          'Looks fake',
          'Wrong date, place or price',
          'Feels unsafe',
          'Offensive poster or description',
          'Something else',
        ],
      ],
      host: [
        'THE C1RCLE',
        '#Host',
        "We won't tell the host it was you.",
        [
          'Turned away with a valid ticket',
          'Harassment or unsafe behaviour',
          'Pretending to be someone else',
          'Offensive photos or words',
          'Something else',
        ],
      ],
    };
    const D = DS[k];
    const s = this.state;
    const open = s.r !== null;
    const b = k === 'person' && s.blk;
    return {
      isPerson: k === 'person',
      isEvent: k === 'event',
      isHost: k === 'host',
      who: D[0],
      from: D[1],
      to: b ? '#Guests' : D[1],
      quiet: D[2],
      ask: !s.sent,
      sent: s.sent,
      blk: sw('blk'),
      after: b
        ? "Thanks for telling us. Arya is blocked too, and won't know you reported it."
        : 'Thanks for telling us. ' + D[2],
      grow: open ? '1fr' : '0fr',
      vis: open ? 'visible' : 'hidden',
      gap: k === 'person' ? '4px' : '16px',
      send: () =>
        this.setState({
          sent: true,
        }),
      reasons: D[3].map((n: Sample, i: Sample) => ({
        n,
        on: s.r === i,
        b: s.r === i ? '8px solid #FF4400' : '2px solid #7A7A7A',
        go: () =>
          this.setState({
            r: i,
          }),
      })),
    };
  }
  override render() {
    const {
      after,
      ask,
      blk,
      from,
      gap,
      grow,
      isEvent,
      isHost,
      isPerson,
      quiet,
      reasons,
      send,
      sent,
      to,
      vis,
      who,
    } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        {isPerson ? (
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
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
                height: 892,
                filter: 'blur(9px) brightness(.4)',
              }}
            />
          </Box>
        ) : null}
        {isEvent ? (
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
            }}
          >
            <Img
              src="img/poster-red-lamp.jpg"
              at="50% 0"
              style={{
                position: 'absolute',
                inset: -24,
                width: 438,
                height: 892,
                filter: 'blur(9px) brightness(.4)',
              }}
            />
          </Box>
        ) : null}
        {isHost ? (
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
            }}
          >
            <Img
              src="img/crowd.jpg"
              at="50% 0"
              style={{
                position: 'absolute',
                inset: -24,
                width: 438,
                height: 892,
                filter: 'blur(9px) brightness(.4)',
              }}
            />
          </Box>
        ) : null}
        <Box
          label="Report"
          role="dialog"
          style={{
            position: 'absolute',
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
          {ask ? (
            <>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 12,
                  marginTop: 12,
                  flexDirection: 'row',
                }}
              >
                <T
                  heading
                  style={{
                    flex: 1,
                    color: '#fff',
                    fontSize: 28,
                    lineHeight: 31.4,
                    fontWeight: '600',
                    letterSpacing: -0.34,
                  }}
                >
                  Report {who}
                </T>
                <Tap
                  label="Close"
                  to={from}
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
                  <Icon name="close" size={22} />
                </Tap>
              </Box>
              <T
                style={{
                  marginTop: 4,
                  color: '#C8C8C8',
                  fontSize: 16,
                  lineHeight: 22.4,
                }}
              >
                {quiet}
              </T>
              <Box
                label="What's wrong"
                role="radiogroup"
                style={{
                  marginTop: 12,
                }}
              >
                {reasons.map((r: Sample, i: Sample) => (
                  <Tap
                    key={i}
                    onPress={r.go}
                    on={r.on}
                    role="radio"
                    style={{
                      width: '100%',
                      minHeight: 54,
                      alignItems: 'center',
                      gap: 14,
                      borderBottomWidth: 1,
                      borderBottomColor: 'rgba(255,255,255,.12)',
                      flexDirection: 'row',
                    }}
                  >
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
                      {r.n}
                    </T>
                    <Box
                      quiet
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        border: r.b,
                        transition: 'border .16s',
                      }}
                    />
                  </Tap>
                ))}
              </Box>
              <Reveal open={grow !== '0fr'}>
                <Box
                  style={{
                    overflow: 'hidden',
                    paddingHorizontal: 4,
                    paddingBottom: 4,
                    marginHorizontal: -4,
                    visibility: vis,
                    boxSizing: 'content-box',
                  }}
                >
                  <Field
                    label="Anything else we should know"
                    placeholderColor="#A8A8A8"
                    placeholder="Anything else we should know? (optional)"
                    multiline
                    style={{
                      width: '100%',
                      height: 84,
                      marginTop: 16,
                      borderRadius: 18,
                      backgroundColor: '#262626',
                      paddingVertical: 13,
                      paddingHorizontal: 16,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  />
                  {isPerson ? (
                    <Tap
                      onPress={blk.go}
                      on={blk.on}
                      role="switch"
                      style={{
                        width: '100%',
                        paddingVertical: 14,
                        alignItems: 'center',
                        gap: 16,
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
                          Block Arya too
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
                          You won't see each other in the app.
                        </T>
                      </Box>
                      <Box
                        quiet
                        style={{
                          width: 54,
                          height: 32,
                          borderRadius: 16,
                          background: blk.bg,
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
                            transform: `translateX(${blk.x})`,
                            transition: 'transform .26s cubic-bezier(.3,1.4,.5,1)',
                          }}
                        />
                      </Box>
                    </Tap>
                  ) : null}
                  <Tap
                    onPress={send}
                    style={{
                      width: '100%',
                      height: 60,
                      borderRadius: 30,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      backgroundColor: '#FF6B3F',
                      boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                      marginTop: gap,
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
                      Send report
                    </T>
                  </Tap>
                </Box>
              </Reveal>
              <Tap
                to="tel:112"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 44,
                  marginTop: 10,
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
                  In danger right now?&nbsp;
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#FF6A33',
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Call 112
                </T>
              </Tap>
            </>
          ) : null}
          {sent ? (
            <>
              <Box
                role="status"
                style={{
                  alignItems: 'center',
                  paddingTop: 34,
                  paddingHorizontal: 16,
                }}
              >
                <Box
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Svg
                    width={40}
                    height={40}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    color="#000"
                  >
                    <DrawPath d="M5 12.500l4.500 4.500L19 7.500" length={24} delay={150} />
                  </Svg>
                </Box>
                <T
                  heading
                  style={{
                    marginTop: 20,
                    color: '#fff',
                    textAlign: 'center',
                    fontSize: 28,
                    lineHeight: 31.4,
                    fontWeight: '600',
                    letterSpacing: -0.34,
                  }}
                >
                  Report sent
                </T>
                <T
                  style={{
                    marginTop: 10,
                    color: '#C8C8C8',
                    textAlign: 'center',
                    fontSize: 16,
                    lineHeight: 23.2,
                  }}
                >
                  {after}
                </T>
              </Box>
              <Tap
                to={to}
                style={{
                  width: '100%',
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: '#fff',
                  marginTop: 28,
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
            </>
          ) : null}
        </Box>
      </Page>
    );
  }
}
