import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Deck, Field, Grid, Icon, Img, Page, T, Tap, Toast, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 15 Hosts */
export class Hosts extends Screen {
  _watchFollows: Sample;
  _stopFollows: Sample;
  renderVals() {
    const v = this._rvF() || {};
    Object.assign(v, this.toastVals());
    return v;
  }
  override state = {
    tab: 'V',
    i: {
      V: 1,
      H: 1,
    },
    searching: false,
    q: '',
    revision: 0,
  };
  _rvF() {
    const N: Sample = {
      kila: 'Kila Hall Camp',
      base: 'The Basement Koregaon Park',
      glass: 'Glasshouse Baner',
      sub: 'Substation Mundhwa',
      bunker: 'Bunker X Kharadi',
      river: 'Riverside Deck Kalyani Nagar',
      dist: 'District Club 9.6K followers',
      circle: 'THE C1RCLE 18.2K followers',
      aqua: 'Aqua Sundays 4.8K followers',
      afro: 'House of Afro 6.3K followers',
      mid: 'Midnight Club 5.1K followers',
    };
    const DECK: Sample = {
      V: ['kila', 'base', 'glass', 'sub'],
      H: ['dist', 'circle', 'aqua'],
    };
    if (!this._watchFollows) {
      this._watchFollows = () =>
        this.setState({
          revision: this.state.revision + 1,
        });
      this._stopFollows = demo.onFollow(this._watchFollows);
    }
    const { tab, i, searching }: Sample = this.state;
    const q = searching ? this.state.q.trim().toLowerCase() : '';
    const v: Sample = {};
    const go = (t: Sample, n: Sample) =>
      this.setState({
        i: {
          ...this.state.i,
          [t]: Math.max(0, Math.min(DECK[t].length - 1, n)),
        },
      });
    Object.keys(N).forEach((id) => {
      const on = demo.following(id);
      v['f_' + id] = on;
      v['n_' + id] = !on;
      v['t_' + id] = () => {
        demo.follow(id, !on);
        this._watchFollows();
      };
      v['r_' + id] = !!q && N[id].toLowerCase().includes(q);
    });
    ['V', 'H'].forEach((t) =>
      DECK[t].forEach((id: Sample, n: Sample) => {
        v['off_' + id] = n !== i[t];
        v['go_' + id] = () => {
          go(t, n);
        };
      }),
    );
    v.i = i;
    v.go = go;
    v.isV = tab === 'V';
    v.isH = tab === 'H';
    v.thumb = v.isV ? 0 : 100;
    v.cv = v.isV ? '#000' : '#C8C8C8';
    v.ch = v.isH ? '#000' : '#C8C8C8';
    v.goV = () =>
      this.setState({
        tab: 'V',
        searching: false,
        q: '',
      });
    v.goH = () =>
      this.setState({
        tab: 'H',
        searching: false,
        q: '',
      });
    v.searching = searching;
    v.closed = !searching;
    v.toggleSearch = () =>
      this.setState({
        searching: !searching,
        q: '',
      });
    v.type = (text: Sample) =>
      this.setState({
        q: text,
      });
    v.showV = !q && v.isV;
    v.showH = !q && v.isH;
    const hit = Object.keys(N).some((id) => v['r_' + id]);
    v.results = hit;
    v.none = !!q && !hit;
    return v;
  }
  override componentWillUnmount() {
    this._stopFollows?.();
  }
  override render() {
    const {
      i,
      go,
      ch,
      closed,
      cv,
      f_afro,
      f_aqua,
      f_base,
      f_bunker,
      f_circle,
      f_dist,
      f_glass,
      f_kila,
      f_mid,
      f_river,
      f_sub,
      goH,
      goV,
      go_aqua,
      go_base,
      go_circle,
      go_dist,
      go_glass,
      go_kila,
      go_sub,
      isH,
      isV,
      n_afro,
      n_aqua,
      n_base,
      n_bunker,
      n_circle,
      n_dist,
      n_glass,
      n_kila,
      n_mid,
      n_river,
      n_sub,
      none,
      off_aqua,
      off_base,
      off_circle,
      off_dist,
      off_glass,
      off_kila,
      off_sub,
      r_afro,
      r_aqua,
      r_base,
      r_bunker,
      r_circle,
      r_dist,
      r_glass,
      r_kila,
      r_mid,
      r_river,
      r_sub,
      results,
      searching,
      showH,
      showV,
      t_afro,
      t_aqua,
      t_base,
      t_bunker,
      t_circle,
      t_dist,
      t_glass,
      t_kila,
      t_mid,
      t_river,
      t_sub,
      thumb,
      toastKey,
      toastOn,
      toastT,
      toggleSearch,
      type,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page
        scroll
        foot={124}
        pinned={
          <>
            <Box
              blur={24}
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 22,
                height: 68,
                borderRadius: 34,
                backgroundColor: 'rgba(34,34,34,.8)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 8,
                zIndex: 20,
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <Tap
                to="Explore"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="compass" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Explore
                </T>
              </Tap>
              <Tap
                to="Hosts"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: 'rgba(255,255,255,.18)',
                }}
              >
                <Icon name="venue" size={22} color="#FF4400" weight={2} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Hosts
                </T>
              </Tap>
              <Tap
                to="Tickets"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="ticket" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Tickets
                </T>
              </Tap>
              <Tap
                to="Profile"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="person" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Profile
                </T>
              </Tap>
            </Box>
            {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
          </>
        }
      >
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 820,
            background:
              'radial-gradient(120% 62% at 50% 46%,rgba(255,68,0,.42),rgba(0,0,0,0) 100%)',
          }}
        />
        <Box
          style={{
            paddingTop: safeTop(56),
            paddingHorizontal: 16,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
          }}
        >
          <Tap
            label="Search venues and hosts"
            onPress={toggleSearch}
            expanded={searching}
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
            {closed ? <Icon name="search" size={21} /> : null}
            {searching ? <Icon name="close" size={21} /> : null}
          </Tap>
          <Box
            style={{
              padding: 3,
              borderRadius: 25,
              backgroundColor: 'rgba(255,255,255,.1)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
              flexDirection: 'row',
              flexShrink: 1,
            }}
          >
            <Box
              quiet
              style={{
                position: 'absolute',
                left: 3,
                top: 3,
                width: 100,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#fff',
                transform: `translateX(${thumb}px)`,
                transition: 'transform .34s cubic-bezier(.2,.9,.25,1)',
              }}
            />
            <Tap
              onPress={goV}
              on={isV}
              style={{
                width: 100,
                height: 44,
                borderRadius: 22,
                transition: 'color .25s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: cv,
                  fontSize: 15,
                  fontWeight: '600',
                  letterSpacing: -0.06,
                }}
              >
                Venues
              </T>
            </Tap>
            <Tap
              onPress={goH}
              on={isH}
              style={{
                width: 100,
                height: 44,
                borderRadius: 22,
                transition: 'color .25s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: ch,
                  fontSize: 15,
                  fontWeight: '600',
                  letterSpacing: -0.06,
                }}
              >
                Hosts
              </T>
            </Tap>
          </Box>
          <Tap
            label="Notifications"
            to="Notifications"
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
            <Icon name="bell" size={21} />
          </Tap>
        </Box>
        {searching ? (
          <Box
            style={{
              marginTop: 16,
              marginHorizontal: 16,
              height: 50,
              borderRadius: 25,
              backgroundColor: 'rgba(255,255,255,.12)',
              alignItems: 'center',
              paddingHorizontal: 17,
              flexDirection: 'row',
              boxSizing: 'content-box',
            }}
          >
            <Field
              label="Search"
              placeholder="Search venues and hosts"
              onChange={type}
              style={{
                flex: 1,
                color: '#fff',
                fontSize: 16,
                fontWeight: '400',
              }}
            />
          </Box>
        ) : null}
        <Box
          style={{
            marginTop: 30,
            gap: 42,
          }}
        >
          {showV ? (
            <>
              <Box
                style={{
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Featured{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      venues
                    </T>
                  </T>
                </Box>
                <Deck
                  index={i.V}
                  onIndex={(n) => {
                    go('V', n);
                  }}
                  top={4}
                >
                  <>
                    <Tap
                      to="VenueKila"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-gold-rush.jpg"
                        at="50% 30%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          2 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          Kila Hall
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          Camp
                        </T>
                      </Box>
                    </Tap>
                    {n_kila ? (
                      <Tap
                        label="Follow Kila Hall"
                        onPress={t_kila}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_kila ? (
                      <Tap
                        label="Unfollow Kila Hall"
                        onPress={t_kila}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_kila ? (
                      <Tap
                        label="Show Kila Hall"
                        onPress={go_kila}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                  <>
                    <Tap
                      to="VenueBasement"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-night-school.jpg"
                        at="50% 40%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          3 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          The Basement
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          Koregaon Park
                        </T>
                      </Box>
                    </Tap>
                    {n_base ? (
                      <Tap
                        label="Follow The Basement"
                        onPress={t_base}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_base ? (
                      <Tap
                        label="Unfollow The Basement"
                        onPress={t_base}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_base ? (
                      <Tap
                        label="Show The Basement"
                        onPress={go_base}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                  <>
                    <Tap
                      to="VenueGlasshouse"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-disco-inferno.jpg"
                        at="50% 0"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          4 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          Glasshouse
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          Baner
                        </T>
                      </Box>
                    </Tap>
                    {n_glass ? (
                      <Tap
                        label="Follow Glasshouse"
                        onPress={t_glass}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_glass ? (
                      <Tap
                        label="Unfollow Glasshouse"
                        onPress={t_glass}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_glass ? (
                      <Tap
                        label="Show Glasshouse"
                        onPress={go_glass}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                  <>
                    <Tap
                      to="VenueSubstation"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-laser-church.jpg"
                        at="50% 40%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          1 event
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          Substation
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          Mundhwa
                        </T>
                      </Box>
                    </Tap>
                    {n_sub ? (
                      <Tap
                        label="Follow Substation"
                        onPress={t_sub}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_sub ? (
                      <Tap
                        label="Unfollow Substation"
                        onPress={t_sub}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_sub ? (
                      <Tap
                        label="Show Substation"
                        onPress={go_sub}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                </Deck>
              </Box>
              <Box
                style={{
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    More{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      venues
                    </T>
                  </T>
                </Box>
                <Grid
                  cols={2}
                  gap={10}
                  style={{
                    paddingHorizontal: 16,
                  }}
                >
                  <Box
                    style={{
                      height: 236,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#0B0B0B',
                    }}
                  >
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-after-hours.jpg"
                        at="50% 40%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: 13,
                          height: 34,
                          paddingHorizontal: 13,
                          borderRadius: 17,
                          backgroundColor: '#0B0B0B',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          1 event
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 54,
                          bottom: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            lineHeight: 19.5,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          Bunker X
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          Kharadi
                        </T>
                      </Box>
                    </Box>
                    {n_bunker ? (
                      <Tap
                        label="Follow Bunker X"
                        onPress={t_bunker}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="plus" size={20} weight={2} />
                      </Tap>
                    ) : null}
                    {f_bunker ? (
                      <Tap
                        label="Unfollow Bunker X"
                        onPress={t_bunker}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                        </Box>
                      </Tap>
                    ) : null}
                  </Box>
                  <Box
                    style={{
                      height: 236,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#0B0B0B',
                    }}
                  >
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-blue-hour.jpg"
                        at="50% 60%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: 13,
                          height: 34,
                          paddingHorizontal: 13,
                          borderRadius: 17,
                          backgroundColor: '#0B0B0B',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          2 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 54,
                          bottom: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            lineHeight: 19.5,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          Riverside Deck
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          Kalyani Nagar
                        </T>
                      </Box>
                    </Box>
                    {n_river ? (
                      <Tap
                        label="Follow Riverside Deck"
                        onPress={t_river}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="plus" size={20} weight={2} />
                      </Tap>
                    ) : null}
                    {f_river ? (
                      <Tap
                        label="Unfollow Riverside Deck"
                        onPress={t_river}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                        </Box>
                      </Tap>
                    ) : null}
                  </Box>
                </Grid>
              </Box>
            </>
          ) : null}
          {showH ? (
            <>
              <Box
                style={{
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Featured{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      hosts
                    </T>
                  </T>
                </Box>
                <Deck
                  index={i.H}
                  onIndex={(n) => {
                    go('H', n);
                  }}
                  top={4}
                >
                  <>
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-neon-district.jpg"
                        at="50% 0"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          2 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          District Club
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          9.6K followers
                        </T>
                      </Box>
                    </Box>
                    {n_dist ? (
                      <Tap
                        label="Follow District Club"
                        onPress={t_dist}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_dist ? (
                      <Tap
                        label="Unfollow District Club"
                        onPress={t_dist}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_dist ? (
                      <Tap
                        label="Show District Club"
                        onPress={go_dist}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                  <>
                    <Tap
                      to="Host"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/crowd.jpg"
                        at="44% 22%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          3 events
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          THE C1RCLE
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          18.2K followers
                        </T>
                      </Box>
                    </Tap>
                    {n_circle ? (
                      <Tap
                        label="Follow THE C1RCLE"
                        onPress={t_circle}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_circle ? (
                      <Tap
                        label="Unfollow THE C1RCLE"
                        onPress={t_circle}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_circle ? (
                      <Tap
                        label="Show THE C1RCLE"
                        onPress={go_circle}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                  <>
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-blue-hour.jpg"
                        at="50% 60%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 28%,rgba(0,0,0,0) 40%,rgba(0,0,0,.94) 80%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          top: 14,
                          height: 32,
                          paddingHorizontal: 13,
                          borderRadius: 16,
                          backgroundColor: 'rgba(0,0,0,.72)',
                          alignItems: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          1 event
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 18,
                          right: 18,
                          bottom: 80,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 34,
                            lineHeight: 35.7,
                            fontWeight: '600',
                            letterSpacing: -0.61,
                          }}
                        >
                          Aqua Sundays
                        </T>
                        <T
                          style={{
                            marginTop: 5,
                            color: '#E0E0E0',
                            fontSize: 15,
                          }}
                        >
                          4.8K followers
                        </T>
                      </Box>
                    </Box>
                    {n_aqua ? (
                      <Tap
                        label="Follow Aqua Sundays"
                        onPress={t_aqua}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Follow
                        </T>
                      </Tap>
                    ) : null}
                    {f_aqua ? (
                      <Tap
                        label="Unfollow Aqua Sundays"
                        onPress={t_aqua}
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 14,
                          bottom: 14,
                          height: 52,
                          borderRadius: 26,
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          backgroundColor: '#1F1F1F',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={22} color="#FF4400" />
                        </Box>
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '600',
                            letterSpacing: -0.14,
                            flexShrink: 1,
                          }}
                        >
                          Following
                        </T>
                      </Tap>
                    ) : null}
                    {off_aqua ? (
                      <Tap
                        label="Show Aqua Sundays"
                        onPress={go_aqua}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    ) : null}
                  </>
                </Deck>
              </Box>
              <Box
                style={{
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    More{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      hosts
                    </T>
                  </T>
                </Box>
                <Grid
                  cols={2}
                  gap={10}
                  style={{
                    paddingHorizontal: 16,
                  }}
                >
                  <Box
                    style={{
                      height: 236,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#0B0B0B',
                    }}
                  >
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-house-of-afro-wide.jpg"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: 13,
                          height: 34,
                          paddingHorizontal: 13,
                          minWidth: 112,
                          borderRadius: 17,
                          backgroundColor: '#0B0B0B',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          1 event
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 54,
                          bottom: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            lineHeight: 19.5,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          House of Afro
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          6.3K followers
                        </T>
                      </Box>
                    </Box>
                    {n_afro ? (
                      <Tap
                        label="Follow House of Afro"
                        onPress={t_afro}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="plus" size={20} weight={2} />
                      </Tap>
                    ) : null}
                    {f_afro ? (
                      <Tap
                        label="Unfollow House of Afro"
                        onPress={t_afro}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                        </Box>
                      </Tap>
                    ) : null}
                  </Box>
                  <Box
                    style={{
                      height: 236,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#0B0B0B',
                    }}
                  >
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    >
                      <Img
                        src="img/poster-midnight-club-wide.jpg"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: '100%',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: 13,
                          height: 34,
                          paddingHorizontal: 13,
                          minWidth: 112,
                          borderRadius: 17,
                          backgroundColor: '#0B0B0B',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          1 event
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 54,
                          bottom: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            lineHeight: 19.5,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          Midnight Club
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          5.1K followers
                        </T>
                      </Box>
                    </Box>
                    {n_mid ? (
                      <Tap
                        label="Follow Midnight Club"
                        onPress={t_mid}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="plus" size={20} weight={2} />
                      </Tap>
                    ) : null}
                    {f_mid ? (
                      <Tap
                        label="Unfollow Midnight Club"
                        onPress={t_mid}
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 12,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: '#000',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            animation: 'pop .28s ease-out',
                          }}
                        >
                          <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                        </Box>
                      </Tap>
                    ) : null}
                  </Box>
                </Grid>
              </Box>
            </>
          ) : null}
          {results ? (
            <Grid
              cols={2}
              gap={10}
              style={{
                paddingHorizontal: 16,
              }}
            >
              {r_kila ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Tap
                    to="VenueKila"
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-gold-rush.jpg"
                      at="50% 30%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        2 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Kila Hall
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Camp
                      </T>
                    </Box>
                  </Tap>
                  {n_kila ? (
                    <Tap
                      label="Follow Kila Hall"
                      onPress={t_kila}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_kila ? (
                    <Tap
                      label="Unfollow Kila Hall"
                      onPress={t_kila}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_base ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Tap
                    to="VenueBasement"
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-night-school.jpg"
                      at="50% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        3 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        The Basement
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Koregaon Park
                      </T>
                    </Box>
                  </Tap>
                  {n_base ? (
                    <Tap
                      label="Follow The Basement"
                      onPress={t_base}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_base ? (
                    <Tap
                      label="Unfollow The Basement"
                      onPress={t_base}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_glass ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Tap
                    to="VenueGlasshouse"
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-disco-inferno.jpg"
                      at="50% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        4 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Glasshouse
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Baner
                      </T>
                    </Box>
                  </Tap>
                  {n_glass ? (
                    <Tap
                      label="Follow Glasshouse"
                      onPress={t_glass}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_glass ? (
                    <Tap
                      label="Unfollow Glasshouse"
                      onPress={t_glass}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_sub ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Tap
                    to="VenueSubstation"
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-laser-church.jpg"
                      at="50% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        1 event
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Substation
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Mundhwa
                      </T>
                    </Box>
                  </Tap>
                  {n_sub ? (
                    <Tap
                      label="Follow Substation"
                      onPress={t_sub}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_sub ? (
                    <Tap
                      label="Unfollow Substation"
                      onPress={t_sub}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_bunker ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-after-hours.jpg"
                      at="50% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        1 event
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Bunker X
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Kharadi
                      </T>
                    </Box>
                  </Box>
                  {n_bunker ? (
                    <Tap
                      label="Follow Bunker X"
                      onPress={t_bunker}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_bunker ? (
                    <Tap
                      label="Unfollow Bunker X"
                      onPress={t_bunker}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_river ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-blue-hour.jpg"
                      at="50% 60%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        2 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Riverside Deck
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        Kalyani Nagar
                      </T>
                    </Box>
                  </Box>
                  {n_river ? (
                    <Tap
                      label="Follow Riverside Deck"
                      onPress={t_river}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_river ? (
                    <Tap
                      label="Unfollow Riverside Deck"
                      onPress={t_river}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_dist ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-neon-district.jpg"
                      at="50% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        2 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        District Club
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        9.6K followers
                      </T>
                    </Box>
                  </Box>
                  {n_dist ? (
                    <Tap
                      label="Follow District Club"
                      onPress={t_dist}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_dist ? (
                    <Tap
                      label="Unfollow District Club"
                      onPress={t_dist}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_circle ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Tap
                    to="Host"
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/crowd.jpg"
                      at="44% 22%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        3 events
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        THE C1RCLE
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        18.2K followers
                      </T>
                    </Box>
                  </Tap>
                  {n_circle ? (
                    <Tap
                      label="Follow THE C1RCLE"
                      onPress={t_circle}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_circle ? (
                    <Tap
                      label="Unfollow THE C1RCLE"
                      onPress={t_circle}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_aqua ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-blue-hour.jpg"
                      at="50% 60%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,0) 35%,rgba(0,0,0,.9) 92%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        1 event
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Aqua Sundays
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        4.8K followers
                      </T>
                    </Box>
                  </Box>
                  {n_aqua ? (
                    <Tap
                      label="Follow Aqua Sundays"
                      onPress={t_aqua}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_aqua ? (
                    <Tap
                      label="Unfollow Aqua Sundays"
                      onPress={t_aqua}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_afro ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-house-of-afro-wide.jpg"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        minWidth: 112,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        1 event
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        House of Afro
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        6.3K followers
                      </T>
                    </Box>
                  </Box>
                  {n_afro ? (
                    <Tap
                      label="Follow House of Afro"
                      onPress={t_afro}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_afro ? (
                    <Tap
                      label="Unfollow House of Afro"
                      onPress={t_afro}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
              {r_mid ? (
                <Box
                  style={{
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                    }}
                  >
                    <Img
                      src="img/poster-midnight-club-wide.jpg"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: 13,
                        height: 34,
                        paddingHorizontal: 13,
                        minWidth: 112,
                        borderRadius: 17,
                        backgroundColor: '#0B0B0B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        1 event
                      </T>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 14,
                        right: 54,
                        bottom: 14,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 19.5,
                          fontWeight: '600',
                          letterSpacing: -0.2,
                        }}
                      >
                        Midnight Club
                      </T>
                      <T
                        lines={1}
                        style={{
                          marginTop: 3,
                          color: '#D6D6D6',
                          fontSize: 14,
                          lineHeight: 18.2,
                        }}
                      >
                        5.1K followers
                      </T>
                    </Box>
                  </Box>
                  {n_mid ? (
                    <Tap
                      label="Follow Midnight Club"
                      onPress={t_mid}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="plus" size={20} weight={2} />
                    </Tap>
                  ) : null}
                  {f_mid ? (
                    <Tap
                      label="Unfollow Midnight Club"
                      onPress={t_mid}
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 12,
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#000',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                        }}
                      >
                        <Icon name="check" size={20} color="#FF4400" weight={2.4} />
                      </Box>
                    </Tap>
                  ) : null}
                </Box>
              ) : null}
            </Grid>
          ) : null}
          {none ? (
            <Box>
              <EmptyState
                kind="slip"
                head="No results in Pune"
                text="Check the spelling, or clear the search."
                pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
              />
            </Box>
          ) : null}
        </Box>
      </Page>
    );
  }
}
