import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 32 Notification choices */
export class NotificationChoices extends Screen {
  override state = {
    v: {
      tickets: 'pes',
      guest: 'ps',
      wait: 'ps',
      hosts: 'p',
      friends: 'p',
      offers: '',
    },
  };
  renderVals() {
    const R = [
      ['tickets', 'Tickets', 'Your passes, door times and any changes'],
      ['guest', 'Guestlist', 'When a host says yes or no'],
      ['wait', 'Waitlist', 'When a spot opens for you'],
      ['hosts', 'Hosts you follow', 'When they announce an event'],
      ['friends', 'Friends', 'Requests, and passes they send you'],
      ['offers', 'Offers', 'Discounts and promo codes'],
    ];
    const v: Sample = this.state.v;
    return {
      rows: R.map(([k, n, d]: Sample) => ({
        n,
        d,
        ch: [
          ['p', 'push'],
          ['e', 'email'],
          ['s', 'SMS'],
        ].map(([c, t]) => {
          const on = v[k].includes(c);
          const lock = k === 'tickets' && c === 'e';
          return {
            on,
            lock,
            tick: on && !lock,
            l: n + ' by ' + t + (lock ? ', always on' : ''),
            bg: lock ? '#fff' : on ? '#FF4400' : 'transparent',
            b: lock ? '#fff' : on ? '#FF4400' : '#7A7A7A',
            go: () => {
              if (!lock)
                this.setState({
                  v: {
                    ...v,
                    [k]: on ? v[k].replace(c, '') : v[k] + c,
                  },
                });
            },
          };
        }),
      })),
    };
  }
  override render() {
    const { rows } = {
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
            Notifications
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
            paddingTop: 24,
            paddingHorizontal: 16,
          }}
        >
          <Box
            quiet
            style={{
              justifyContent: 'flex-end',
              flexDirection: 'row',
            }}
          >
            <T
              style={{
                width: 50,
                color: '#B0B0B0',
                fontSize: 14,
                fontWeight: '500',
                textAlign: 'center',
              }}
            >
              Push
            </T>
            <T
              style={{
                width: 50,
                color: '#B0B0B0',
                fontSize: 14,
                fontWeight: '500',
                textAlign: 'center',
              }}
            >
              Email
            </T>
            <T
              style={{
                width: 50,
                color: '#B0B0B0',
                fontSize: 14,
                fontWeight: '500',
                textAlign: 'center',
              }}
            >
              SMS
            </T>
          </Box>
          <Box
            style={{
              marginTop: 4,
            }}
          >
            {rows.map((r: Sample, i: Sample) => (
              <Box
                key={i}
                style={{
                  alignItems: 'center',
                  minHeight: 88,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    paddingRight: 10,
                    boxSizing: 'content-box',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    {r.n}
                  </T>
                  <T
                    style={{
                      marginTop: 3,
                      color: '#B0B0B0',
                      fontSize: 15,
                      lineHeight: 20.3,
                    }}
                  >
                    {r.d}
                  </T>
                </Box>
                {r.ch.map((c: Sample, i: Sample) => (
                  <Tap
                    key={i}
                    label={c.l}
                    onPress={c.go}
                    disabled={c.lock === 'true'}
                    on={c.on}
                    role="checkbox"
                    style={{
                      width: 50,
                      height: 50,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: c.bg,
                        transition: 'background .18s,border-color .18s',
                        flexDirection: 'row',
                        borderWidth: 2,
                        borderColor: c.b,
                      }}
                    >
                      {c.tick ? (
                        <Box
                          style={{
                            animation: 'pop5 .26s ease-out',
                          }}
                        >
                          <Icon name="check" size={19} color="#000" weight={3} />
                        </Box>
                      ) : null}
                      {c.lock ? <Icon name="lock" size={17} color="#000" weight={2.4} /> : null}
                    </Box>
                  </Tap>
                ))}
              </Box>
            ))}
          </Box>
          <T
            style={{
              marginTop: 18,
              color: '#B0B0B0',
              fontSize: 15,
              lineHeight: 21,
            }}
          >
            Ticket emails stay on, so you always have your passes.
          </T>
        </Box>
      </Page>
    );
  }
}
