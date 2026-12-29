import * as React from 'react';
import { Dimensions } from 'react-native';

import { demo } from '@/data/demo';
import { GOING, shownOf } from '@/data/people';
import { Screen } from '@/screens/Screen';
import {
  Box,
  Grid,
  Icon,
  Img,
  Page,
  T,
  Tap,
  lettering,
  safeBottom,
  Scroll,
  safeTop,
  screenWidth,
} from '@/ui';

import type { Sample } from '@/data/demo';
import type { Person } from '@/data/people';

const SIZE = 104;
const ROUND = {
  width: SIZE,
  height: SIZE,
  borderRadius: '50%',
  alignItems: 'center',
  justifyContent: 'center',
} as const;
/** Three rows of people, and everything on the sheet above them. */
const ROWS = SIZE * 3 + 18 * 2;
const ABOVE = 155;

/** One person in the grid, with a button to add them when they aren't a friend. */
function Going({
  person: { name, img, friend, profile },
  sent,
  onAdd,
}: {
  readonly person: Person;
  readonly sent: boolean;
  readonly onAdd: () => void;
}): React.JSX.Element {
  const face = img ? (
    <Img src={img} label={name} style={{ width: SIZE, height: SIZE, borderRadius: '50%' }} />
  ) : (
    <Box role="img" label={name} style={{ ...ROUND, backgroundColor: 'rgba(255,255,255,.1)' }}>
      <T style={{ color: '#D9C3C6', fontSize: 34, fontWeight: '600' }}>{name.charAt(0)}</T>
    </Box>
  );
  return (
    <Box style={{ alignItems: 'center' }}>
      <Box style={{ width: SIZE, height: SIZE }}>
        {profile ? (
          <Tap to="UserProfile" style={{ borderRadius: '50%' }}>
            {face}
          </Tap>
        ) : (
          face
        )}
        {friend ? null : (
          <Tap
            label={sent ? `Cancel friend request to ${name}` : `Add ${name} as a friend`}
            onPress={onAdd}
            style={{
              position: 'absolute',
              right: -6,
              bottom: -6,
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Box
              key={sent ? 'sent' : 'new'}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                backgroundColor: sent ? '#FF4400' : '#000',
                alignItems: 'center',
                justifyContent: 'center',
                ...(sent ? { animation: 'pop3 .5s ease-out' } : null),
              }}
            >
              <Icon name={sent ? 'check' : 'plus'} size={18} color={sent ? '#000' : '#fff'} />
            </Box>
          </Tap>
        )}
      </Box>
    </Box>
  );
}

/** 6 Who's going */
export class Guests extends Screen {
  override state: Sample = {
    friends: false,
    everyone: false,
    sent: {},
  };
  add = (id: string) => {
    this.setState({ sent: { ...this.state.sent, [id]: !this.state.sent[id] } });
  };
  renderVals() {
    const v = this._rvX() || {};
    const E = demo.curEv();
    const lamp = !E || E.lamp;
    Object.assign(v, {
      evWho: E?.ended ? 'Who went' : 'Who’s going',
      evAll: E?.ended ? 'Everyone' : 'All going',
      evImg: lamp ? 'img/poster-red-lamp.jpg' : E.img,
      evT: lamp ? 'RED LAMP' : '',
      evL: lamp ? '' : E.ttl || '',
      evF: lamp ? '' : E.tf || '',
      evPay: lamp,
      evN: lamp ? 'Red Lamp' : E.name,
      evBack: 'Back to ' + (lamp ? 'Red Lamp' : E.name),
      evV: lamp ? 'The Basement' : E.venue,
      evC: lamp ? '#A90A1F' : E.col,
      evG: lamp
        ? 'linear-gradient(180deg,#A90A1F 0,#7A0817 30%,#3A0610 64%,#000)'
        : 'linear-gradient(180deg,' + E.col + ',#000)',
    });
    return v;
  }
  _rvX() {
    const v: Sample = {
      all: !this.state.friends,
      friends: this.state.friends,
      goAll: () =>
        this.setState({
          friends: false,
        }),
      goFriends: () =>
        this.setState({
          friends: true,
        }),
    };
    v.people = shownOf(GOING, this.state.everyone);
    v.more = v.people.length < GOING.length;
    v.showEveryone = () =>
      this.setState({
        everyone: true,
      });
    v.room = v.more ? ROWS : Dimensions.get('window').height - safeTop(96) - ABOVE;
    return v;
  }
  override render() {
    const {
      all,
      evAll,
      evC,
      evF,
      evImg,
      evL,
      evT,
      evWho,
      friends,
      goAll,
      goFriends,
      more,
      people,
      room,
      showEveryone,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page background={evC}>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 640,
            overflow: 'hidden',
          }}
        >
          <Img
            src={evImg}
            at="50% 0"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
          <T
            oneLine
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 150,
              transform: 'scaleY(1.62)',
              transformOrigin: '50% 0',
              color: '#FFD9D0',
              fontFamily: 'SixCaps',
              fontSize: 206,
              lineHeight: 206,
              textAlign: 'center',
            }}
          >
            {evT}
          </T>
          <T
            quiet
            style={{
              position: 'absolute',
              left: 0,
              top: 150,
              width: 390,
              transform: 'scale(1.000)',
              transformOrigin: '0 0',
              color: '#fff',
              textAlign: 'center',
              ...lettering(evF),
            }}
          >
            {evL}
          </T>
        </Box>
        <Box
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(14,0,3,.66)',
          }}
        />
        <Box
          label={evWho}
          role="dialog"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingBottom: friends ? safeBottom(34) : 0,
            backgroundColor: '#1C0308',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingTop: 10,
            paddingHorizontal: 20,
            gap: 14,
            animation: 'sheet .5s cubic-bezier(.2,.8,.2,1) both',
          }}
        >
          <Box
            quiet
            style={{
              width: 44,
              height: 5,
              borderRadius: 3,
              backgroundColor: 'rgba(255,255,255,.35)',
              alignSelf: 'center',
            }}
          />
          <Box
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            <T
              heading
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 28,
                lineHeight: 30.8,
                fontWeight: '600',
                letterSpacing: -0.34,
              }}
            >
              {evWho}
            </T>
            <Tap
              label="Close"
              to="Event"
              back
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,.12)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="close" size={22} />
            </Tap>
          </Box>
          {all ? (
            <>
              <Box
                style={{
                  backgroundColor: 'rgba(255,255,255,.1)',
                  borderRadius: 24,
                  padding: 2,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  onPress={goAll}
                  on
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,.22)',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {evAll}
                  </T>
                </Tap>
                <Tap
                  onPress={goFriends}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 22,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#D9C3C6',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    Friends
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  height: room + safeBottom(34),
                  marginTop: 6,
                  marginHorizontal: -20,
                  transition: 'height .4s cubic-bezier(.2,.8,.2,1)',
                }}
              >
                <Scroll
                  style={{ flex: 1 }}
                  inside={{
                    paddingBottom: safeBottom(34),
                    paddingHorizontal: Math.min(20, (screenWidth() - SIZE * 3 - 16) / 2),
                  }}
                >
                  <Grid cols={3} rowGap={18} gap={8}>
                    {people.map((person: Person) => (
                      <Going
                        key={person.id}
                        person={person}
                        sent={!!this.state.sent[person.id]}
                        onAdd={() => {
                          this.add(person.id);
                        }}
                      />
                    ))}
                    {more ? (
                      <Box style={{ alignItems: 'center' }}>
                        <Tap
                          label="Show everyone"
                          onPress={showEveryone}
                          style={{ ...ROUND, backgroundColor: 'rgba(255,255,255,.1)' }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 22,
                              fontWeight: '600',
                              letterSpacing: -0.18,
                            }}
                          >
                            More
                          </T>
                        </Tap>
                      </Box>
                    ) : null}
                  </Grid>
                </Scroll>
              </Box>
            </>
          ) : null}
          {friends ? (
            <>
              <Box
                style={{
                  backgroundColor: 'rgba(255,255,255,.1)',
                  borderRadius: 24,
                  padding: 2,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  onPress={goAll}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 22,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#D9C3C6',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {evAll}
                  </T>
                </Tap>
                <Tap
                  onPress={goFriends}
                  on
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,.22)',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    Friends
                  </T>
                </Tap>
              </Box>
              <Grid
                cols={2}
                rowGap={22}
                gap={12}
                style={{
                  marginTop: 8,
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Img
                    src="img/person-kabir.jpg"
                    label="Kabir"
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                    }}
                  />
                  <Box>
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Kabir
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#D9C3C6',
                        textAlign: 'center',
                        fontSize: 14,
                      }}
                    >
                      Has a ticket
                    </T>
                  </Box>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Img
                    src="img/person-tara.jpg"
                    label="Tara"
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                    }}
                  />
                  <Box>
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Tara
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#D9C3C6',
                        textAlign: 'center',
                        fontSize: 14,
                      }}
                    >
                      Has a ticket
                    </T>
                  </Box>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Img
                    src="img/person-dev.jpg"
                    label="Dev"
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                    }}
                  />
                  <Box>
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Dev
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#D9C3C6',
                        textAlign: 'center',
                        fontSize: 14,
                      }}
                    >
                      Has a ticket
                    </T>
                  </Box>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Img
                    src="img/person-neil.jpg"
                    label="Neil"
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                    }}
                  />
                  <Box>
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Neil
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#D9C3C6',
                        textAlign: 'center',
                        fontSize: 14,
                      }}
                    >
                      On the guestlist
                    </T>
                  </Box>
                </Box>
              </Grid>
            </>
          ) : null}
        </Box>
      </Page>
    );
  }
}
