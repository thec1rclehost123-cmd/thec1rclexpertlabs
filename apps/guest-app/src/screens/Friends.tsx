import { ContactSync } from '@/screens/ContactSync';
import { Screen } from '@/screens/Screen';
import { Box, Field, Icon, Img, Page, Scroll, Shade, T, Tap, safeTop, openSettings } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 44 Friends */
export class Friends extends Screen {
  override state = {
    tab: null,
    q: '',
    find: '',
    gone: {},
    sheet: null,
    sure: false,
    req: {},
    asked: {
      arya: true,
    },
    sync: null,
    syncing: false,
    toast: null,
  };
  renderVals() {
    const pic = (k: Sample) =>
      'img/' +
      (
        {
          kabir: 'person-kabir.jpg',
          tara: 'person-tara.jpg',
          dev: 'person-dev.jpg',
          neil: 'person-neil.jpg',
          arya: 'person-arya.jpg',
          meher: 'person-meher.jpg',
          riya: 'person-riya.jpg',
          isha: 'person-isha.jpg',
          aarav: 'person-aayush.jpg',
        } as Sample
      )[k];
    const seg = (v: Sample, k: Sample, on: Sample) => {
      v[k] = on;
      v[k + 'Bg'] = on ? '#fff' : 'transparent';
      v[k + 'C'] = on ? '#000' : '#C8C8C8';
    };
    const s: Sample = this.state;
    const p: Sample = this.props;
    const tab = s.tab || p.tab || 'friends';
    const sync: Sample = s.sync || (p.contacts === 'off' ? 'off' : null);
    const v: Sample = {};
    const set = (x: Sample) => () => this.setState(x);
    const EV: Sample = {
      lamp: ['Red Lamp', 'Sat, 19 Dec', 'img/poster-red-lamp.jpg'],
      laser: ['Laser Church', 'Fri, 18 Dec', 'img/poster-laser-church.jpg'],
    };
    const F = [
      ['kabir', 'Kabir', '12 friends in common', 'lamp'],
      ['tara', 'Tara', '9 friends in common', 'lamp'],
      ['dev', 'Dev', '7 friends in common', 'lamp'],
      ['neil', 'Neil', '4 friends in common', 'laser'],
    ];
    if (s.req.meher === 'yes') F.push(['meher', 'Meher', '5 friends in common', 'laser']);
    const q = s.q.trim().toLowerCase();
    v.mine = F.filter(([k, n]: Sample) => !s.gone[k] && (!q || n.toLowerCase().includes(q))).map(
      ([k, n, h, e]: Sample) => ({
        n,
        s: h,
        pic: pic(k),
        ev: EV[e][0],
        when: EV[e][1].split(',')[0],
        poster: EV[e][2],
        lab: n + ', going to ' + EV[e][0],
        open: set({
          sheet: k,
          sure: false,
        }),
      }),
    );
    v.nobody = !!q && !v.mine.length;
    v.q = s.q;
    v.typeQ = (text: Sample) =>
      this.setState({
        q: text,
      });
    seg(v, 'tF', tab === 'friends');
    seg(v, 'tR', tab === 'req');
    seg(v, 'tN', tab === 'find');
    v.goF = set({
      tab: 'friends',
    });
    v.goR = set({
      tab: 'req',
    });
    v.goN = set({
      tab: 'find',
    });
    const reply = (k: Sample, a: Sample) => () =>
      this.setState({
        req: {
          ...s.req,
          [k]: a,
        },
      });
    v.incoming = [
      ['meher', 'Meher', '6 friends in common'],
      ['riya', 'Riya', '2 friends in common'],
    ].map(([k, n, x]: Sample) => ({
      n,
      s: x,
      pic: pic(k),
      ask: !s.req[k],
      done: !!s.req[k],
      doneT: s.req[k] === 'yes' ? 'You’re friends now' : 'Hidden. ' + n + ' won’t be told.',
      yes: reply(k, 'yes'),
      no: reply(k, 'no'),
    }));
    v.noIn = false;
    const add = (k: Sample, n: Sample, x: Sample, friend: Sample = false) => {
      const on = !!s.asked[k];
      return friend
        ? {
            n,
            s: x,
            pic: pic(k),
            on: true,
            l: 'Friends',
            bg: '#1A1A1A',
            c: '#B0B0B0',
            go: () => undefined,
          }
        : {
            n,
            s: x,
            pic: pic(k),
            on,
            l: on ? 'Requested' : 'Add friend',
            bg: on ? '#262626' : '#FF6B3F',
            c: on ? '#fff' : '#000',
            go: () =>
              this.setState({
                asked: {
                  ...s.asked,
                  [k]: !on,
                },
              }),
          };
    };
    v.outgoing = [add('arya', 'Arya', 'Asked 2 days ago')].map((r) => ({
      ...r,
      l: s.asked.arya ? 'Cancel' : 'Add friend',
      bg: s.asked.arya ? '#262626' : '#FF6B3F',
      c: s.asked.arya ? '#fff' : '#000',
      s: s.asked.arya ? 'Asked 2 days ago' : 'Request cancelled',
    }));
    const ALL = [
      ['arya', 'Arya', '3 friends in common'],
      ['meher', 'Meher', '5 friends in common'],
      ['riya', 'Riya', '2 friends in common'],
      ['isha', 'Isha', '6 friends in common'],
      ['kabir', 'Kabir', '12 friends in common'],
      ['tara', 'Tara', '9 friends in common'],
      ['dev', 'Dev', '7 friends in common'],
      ['neil', 'Neil', '4 friends in common'],
    ];
    const f = s.find.toLowerCase();
    const isF = (k: Sample) =>
      (['kabir', 'tara', 'dev', 'neil'].includes(k) && !s.gone[k]) ||
      (k === 'meher' && s.req.meher === 'yes');
    v.find = s.find;
    v.hasFind = !!f;
    v.findRing = f ? '#FF4400' : 'transparent';
    v.typeFind = (text: Sample) =>
      this.setState({
        find: text.replace(/^\s+/, '').slice(0, 30),
      });
    v.hits = ALL.filter(([n]: Sample) => n.toLowerCase().startsWith(f.trim())).map(([k, n, h]) =>
      add(k, n, h, isF(k)),
    );
    v.noHits = !!f && !v.hits.length;
    v.ask = !sync && !f;
    v.synced = sync === 'on' && !f;
    v.denied = sync === 'off' && !f;
    v.settings = openSettings;
    v.book = [
      ['riya', 'Riya', 'Saved as Riya College'],
      ['isha', 'Isha', 'Saved as Isha M'],
    ].map(([k, n, x]) => add(k, n, x, false));
    v.sync = set({
      syncing: true,
    });
    v.syncing = s.syncing;
    v.allow = () =>
      this.setState({
        syncing: false,
        sync: 'on',
      });
    v.skip = () =>
      this.setState({
        syncing: false,
      });
    const k = s.sheet;
    const me: Sample = F.find((r) => r[0] === k) || F[0];
    v.sheet = !!k;
    v.sure = s.sure;
    v.opts = !s.sure;
    v.sh = {
      block: 'Block ' + me[1],
      n: me[1],
      h: me[2],
      pic: pic(me[0]),
      ev: EV[me[3]][0],
      when: EV[me[3]][1],
    };
    v.shut = set({
      sheet: null,
    });
    v.askSure = set({
      sure: true,
    });
    v.unsure = set({
      sure: false,
    });
    v.drop = () =>
      this.setState({
        sheet: null,
        gone: {
          ...s.gone,
          [k]: true,
        },
        toast: k,
      });
    v.toast = !!s.toast;
    v.toastT = s.toast ? 'Removed ' + s.toast[0].toUpperCase() + s.toast.slice(1) : '';
    v.undo = () =>
      this.setState({
        gone: {
          ...s.gone,
          [s.toast]: false,
        },
        toast: null,
      });
    v.alone = true;
    v.inside = false;
    return v;
  }
  override render() {
    const {
      allow,
      alone,
      ask,
      askSure,
      back,
      book,
      denied,
      drop,
      find,
      findRing,
      goF,
      goN,
      goR,
      hasFind,
      hits,
      incoming,
      inside,
      mine,
      noHits,
      noIn,
      nobody,
      opts,
      outgoing,
      q,
      settings,
      sh,
      sheet,
      shut,
      skip,
      sure,
      sync,
      synced,
      syncing,
      tF,
      tFBg,
      tFC,
      tN,
      tNBg,
      tNC,
      tR,
      tRBg,
      tRC,
      toast,
      toastT,
      typeFind,
      typeQ,
      undo,
      unsure,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Scroll
          style={{
            position: 'absolute',
            inset: 0,
          }}
          inside={{
            paddingBottom: 110,
          }}
        >
          <Box
            style={{
              paddingTop: safeTop(54),
              paddingHorizontal: 16,
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            {alone ? (
              <Tap
                label="Back to my profile"
                to="Profile"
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
            ) : null}
            {inside ? (
              <Tap
                label="Back to my profile"
                onPress={back}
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
            ) : null}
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
              Friends
            </T>
            <Box
              quiet
              style={{
                width: 44,
              }}
            />
          </Box>
          <Box
            role="tablist"
            style={{
              backgroundColor: '#1A1A1A',
              borderRadius: 26,
              padding: 4,
              marginTop: 20,
              marginHorizontal: 16,
              flexDirection: 'row',
            }}
          >
            <Tap
              onPress={goF}
              on={tF}
              role="tab"
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: tFBg,
                transition: 'background .2s,color .2s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: tFC,
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Friends
              </T>
            </Tap>
            <Tap
              onPress={goR}
              on={tR}
              role="tab"
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: tRBg,
                transition: 'background .2s,color .2s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: tRC,
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Requests
              </T>
            </Tap>
            <Tap
              onPress={goN}
              on={tN}
              role="tab"
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: tNBg,
                transition: 'background .2s,color .2s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: tNC,
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Find
              </T>
            </Tap>
          </Box>
          <Box
            style={{
              paddingHorizontal: 16,
            }}
          >
            {tF ? (
              <>
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    height: 52,
                    marginTop: 20,
                    paddingHorizontal: 18,
                    borderRadius: 26,
                    backgroundColor: '#1A1A1A',
                    flexDirection: 'row',
                    boxSizing: 'content-box',
                  }}
                >
                  <Icon name="search" size={20} color="#B0B0B0" />
                  <Field
                    label="Search your friends"
                    placeholderColor="#8C8C8C"
                    inputMode="search"
                    placeholder="Search your friends"
                    value={q}
                    onChange={typeQ}
                    style={{
                      flex: 1,
                      height: 52,
                      color: '#fff',
                      fontSize: 17,
                    }}
                  />
                </Box>
                <T
                  heading
                  style={{
                    marginTop: 28,
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  Out this week
                </T>
                <Box
                  style={{
                    marginTop: 6,
                  }}
                >
                  {mine.map((p: Sample, i: Sample) => (
                    <Tap
                      key={i}
                      label={p.lab}
                      onPress={p.open}
                      style={{
                        width: '100%',
                        alignItems: 'center',
                        gap: 14,
                        minHeight: 80,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.1)',
                        flexDirection: 'row',
                      }}
                    >
                      <Img
                        src={p.pic}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                        }}
                      />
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
                            fontWeight: '600',
                            letterSpacing: -0.1,
                          }}
                        >
                          {p.n}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 2,
                            overflow: 'hidden',
                            color: '#B0B0B0',
                            textAlign: 'left',
                            fontSize: 15,
                          }}
                        >
                          {p.s}
                        </T>
                      </Box>
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 10,
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            flexShrink: 1,
                            color: '#C8C8C8',
                            textAlign: 'right',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          {p.ev}
                          {'\n'}
                          {p.when}
                        </T>
                        <Img
                          src={p.poster}
                          at="50% 20%"
                          style={{
                            width: 38,
                            height: 50,
                            borderRadius: 8,
                          }}
                        />
                      </Box>
                    </Tap>
                  ))}
                </Box>
                {nobody ? (
                  <T
                    style={{
                      marginTop: 20,
                      color: '#B0B0B0',
                      fontSize: 16,
                    }}
                  >
                    No friends called “{q}”. Try Find to look for anyone on the app.
                  </T>
                ) : null}
              </>
            ) : null}
            {tR ? (
              <>
                <T
                  heading
                  style={{
                    marginTop: 28,
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  Asking to be friends
                </T>
                <Box
                  style={{
                    marginTop: 6,
                  }}
                >
                  {incoming.map((p: Sample, i: Sample) => (
                    <Box
                      key={i}
                      style={{
                        gap: 14,
                        paddingVertical: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.1)',
                        flexDirection: 'row',
                      }}
                    >
                      <Img
                        src={p.pic}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                        }}
                      />
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <Box>
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 17,
                              fontWeight: '600',
                              letterSpacing: -0.1,
                            }}
                          >
                            {p.n}
                          </T>
                          <T
                            lines={1}
                            style={{
                              marginTop: 2,
                              overflow: 'hidden',
                              color: '#B0B0B0',
                              fontSize: 15,
                            }}
                          >
                            {p.s}
                          </T>
                        </Box>
                        {p.ask ? (
                          <Box
                            style={{
                              gap: 8,
                              marginTop: 10,
                              flexDirection: 'row',
                            }}
                          >
                            <Tap
                              onPress={p.yes}
                              style={{
                                height: 44,
                                paddingHorizontal: 18,
                                borderRadius: 22,
                                backgroundColor: '#fff',
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                            >
                              <T
                                style={{
                                  color: '#000',
                                  fontSize: 15,
                                  fontWeight: '600',
                                }}
                              >
                                Accept
                              </T>
                            </Tap>
                            <Tap
                              onPress={p.no}
                              style={{
                                height: 44,
                                paddingHorizontal: 18,
                                borderRadius: 22,
                                backgroundColor: '#262626',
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
                                Not now
                              </T>
                            </Tap>
                          </Box>
                        ) : null}
                        {p.done ? (
                          <Box
                            role="status"
                            style={{
                              alignItems: 'center',
                              height: 44,
                              marginTop: 10,
                              flexDirection: 'row',
                            }}
                          >
                            <T
                              style={{
                                color: '#C8C8C8',
                                fontSize: 15,
                                fontWeight: '600',
                                flexShrink: 1,
                              }}
                            >
                              {p.doneT}
                            </T>
                          </Box>
                        ) : null}
                      </Box>
                    </Box>
                  ))}
                  {noIn ? (
                    <Box>
                      <EmptyState
                        kind="slip"
                        head="No friend requests"
                        text="When someone adds you, it will appear here."
                        pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
                      />
                    </Box>
                  ) : null}
                </Box>
                <T
                  heading
                  style={{
                    marginTop: 36,
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  You asked
                </T>
                <Box
                  style={{
                    marginTop: 6,
                  }}
                >
                  {outgoing.map((p: Sample, i: Sample) => (
                    <Box
                      key={i}
                      style={{
                        alignItems: 'center',
                        gap: 14,
                        minHeight: 76,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.1)',
                        flexDirection: 'row',
                      }}
                    >
                      <Img
                        src={p.pic}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                        }}
                      />
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.1,
                          }}
                        >
                          {p.n}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 2,
                            overflow: 'hidden',
                            color: '#B0B0B0',
                            fontSize: 15,
                          }}
                        >
                          {p.s}
                        </T>
                      </Box>
                      <Tap
                        onPress={p.go}
                        on={p.on}
                        style={{
                          height: 44,
                          paddingHorizontal: 18,
                          borderRadius: 22,
                          background: p.bg,
                          transition: 'background .2s,color .2s',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <T
                          style={{
                            color: p.c,
                            fontSize: 15,
                            fontWeight: '600',
                          }}
                        >
                          {p.l}
                        </T>
                      </Tap>
                    </Box>
                  ))}
                </Box>
              </>
            ) : null}
            {tN ? (
              <>
                <Box
                  style={{
                    alignItems: 'center',
                    height: 56,
                    marginTop: 20,
                    paddingHorizontal: 20,
                    borderRadius: 28,
                    backgroundColor: '#1A1A1A',
                    boxShadow: `inset 0 0 0 2px ${findRing}`,
                    flexDirection: 'row',
                    boxSizing: 'content-box',
                  }}
                >
                  <Field
                    label="Find people by name"
                    placeholderColor="#8C8C8C"
                    autoCapitalize="words"
                    placeholder="Search by name"
                    value={find}
                    onChange={typeFind}
                    style={{
                      flex: 1,
                      height: 56,
                      color: '#fff',
                      fontSize: 17,
                    }}
                  />
                </Box>
                {hasFind ? (
                  <>
                    <Box
                      style={{
                        marginTop: 6,
                      }}
                    >
                      {hits.map((p: Sample, i: Sample) => (
                        <Box
                          key={i}
                          style={{
                            alignItems: 'center',
                            gap: 14,
                            minHeight: 76,
                            borderBottomWidth: 1,
                            borderBottomColor: 'rgba(255,255,255,.1)',
                            flexDirection: 'row',
                          }}
                        >
                          <Img
                            src={p.pic}
                            style={{
                              width: 56,
                              height: 56,
                              borderRadius: '50%',
                            }}
                          />
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#fff',
                                fontSize: 17,
                                fontWeight: '600',
                                letterSpacing: -0.1,
                              }}
                            >
                              {p.n}
                            </T>
                            <T
                              lines={1}
                              style={{
                                marginTop: 2,
                                overflow: 'hidden',
                                color: '#B0B0B0',
                                fontSize: 15,
                              }}
                            >
                              {p.s}
                            </T>
                          </Box>
                          <Tap
                            onPress={p.go}
                            on={p.on}
                            style={{
                              height: 44,
                              paddingHorizontal: 18,
                              borderRadius: 22,
                              background: p.bg,
                              transition: 'background .2s,color .2s',
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}
                          >
                            <T
                              style={{
                                color: p.c,
                                fontSize: 15,
                                fontWeight: '600',
                              }}
                            >
                              {p.l}
                            </T>
                          </Tap>
                        </Box>
                      ))}
                    </Box>
                    {noHits ? (
                      <Box>
                        <EmptyState
                          kind="slip"
                          head="No one found"
                          text="Check the spelling, or invite them by phone number."
                          pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
                        />
                      </Box>
                    ) : null}
                  </>
                ) : null}
                {ask ? (
                  <Box
                    style={{
                      marginTop: 28,
                      borderRadius: 24,
                      backgroundColor: '#141414',
                      paddingVertical: 22,
                      paddingHorizontal: 20,
                    }}
                  >
                    <Box
                      style={{
                        paddingLeft: 6,
                        flexDirection: 'row',
                      }}
                    >
                      <Img
                        src="img/person-riya.jpg"
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          marginLeft: -10,
                          boxShadow: '0 0 0 3px #141414',
                        }}
                      />
                      <Img
                        src="img/person-isha.jpg"
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          marginLeft: -10,
                          boxShadow: '0 0 0 3px #141414',
                        }}
                      />
                      <Img
                        src="img/person-meher.jpg"
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          marginLeft: -10,
                          boxShadow: '0 0 0 3px #141414',
                        }}
                      />
                    </Box>
                    <T
                      heading
                      style={{
                        marginTop: 16,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      Find friends from your contacts
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        color: '#B0B0B0',
                        fontSize: 15,
                        lineHeight: 21.8,
                      }}
                    >
                      Numbers become codes on your phone before we check them.
                    </T>
                    <Tap
                      onPress={sync}
                      style={{
                        width: '100%',
                        borderRadius: 30,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        backgroundColor: '#FF6B3F',
                        boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                        marginTop: 18,
                        height: 56,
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
                        Look through my contacts
                      </T>
                    </Tap>
                  </Box>
                ) : null}
                {synced ? (
                  <>
                    <T
                      heading
                      style={{
                        marginTop: 32,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      In your contacts
                    </T>
                    <Box
                      style={{
                        marginTop: 6,
                      }}
                    >
                      {book.map((p: Sample, i: Sample) => (
                        <Box
                          key={i}
                          style={{
                            alignItems: 'center',
                            gap: 14,
                            minHeight: 76,
                            borderBottomWidth: 1,
                            borderBottomColor: 'rgba(255,255,255,.1)',
                            flexDirection: 'row',
                          }}
                        >
                          <Img
                            src={p.pic}
                            style={{
                              width: 56,
                              height: 56,
                              borderRadius: '50%',
                            }}
                          />
                          <Box
                            style={{
                              flex: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#fff',
                                fontSize: 17,
                                fontWeight: '600',
                                letterSpacing: -0.1,
                              }}
                            >
                              {p.n}
                            </T>
                            <T
                              lines={1}
                              style={{
                                marginTop: 2,
                                overflow: 'hidden',
                                color: '#B0B0B0',
                                fontSize: 15,
                              }}
                            >
                              {p.s}
                            </T>
                          </Box>
                          <Tap
                            onPress={p.go}
                            on={p.on}
                            style={{
                              height: 44,
                              paddingHorizontal: 18,
                              borderRadius: 22,
                              background: p.bg,
                              transition: 'background .2s,color .2s',
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}
                          >
                            <T
                              style={{
                                color: p.c,
                                fontSize: 15,
                                fontWeight: '600',
                              }}
                            >
                              {p.l}
                            </T>
                          </Tap>
                        </Box>
                      ))}
                    </Box>
                    <T
                      style={{
                        marginTop: 14,
                        color: '#A8A8A8',
                        fontSize: 15,
                        lineHeight: 21.8,
                      }}
                    >
                      Kabir and Tara are in your contacts too. You’re already friends.
                    </T>
                  </>
                ) : null}
                {denied ? (
                  <Box
                    style={{
                      marginTop: 28,
                      borderRadius: 24,
                      backgroundColor: '#141414',
                      paddingVertical: 22,
                      paddingHorizontal: 20,
                    }}
                  >
                    <Box
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        backgroundColor: '#262626',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="lock" size={22} color="#FF6A33" />
                    </Box>
                    <T
                      heading
                      style={{
                        marginTop: 16,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      Contacts are off for THE C1RCLE
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        color: '#B0B0B0',
                        fontSize: 15,
                        lineHeight: 21.8,
                      }}
                    >
                      Turn them on in your phone’s settings, or search by name above.
                    </T>
                    <Tap
                      onPress={settings}
                      style={{
                        width: '100%',
                        borderRadius: 30,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        backgroundColor: '#fff',
                        marginTop: 18,
                        height: 56,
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
                        Open phone settings
                      </T>
                    </Tap>
                  </Box>
                ) : null}
              </>
            ) : null}
          </Box>
        </Scroll>
        {sheet ? (
          <>
            <Shade
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
                zIndex: 30,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label={sh.n}
              role="dialog"
              style={{
                position: 'absolute',
                zIndex: 31,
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
              {sure ? (
                <>
                  <T
                    heading
                    style={{
                      marginTop: 22,
                      color: '#fff',
                      fontSize: 28,
                      lineHeight: 31.4,
                      fontWeight: '600',
                      letterSpacing: -0.34,
                    }}
                  >
                    Remove {sh.n}?
                  </T>
                  <T
                    style={{
                      marginTop: 10,
                      color: '#C8C8C8',
                      fontSize: 17,
                      lineHeight: 24.7,
                    }}
                  >
                    We won’t tell them. You’ll stop showing up first in each other’s Who’s going.
                  </T>
                  <Box
                    style={{
                      gap: 10,
                      marginTop: 28,
                    }}
                  >
                    <Tap
                      onPress={drop}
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
                        Remove
                      </T>
                    </Tap>
                    <Tap
                      onPress={unsure}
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
                          flexShrink: 1,
                        }}
                      >
                        Keep {sh.n}
                      </T>
                    </Tap>
                  </Box>
                </>
              ) : null}
              {opts ? (
                <>
                  <Box
                    style={{
                      alignItems: 'center',
                      marginTop: 22,
                    }}
                  >
                    <Img
                      src={sh.pic}
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: '50%',
                      }}
                    />
                    <T
                      heading
                      style={{
                        marginTop: 14,
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 28,
                        lineHeight: 31.4,
                        fontWeight: '600',
                        letterSpacing: -0.34,
                      }}
                    >
                      {sh.n}
                    </T>
                    <T
                      style={{
                        marginTop: 4,
                        color: '#B0B0B0',
                        textAlign: 'center',
                        fontSize: 15,
                      }}
                    >
                      {sh.h}
                    </T>
                    <T
                      style={{
                        marginTop: 14,
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 16,
                      }}
                    >
                      Going to{' '}
                      <T
                        style={{
                          fontWeight: '600',
                        }}
                      >
                        {sh.ev}
                      </T>
                      , {sh.when}
                    </T>
                  </Box>
                  <Box
                    style={{
                      gap: 10,
                      marginTop: 26,
                    }}
                  >
                    <Tap
                      onPress={askSure}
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
                        Remove friend
                      </T>
                    </Tap>
                    <Tap
                      to="Block"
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
                        {sh.block}
                      </T>
                    </Tap>
                  </Box>
                </>
              ) : null}
            </Box>
          </>
        ) : null}
        {toast ? (
          <Box
            role="status"
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 32,
              zIndex: 25,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#fff',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingRight: 8,
              paddingLeft: 24,
              animation: 'toast2 .3s ease-out both',
              flexDirection: 'row',
              boxSizing: 'content-box',
            }}
          >
            <T
              style={{
                flexShrink: 1,
                color: '#000',
                fontSize: 16,
                fontWeight: '600',
              }}
            >
              {toastT}
            </T>
            <Tap
              onPress={undo}
              style={{
                height: 44,
                paddingHorizontal: 18,
                borderRadius: 22,
                backgroundColor: '#000',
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
                Undo
              </T>
            </Tap>
          </Box>
        ) : null}
        {syncing ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 40,
              backgroundColor: '#000',
              overflow: 'hidden',
            }}
          >
            <ContactSync allow={allow} skip={skip} />
          </Box>
        ) : null}
      </Page>
    );
  }
}
