import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, T, Tap, calm, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 36 Find friends from contacts */
export class ContactSync extends Screen {
  i: Sample;
  override state = {
    t: 0,
  };
  override componentDidMount() {
    if (calm())
      return this.setState({
        t: 99,
      });
    this.i = setInterval(() => {
      const t = this.state.t + 1;
      this.setState({
        t,
      });
      if (t >= 46) clearInterval(this.i);
    }, 50);
  }
  override componentWillUnmount() {
    clearInterval(this.i);
  }
  renderVals() {
    const t = this.state.t;
    const X = '0123456789abcdef';
    const R = [
      ['98765 43210', '7f3ac91e04'],
      ['98765 43217', 'c20be85d6a'],
      ['98765 43225', '41d97f0a3c'],
    ];
    return {
      alone: !this.props.allow,
      inside: !!this.props.allow,
      allow: this.props.allow,
      skip: this.props.skip,
      skipLink: (_id: Sample) => {
        if (this.props.skip) {
          this.props.skip();
        }
      },
      o: t >= 42 ? 1 : 0,
      y: t >= 42 ? '0px' : '10px',
      rows: R.map(([n, c]: Sample, i) => {
        const from = 8 + i * 7;
        const done = Math.max(0, Math.floor((t - from) / 1.6));
        const raw = n.replace(' ', '');
        const code =
          t < from
            ? n
            : c
                .split('')
                .map((ch: Sample, j: Sample) =>
                  j < done ? ch : X[(raw.charCodeAt(j) * 7 + t * 5 + j * 3) % 16],
                )
                .join('');
        return {
          n,
          code,
          col: t < from ? '#8C8C8C' : t >= 42 && i < 2 ? '#FF6A33' : '#fff',
        };
      }),
    };
  }
  override render() {
    const { allow, alone, inside, o, rows, skip, skipLink, y } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          style={{
            position: 'absolute',
            right: 16,
            top: safeTop(54),
            zIndex: 5,
          }}
        >
          <Tap
            label="Close"
            onPress={skipLink}
            to="Privacy"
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
        <Box
          style={{
            position: 'absolute',
            inset: 0,
            paddingTop: safeTop(54) + 54,
            paddingHorizontal: 16,
            paddingBottom: 32,
          }}
        >
          <Box
            label="Phone numbers on your phone turn into codes before they reach us"
            role="img"
            style={{
              backgroundColor: '#141414',
              borderRadius: 26,
              paddingTop: 18,
              paddingHorizontal: 18,
              paddingBottom: 10,
            }}
          >
            <Grid cols={['fill', 24, 'fill']} gap={10}>
              <T
                style={{
                  color: '#B0B0B0',
                  fontSize: 15,
                }}
              >
                On your phone
              </T>
              <Box />
              <T
                style={{
                  color: '#B0B0B0',
                  fontSize: 15,
                }}
              >
                What we get
              </T>
            </Grid>
            {rows.map((r: Sample, i: Sample) => (
              <Grid
                key={i}
                cols={['fill', 24, 'fill']}
                gap={10}
                style={{
                  alignItems: 'center',
                  height: 42,
                }}
              >
                <T
                  lines={1}
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '500',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {r.n}
                </T>
                <Box>
                  <Icon name="arrow" size={22} color="#FF4400" weight={2} />
                </Box>
                <Box
                  style={{
                    transition: 'color .3s',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      color: r.col,
                      fontSize: 17,
                      fontWeight: '500',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {r.code}
                  </T>
                </Box>
              </Grid>
            ))}
          </Box>
          <Box
            style={{
              alignItems: 'center',
              gap: 12,
              marginTop: 16,
              height: 44,
              opacity: o,
              transform: `translateY(${y})`,
              transition: 'opacity .35s,transform .45s cubic-bezier(.3,1.3,.5,1)',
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
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  boxShadow: '0 0 0 3px #000',
                  zIndex: 1,
                }}
              />
              <Img
                src="img/person-tara.jpg"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  marginLeft: -12,
                }}
              />
            </Box>
            <T
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 16,
              }}
            >
              Two codes match Kabir and Tara
            </T>
          </Box>
          <Box
            style={{
              marginTop: 'auto',
            }}
          >
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 28,
                lineHeight: 31.4,
                fontWeight: '600',
                letterSpacing: -0.34,
              }}
            >
              See which friends are already here
            </T>
            <Box
              style={{
                marginTop: 20,
                gap: 14,
              }}
            >
              <Box
                style={{
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    marginTop: 1,
                  }}
                >
                  <Icon name="lock" size={22} color="#FF6A33" />
                </Box>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 16,
                    lineHeight: 22.4,
                  }}
                >
                  Numbers become codes before they leave your phone.
                </T>
              </Box>
              <Box
                style={{
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    marginTop: 1,
                  }}
                >
                  <Icon name="mute" size={22} color="#FF6A33" />
                </Box>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 16,
                    lineHeight: 22.4,
                  }}
                >
                  We don't take names, and we never message your contacts.
                </T>
              </Box>
              <Box
                style={{
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    marginTop: 1,
                  }}
                >
                  <Icon name="hide" size={22} color="#FF6A33" />
                </Box>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 16,
                    lineHeight: 22.4,
                  }}
                >
                  Turn it off any time in Privacy and safety.
                </T>
              </Box>
            </Box>
          </Box>
          <Box
            style={{
              gap: 10,
              marginTop: 28,
            }}
          >
            {alone ? (
              <>
                <Tap
                  to="Privacy"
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
                    Continue
                  </T>
                </Tap>
                <Tap
                  to="Privacy"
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
                    Not now
                  </T>
                </Tap>
              </>
            ) : null}
            {inside ? (
              <>
                <Tap
                  onPress={allow}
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
                    Continue
                  </T>
                </Tap>
                <Tap
                  onPress={skip}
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
                    Not now
                  </T>
                </Tap>
              </>
            ) : null}
            <T
              style={{
                marginTop: 4,
                color: '#B0B0B0',
                textAlign: 'center',
                fontSize: 14,
              }}
            >
              Your phone asks for permission next.
            </T>
          </Box>
        </Box>
      </Page>
    );
  }
}
