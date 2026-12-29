import { Screen } from '@/screens/Screen';
import { Tickets } from '@/screens/Tickets';
import { Box, Icon, Page, T, Tap } from '@/ui';

import type { Sample } from '@/data/demo';

/** 59 Rate the app */
export class RatePrompt extends Screen {
  override state = {
    open: true,
    n: 0,
  };
  renderVals() {
    const n = this.state.n;
    return {
      open: this.state.open,
      picked: n > 0,
      head: n ? 'Thanks for your feedback' : 'Enjoying THE C1RCLE?',
      text: n ? 'You can also write a review.' : 'Tap a star to rate it on the App Store.',
      stars: [1, 2, 3, 4, 5].map((i) => ({
        n: i,
        fill: i <= n ? 'currentColor' : 'none',
        go: () =>
          this.setState({
            n: i,
          }),
      })),
      shut: () =>
        this.setState({
          open: false,
        }),
    };
  }
  override render() {
    const { head, open, picked, shut, stars, text } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Tickets />
        {open ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
              backgroundColor: 'rgba(0,0,0,.45)',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'fade2 .2s ease-out',
              flexDirection: 'row',
            }}
          >
            <Box
              label="Rate THE C1RCLE"
              role="dialog"
              style={{
                width: 270,
                borderRadius: 14,
                backgroundColor: 'rgba(242,242,247,.96)',
                overflow: 'hidden',
                animation: 'pop4 .25s cubic-bezier(.2,.8,.2,1)',
              }}
            >
              <Box
                style={{
                  paddingTop: 20,
                  paddingHorizontal: 16,
                  paddingBottom: 12,
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 14,
                    backgroundColor: '#000',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginHorizontal: 'auto',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#FF4400',
                      textAlign: 'center',
                      fontSize: 13,
                      fontWeight: '700',
                      letterSpacing: -0.26,
                    }}
                  >
                    C1RCLE
                  </T>
                </Box>
                <T
                  style={{
                    marginTop: 12,
                    color: '#000',
                    textAlign: 'center',
                    fontSize: 17,
                    fontWeight: '600',
                  }}
                >
                  {head}
                </T>
                <T
                  style={{
                    marginTop: 4,
                    color: '#000',
                    textAlign: 'center',
                    fontSize: 13,
                    lineHeight: 17.6,
                  }}
                >
                  {text}
                </T>
                <Box
                  style={{
                    justifyContent: 'center',
                    marginTop: 6,
                    flexDirection: 'row',
                  }}
                >
                  {stars.map((s: Sample, i: Sample) => (
                    <Tap
                      key={i}
                      label={`${s.n} stars`}
                      onPress={s.go}
                      style={{
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="star" size={30} color="#007AFF" weight={1.4} fill={s.fill} />
                    </Tap>
                  ))}
                </Box>
              </Box>
              <Box
                style={{
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(60,60,67,.29)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  onPress={shut}
                  style={{
                    flex: 1,
                    height: 44,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#007AFF',
                      fontSize: 17,
                    }}
                  >
                    Not Now
                  </T>
                </Tap>
                {picked ? (
                  <Tap
                    onPress={shut}
                    style={{
                      borderLeftWidth: 1,
                      borderLeftColor: 'rgba(60,60,67,.29)',
                      flex: 1,
                      height: 44,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#007AFF',
                        fontSize: 17,
                        fontWeight: '600',
                      }}
                    >
                      Submit
                    </T>
                  </Tap>
                ) : null}
              </Box>
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
