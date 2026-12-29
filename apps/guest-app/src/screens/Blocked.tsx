import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 33 Blocked people */
export class Blocked extends Screen {
  override state = {
    un: {},
  };
  renderVals() {
    const none = this.props.empty ?? false;
    const un: Sample = this.state.un;
    return {
      none,
      some: !none,
      people: [
        ['Rohan', 'Blocked 2 December'],
        ['Vik', 'Blocked 14 November'],
        ['Sana', 'Blocked 8 August'],
      ].map(([n, d]: Sample) => ({
        n,
        d: un[n] ? 'Unblocked' : d,
        b: un[n] ? 'Undo' : 'Unblock',
        bg: un[n] ? 'transparent' : '#262626',
        c: un[n] ? '#FF6A33' : '#fff',
        go: () =>
          this.setState({
            un: {
              ...un,
              [n]: !un[n],
            },
          }),
      })),
    };
  }
  override render() {
    const { none, people, some } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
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
            label="Back to privacy and safety"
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
            Blocked people
          </T>
          <Box
            quiet
            style={{
              width: 44,
            }}
          />
        </Box>
        {some ? (
          <Box
            style={{
              paddingTop: 22,
              paddingHorizontal: 16,
            }}
          >
            <T
              style={{
                color: '#C8C8C8',
                fontSize: 16,
                lineHeight: 23.2,
              }}
            >
              You can't see each other in Who's going, search or friends. We don't tell them.
            </T>
            <Box
              style={{
                marginTop: 14,
              }}
            >
              {people.map((p: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 88,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: '50%',
                      backgroundColor: '#1F1F1F',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="person" size={26} color="#9A9A9A" />
                  </Box>
                  <Box
                    live
                    style={{
                      flex: 1,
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
                      {p.n}
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      {p.d}
                    </T>
                  </Box>
                  <Tap
                    onPress={p.go}
                    style={{
                      height: 44,
                      paddingHorizontal: 18,
                      borderRadius: 22,
                      background: p.bg,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: p.c,
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      {p.b}
                    </T>
                  </Tap>
                </Box>
              ))}
            </Box>
          </Box>
        ) : null}
        {none ? (
          <Box
            style={{
              paddingTop: 150,
            }}
          >
            <EmptyState
              kind="slip"
              head="No blocked accounts"
              text="To block someone, open their profile and tap the three dots."
            />
          </Box>
        ) : null}
      </Page>
    );
  }
}
