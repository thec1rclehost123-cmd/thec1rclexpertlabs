import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, T, Tap, lettering } from '@/ui';

import type { Sample } from '@/data/demo';

/** 6 Who's going */
export class Guests extends Screen {
  override state: Sample = {
    friends: false,
    sent: {},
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
    ['arya', 'meher', 'riya', 'isha'].forEach((n) => {
      const s = !!this.state.sent[n];
      v['sent_' + n] = s;
      v['new_' + n] = !s;
      v['add_' + n] = () =>
        this.setState({
          sent: {
            ...this.state.sent,
            [n]: !s,
          },
        });
    });
    return v;
  }
  override render() {
    const {
      add_arya,
      add_isha,
      add_meher,
      add_riya,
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
      new_arya,
      new_isha,
      new_meher,
      new_riya,
      sent_arya,
      sent_isha,
      sent_meher,
      sent_riya,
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
            top: 262,
            bottom: 0,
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
              <Grid
                cols={3}
                rowGap={18}
                gap={8}
                style={{
                  marginTop: 6,
                }}
              >
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Tap
                      to="UserProfile"
                      style={{
                        borderRadius: '50%',
                      }}
                    >
                      <Img
                        src="img/person-arya.jpg"
                        label="Arya"
                        style={{
                          width: 104,
                          height: 104,
                          borderRadius: '50%',
                        }}
                      />
                    </Tap>
                    <Tap
                      label="Add Arya as a friend"
                      onPress={add_arya}
                      style={{
                        position: 'absolute',
                        right: -6,
                        bottom: -6,
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      {new_arya ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#000',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="plus" size={18} />
                        </Box>
                      ) : null}
                      {sent_arya ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#FF4400',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="check" size={18} color="#000" />
                        </Box>
                      ) : null}
                    </Tap>
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-kabir.jpg"
                      label="Kabir"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-meher.jpg"
                      label="Meher"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                    <Tap
                      label="Add Meher as a friend"
                      onPress={add_meher}
                      style={{
                        position: 'absolute',
                        right: -6,
                        bottom: -6,
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      {new_meher ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#000',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="plus" size={18} />
                        </Box>
                      ) : null}
                      {sent_meher ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#FF4400',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="check" size={18} color="#000" />
                        </Box>
                      ) : null}
                    </Tap>
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-riya.jpg"
                      label="Riya"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                    <Tap
                      label="Add Riya as a friend"
                      onPress={add_riya}
                      style={{
                        position: 'absolute',
                        right: -6,
                        bottom: -6,
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      {new_riya ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#000',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="plus" size={18} />
                        </Box>
                      ) : null}
                      {sent_riya ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#FF4400',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="check" size={18} color="#000" />
                        </Box>
                      ) : null}
                    </Tap>
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-dev.jpg"
                      label="Dev"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-tara.jpg"
                      label="Tara"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-isha.jpg"
                      label="Isha"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                    <Tap
                      label="Add Isha as a friend"
                      onPress={add_isha}
                      style={{
                        position: 'absolute',
                        right: -6,
                        bottom: -6,
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      {new_isha ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#000',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="plus" size={18} />
                        </Box>
                      ) : null}
                      {sent_isha ? (
                        <Box
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            backgroundColor: '#FF4400',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="check" size={18} color="#000" />
                        </Box>
                      ) : null}
                    </Tap>
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                    }}
                  >
                    <Img
                      src="img/person-neil.jpg"
                      label="Neil"
                      style={{
                        width: 104,
                        height: 104,
                        borderRadius: '50%',
                      }}
                    />
                  </Box>
                </Box>
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 104,
                      height: 104,
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255,255,255,.1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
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
                  </Box>
                </Box>
              </Grid>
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
                      width: 136,
                      height: 136,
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
                      width: 136,
                      height: 136,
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
                      width: 136,
                      height: 136,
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
                      width: 136,
                      height: 136,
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
