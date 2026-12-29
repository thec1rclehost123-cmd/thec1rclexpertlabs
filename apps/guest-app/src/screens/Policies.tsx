import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, Scroll, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 38 Policies */
export class Policies extends Screen {
  override state = {
    doc: undefined,
    part: 0,
  };
  renderVals() {
    const D = [
      [
        'Terms of service',
        'The rules for using the app',
        [
          'Who can use THE C1RCLE',
          'Your account',
          'Buying and using tickets',
          'Guestlists and tables',
          'What hosts are responsible for',
          'When we can close an account',
          'Contact us',
        ],
      ],
      [
        'Privacy policy',
        'What we collect and why',
        [
          'What we collect',
          'Why we use it',
          'Who we share it with',
          'Contacts and location',
          'How long we keep it',
          'Your choices and rights',
          'Contact us',
        ],
      ],
      [
        'Refunds and cancellation',
        'When you get your money back',
        [
          'If you cancel',
          'If the host cancels or moves the date',
          'Fees',
          'How refunds are paid',
          'How long it takes',
        ],
      ],
      [
        'Community guidelines',
        'How we treat each other',
        [
          'Respect at the venue',
          'Harassment',
          'Fake profiles and tickets',
          'What happens when you report',
          'What gets an account removed',
        ],
      ],
      ['Open-source licences', 'Software we build on', ['Licences']],
    ];
    const doc = this.state.doc === undefined ? (this.props.open ?? null) : this.state.doc;
    const d: Sample = D[doc] || null;
    return {
      list: !d,
      read: !!d,
      title: d ? d[0] : '',
      close: () =>
        this.setState({
          doc: null,
        }),
      docs: D.map(([n, s], i) => ({
        n,
        s,
        go: () =>
          this.setState({
            doc: i,
            part: 0,
          }),
      })),
      parts: d
        ? d[2].map((n: Sample, i: Sample) => ({
            n,
            on: this.state.part === i,
            r: this.state.part === i ? '180deg' : '0deg',
            t: '[Your wording for “' + n + '” goes here, written or checked by your lawyer.]',
            go: () =>
              this.setState({
                part: this.state.part === i ? -1 : i,
              }),
          }))
        : [],
    };
  }
  override render() {
    const { close, docs, list, parts, read, title } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        {list ? (
          <>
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
                Policies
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
                paddingTop: 16,
                paddingHorizontal: 16,
              }}
            >
              {docs.map((d: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={d.go}
                  style={{
                    width: '100%',
                    minHeight: 84,
                    alignItems: 'center',
                    gap: 14,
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
                        fontSize: 19,
                        fontWeight: '600',
                        letterSpacing: -0.15,
                      }}
                    >
                      {d.n}
                    </T>
                    <T
                      style={{
                        marginTop: 3,
                        color: '#B0B0B0',
                        textAlign: 'left',
                        fontSize: 15,
                      }}
                    >
                      {d.s}
                    </T>
                  </Box>
                  <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                </Tap>
              ))}
            </Box>
          </>
        ) : null}
        {read ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
            }}
          >
            <Box
              style={{
                paddingTop: safeTop(54),
                paddingHorizontal: 16,
              }}
            >
              <Tap
                label="Back to policies"
                onPress={close}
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
            </Box>
            <Box
              style={{
                paddingTop: 26,
                paddingHorizontal: 16,
                paddingBottom: 60,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  fontWeight: '600',
                  letterSpacing: -0.43,
                  fontSize: 36,
                  lineHeight: 38.2,
                }}
              >
                {title}
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#B0B0B0',
                  fontSize: 15,
                }}
              >
                Last updated [DATE]
              </T>
              <Box
                style={{
                  marginTop: 20,
                }}
              >
                {parts.map((p: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      borderBottomWidth: 1,
                      borderBottomColor: 'rgba(255,255,255,.12)',
                    }}
                  >
                    <Box>
                      <Tap
                        onPress={p.go}
                        expanded={p.on}
                        style={{
                          width: '100%',
                          minHeight: 62,
                          paddingVertical: 8,
                          alignItems: 'center',
                          gap: 14,
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            flex: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 18,
                            lineHeight: 22.5,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                          }}
                        >
                          {p.n}
                        </T>
                        <Box
                          style={{
                            transform: `rotate(${p.r})`,
                            transition: 'transform .25s',
                          }}
                        >
                          <Icon name="down" size={20} color="#FF6A33" weight={2.2} />
                        </Box>
                      </Tap>
                    </Box>
                    {p.on ? (
                      <Box
                        style={{
                          marginBottom: 20,
                          animation: 'show2 .25s ease-out',
                        }}
                      >
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 16,
                            lineHeight: 24.8,
                          }}
                        >
                          {p.t}
                        </T>
                      </Box>
                    ) : null}
                  </Box>
                ))}
              </Box>
            </Box>
          </Scroll>
        ) : null}
      </Page>
    );
  }
}
