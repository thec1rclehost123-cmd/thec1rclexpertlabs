import * as React from 'react';

import { problemWith } from '@/data/codes';
import { demo } from '@/data/demo';
import { EV, SPOT, PAST, SK } from '@/data/events';
import { nav } from '@/nav/nav';
import { Artist } from '@/screens/Artist';
import { Screen } from '@/screens/Screen';
import { Tiers } from '@/screens/Tiers';
import {
  Box,
  Cta,
  GradientText,
  Grid,
  Icon,
  Img,
  Layer,
  Page,
  Scroll,
  ShareSheet,
  T,
  Tap,
  Toast,
  calm,
  lettering,
  safeBottom,
  safeTop,
} from '@/ui';

import type { Sample } from '@/data/demo';
import type { ScrollViewInstance } from 'react-native';

/** Nights that are on, but can't be booked right now. */
const NOTICES: Record<string, readonly [string, string]> = {
  postponed: [
    'This night is postponed',
    'The host will set a new date. If you have a ticket, it’s safe and moves with the night.',
  ],
  paused: ['Ticket sales are paused', 'The host has stopped sales for now. Check back soon.'],
  soon: [
    'Tickets aren’t on sale yet',
    'Sales open tomorrow at 6 PM. Save this night so you can find it again.',
  ],
  held: [
    'Every ticket is in someone’s cart',
    'If they don’t finish paying, the tickets come back here.',
  ],
};

/** 2 Event page */
export class Event extends Screen {
  t2: Sample;
  top = React.createRef<ScrollViewInstance>();
  override state: Sample = {
    menu: false,
    saved: false,
    more: false,
    step: '',
  };
  /** A link can carry a promoter's code. One that can't be used is only a toast. */
  override componentDidMount() {
    const problem = this.props.code ? problemWith(this.props.code) : null;
    if (problem) this.toast(problem.title, true);
  }
  override componentWillUnmount() {
    clearTimeout(this.t2);
  }
  fill = () => {
    if (this.state.step) return;
    if (calm())
      return this.setState({
        step: 'open',
      });
    this.setState({
      step: 'fill',
    });
    this.t2 = setTimeout(
      () =>
        this.setState({
          step: 'open',
        }),
      900,
    );
  };
  close = () =>
    this.setState({
      step: '',
    });
  renderVals() {
    const v = this._rvE();
    demo.shown[v.e.id] = v.e;
    return v;
  }
  _rvE() {
    const p: Sample = this.props;
    const more = this.state.more;
    const hosted = p.separateHost ?? true;
    const pe = p.ev;
    const A: Sample = {
      redroom: 'room',
      nosig: 'signal',
    };
    const id0 = this.state.pick || (typeof pe === 'string' ? pe : pe?.id) || 'lamp';
    const id = A[id0] || id0;
    const e = PAST[id] || EV[id] || EV.lamp;
    const free = !e.price;
    const status = (this.state.status || p.status || 'sale') as string;
    const dk = (h: Sample, k: Sample) => {
      const n = parseInt(h.slice(1), 16);
      const f = (x: Sample) =>
        Math.round(x * k)
          .toString(16)
          .padStart(2, '0');
      return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
    };
    const rgb = (h: Sample) => {
      const n = parseInt(h.slice(1), 16);
      return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    };
    const rs = (x: Sample) => '\u20B9' + x.toLocaleString('en-IN');
    const pick = (k: Sample) => () => {
      this.setState({
        pick: k,
        more: false,
        rsvp: false,
      });
      this.top.current?.scrollTo({ y: 0, animated: !calm() });
    };
    const order = [
      'lamp',
      'room',
      'signal',
      'midnight',
      'eclipse',
      'laser',
      'neon',
      'afro',
      'disco',
      'aqua',
      'gold',
    ]
      .filter((k) => k !== id)
      .slice(0, 6);
    return {
      mapL: 179 - (SPOT[e.venue] || SPOT['The Basement'])[0] * 2,
      mapT: 142 - ((SPOT[e.venue] || SPOT['The Basement'])[1] - 110) * 2,
      ended: !!e.ended,
      live: !e.ended,
      imgPos: e.pos || '50% 0',
      crowd: 'Kabir, Tara and others ' + (e.ended ? 'went' : 'going'),
      e,
      notLamp: !e.lamp,
      hasTtl: !e.lamp && !!e.ttl,
      noTtl: !e.lamp && !e.ttl,
      free,
      place: e.venue + ', ' + e.area,
      bg:
        'linear-gradient(180deg,' +
        e.col +
        ' 0,' +
        e.col +
        ' 636px,' +
        dk(e.col, 0.8) +
        ' 720px,' +
        dk(e.col, 0.5) +
        ' 830px,' +
        dk(e.col, 0.25) +
        ' 960px,' +
        dk(e.col, 0.08) +
        ' 1090px,#000 1220px)',
      fade:
        'linear-gradient(180deg,rgba(0,0,0,.45),rgba(' +
        rgb(e.col) +
        ',0) 20%,rgba(' +
        rgb(e.col) +
        ',0) 62%,' +
        e.col +
        ' 97%)',
      vh: e.cqh || '#Map',
      dirs:
        'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(e.venue + ' ' + e.area + ' Pune'),
      from: free ? (this.state.rsvp ? 'Free' : 'Free entry') : 'from ' + rs(e.price),
      when: status === 'postponed' ? 'New date to come' : e.long + ', ' + e.time,
      cta: free ? (this.state.rsvp ? 'You\u2019re on the list' : 'Count me in') : 'Get tickets',
      more: order.map((k) => ({
        name: EV[k].name,
        img: EV[k].img,
        date: EV[k].date,
        venue: EV[k].venue,
        p: EV[k].price ? rs(EV[k].price) : 'Free',
        go: pick(k),
      })),
      alone: !p.back,
      inside: !!p.back,
      goBack: p.back,
      btn: this.state.step === 'fill' ? 'hidden' : 'visible',
      fill: free
        ? () => {
            const on = !this.state.rsvp;
            this.setState({
              rsvp: on,
            });
            demo.dropTicket((t) => t.ev && t.ev.id === e.id);
            if (on)
              demo.book({
                ev: e,
                sub: 'Free entry',
                order: {
                  ev: e,
                  passes: ['Free entry'],
                  lines: [
                    {
                      n: '1 Free entry',
                      p: 'Free',
                    },
                  ],
                  total: 'Free',
                },
              });
            this.toast(on ? 'You\u2019re on the list for ' + e.name : 'Removed from the list');
          }
        : this.fill,
      close: this.close,
      opening: !!this.state.step,
      filling: this.state.step === 'fill' || this.state.step === 'clear',
      rev: this.state.step === 'fill' ? 'c1open .5s cubic-bezier(.55,0,.25,1) .36s both' : 'none',
      notice: NOTICES[status],
      tapToFill: !p.full && !e.ended && !NOTICES[status],
      tapToGo: !!p.full && !NOTICES[status],
      calmTap: NOTICES[status]
        ? {
            postponed: () => {
              nav.go('Explore', { label: 'Explore' });
            },
            paused: () => {
              nav.go('Explore', { label: 'Explore' });
            },
            soon: () => {
              if (demo.saved(SK[id] || id)) return;
              demo.save(SK[id] || id, true);
              this.setState({ saved: true });
              this.toast('Saved. Find it in Saved events');
            },
            held: () => {
              // In the sample, a ticket comes back on the second check.
              if (this.state.tries) {
                this.setState({ status: 'sale' });
                this.toast('A ticket came back. Get it now');
              } else {
                this.setState({ tries: 1 });
                this.toast('Still held. Try again in a minute');
              }
            },
          }[status]
        : undefined,
      calmCta:
        status === 'held'
          ? 'Check again'
          : status === 'soon'
            ? demo.saved(SK[id] || id)
              ? 'Saved'
              : 'Save this night'
            : 'See other nights',
      calmAt: status === 'held' ? 'All held' : status === 'soon' ? 'Not on sale yet' : '',
      menu: this.state.menu,
      toggleMenu: () =>
        this.setState({
          menu: !this.state.menu,
        }),
      saved: demo.saved(SK[id] || id),
      unsaved: !demo.saved(SK[id] || id),
      toggleSave: () => {
        const on = !demo.saved(SK[id] || id);
        demo.save(SK[id] || id, on);
        this.setState({
          saved: on,
        });
        this.toast(on ? 'Saved. Find it in Saved events' : 'Removed from Saved');
      },
      artOpen: !!this.state.art,
      artId: this.state.art || 'kaveh',
      artClose: () =>
        this.setState({
          art: null,
        }),
      artPick: (k: Sample) => {
        this.setState({
          art: null,
        });
        if (k !== id) pick(k)();
      },
      art_ishaan: () =>
        this.setState({
          art: 'ishaan',
        }),
      art_subrosa: () =>
        this.setState({
          art: 'subrosa',
        }),
      art_kaveh: () =>
        this.setState({
          art: 'kaveh',
        }),
      hosted,
      venueOnly: !hosted,
      artists: (p.showArtists ?? true) && !!e.lamp,
      rules: (p.showRules ?? true) && !e.ended,
      clampBox: more ? 'block' : '-webkit-box',
      lines: more ? 'none' : 10,
      openAttr: more ? 'true' : 'false',
      moreLabel: more ? 'Show less' : 'Show more',
      turn: more ? '180deg' : '0deg',
      toggleAbout: () =>
        this.setState({
          more: !more,
        }),
      ...this.shareVals('thec1rcle.app/e/' + e.name.toLowerCase().replace(/ /g, '-')),
      ...this.toastVals(),
    };
  }
  override render() {
    const v = this.renderVals();
    const {
      alone,
      artClose,
      artId,
      artOpen,
      artPick,
      art_ishaan,
      art_kaveh,
      art_subrosa,
      artists,
      bg,
      btn,
      close,
      crowd,
      calmAt,
      calmCta,
      calmTap,
      notice,
      cta,
      dirs,
      e,
      ended,
      fade,
      fill,
      filling,
      from,
      goBack,
      hasTtl,
      hosted,
      imgPos,
      inside,
      live,
      mapL,
      mapT,
      menu,
      more,
      moreLabel,
      noTtl,
      openAttr,
      openShare,
      opening,
      place,
      rev,
      rules,
      saved,
      sharing,
      tapToFill,
      tapToGo,
      toastBad,
      toastKey,
      toastOn,
      toastT,
      toggleAbout,
      toggleMenu,
      toggleSave,
      turn,
      unsaved,
      venueOnly,
      vh,
      when,
    } = {
      ...this.props,
      ...v,
    };
    return (
      <Page>
        <Scroll ref={this.top} style={{ position: 'absolute', inset: 0 }}>
          <Box
            style={{
              width: '100%',
              paddingBottom: 140,
              overflow: 'hidden',
              background: `${bg},#000`,
            }}
          >
            <Box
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
                src={e.img}
                label={e.alt}
                at={imgPos}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  animation: 'settle2 1.1s cubic-bezier(.2,.8,.2,1) both',
                }}
              />
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: fade,
                }}
              />
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                top: safeTop(58),
                gap: 8,
                zIndex: 3,
                flexDirection: 'row',
              }}
            >
              {alone ? (
                <Tap
                  label="Back"
                  to="Explore"
                  back
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(30,0,6,.6)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 'auto',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="back" size={22} />
                </Tap>
              ) : null}
              {inside ? (
                <Tap
                  label="Back"
                  onPress={goBack}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(30,0,6,.6)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 'auto',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="back" size={22} />
                </Tap>
              ) : null}
              {live ? (
                <Tap
                  label="Save event"
                  onPress={toggleSave}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(30,0,6,.6)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  {saved ? (
                    <Icon
                      name="heart"
                      size={22}
                      color="#FF4400"
                      fill="#FF4400"
                      style={{
                        animation: 'pop3 .5s ease-out',
                      }}
                    />
                  ) : null}
                  {unsaved ? <Icon name="heart" size={22} /> : null}
                </Tap>
              ) : null}
              <Tap
                label="Share"
                onPress={openShare}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(30,0,6,.6)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="share" size={22} />
              </Tap>
              <Tap
                label="More options"
                onPress={toggleMenu}
                expanded={menu}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(30,0,6,.6)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="more" size={22} />
              </Tap>
            </Box>
            {menu ? (
              <>
                <Tap
                  label="Close menu"
                  onPress={toggleMenu}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 8,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    right: 16,
                    top: 110,
                    zIndex: 9,
                    minWidth: 200,
                    backgroundColor: '#2A0409',
                    borderRadius: 20,
                    overflow: 'hidden',
                    boxShadow: '0 0 0 1px rgba(255,255,255,.14),0 18px 50px rgba(0,0,0,.6)',
                    transformOrigin: 'calc(100% - 22px) -12px',
                    animation: 'menu .22s cubic-bezier(.2,.9,.3,1.1) both',
                  }}
                >
                  <Tap
                    to="35A"
                    style={{
                      alignItems: 'center',
                      gap: 12,
                      height: 52,
                      paddingHorizontal: 18,
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <Icon name="flag" size={21} />
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 16,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Report this event
                    </T>
                  </Tap>
                </Box>
              </>
            ) : null}
            {e.lamp ? (
              <GradientText
                colors="linear-gradient(180deg,#FFFFFF 12%,#FFD9D0 45%,#FF8B82 88%)"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 176,
                  transform: 'scaleY(1.36)',
                  transformOrigin: '50% 0',
                  fontFamily: 'SixCaps',
                  fontWeight: '400',
                  fontSize: 206,
                  lineHeight: 206,
                  textAlign: 'center',
                }}
              >
                RED LAMP
              </GradientText>
            ) : null}
            {hasTtl ? (
              <Box
                label={e.name}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 170,
                  animation: 'settle2 1.1s cubic-bezier(.2,.8,.2,1) both',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    textAlign: 'center',
                    fontWeight: '400',
                    ...lettering(e.tf),
                  }}
                >
                  {e.ttl}
                </T>
              </Box>
            ) : null}
            {noTtl ? null : null}
            <Box
              style={{
                paddingTop: 480,
                paddingHorizontal: 16,
                zIndex: 2,
                gap: 12,
              }}
            >
              <Box
                style={{
                  alignSelf: 'center',
                  gap: 8,
                  paddingTop: 14,
                  paddingRight: 22,
                  paddingLeft: 18,
                  paddingBottom: 14,
                  borderRadius: 26,
                  backgroundColor: 'rgba(0,0,0,.8)',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="pin" size={22} />
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      lineHeight: 22.1,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    {place}
                  </T>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="calendar" size={22} />
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      lineHeight: 22.1,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    {when}
                  </T>
                </Box>
              </Box>
              {notice ? (
                <Box
                  role="status"
                  style={{
                    marginTop: 20,
                    paddingVertical: 18,
                    paddingHorizontal: 20,
                    borderRadius: 22,
                    backgroundColor: 'rgba(0,0,0,.42)',
                  }}
                >
                  <T
                    heading
                    style={{ color: '#fff', fontSize: 20, lineHeight: 24, fontWeight: '600' }}
                  >
                    {notice[0]}
                  </T>
                  <T style={{ marginTop: 6, color: '#F0E8E5', fontSize: 16, lineHeight: 23.2 }}>
                    {notice[1]}
                  </T>
                </Box>
              ) : null}
              <Tap
                label={`See the guestlist, ${crowd}`}
                to="Guests"
                style={{
                  marginTop: 10,
                }}
              >
                <Box
                  style={{
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/person-kabir.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: 0,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 9,
                    }}
                  />
                  <Img
                    src="img/person-tara.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: -11,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 8,
                    }}
                  />
                  <Img
                    src="img/person-arya.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: -11,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 7,
                    }}
                  />
                  <Img
                    src="img/person-riya.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: -11,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 6,
                    }}
                  />
                  <Img
                    src="img/person-isha.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: -11,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 5,
                    }}
                  />
                  <Img
                    src="img/person-meher.jpg"
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: '50%',
                      marginLeft: -11,
                      boxShadow: '0 0 0 2px #A20A1D',
                      zIndex: 4,
                    }}
                  />
                </Box>
                <T
                  style={{
                    marginTop: 12,
                    color: '#fff',
                    textAlign: 'center',
                    fontSize: 17,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                  }}
                >
                  {crowd}
                </T>
              </Tap>
              {hosted ? (
                <Grid
                  cols={2}
                  gap={12}
                  style={{
                    marginTop: 20,
                  }}
                >
                  <Tap
                    to="Host"
                    style={{
                      alignItems: 'center',
                      gap: 11,
                      minHeight: 48,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        overflow: 'hidden',
                      }}
                    >
                      <Img
                        src="img/crowd.jpg"
                        at="46% 22%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                    </Box>
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#F0CDCF',
                          fontSize: 14,
                        }}
                      >
                        Host
                      </T>
                      <T
                        style={{
                          marginTop: 1,
                          color: '#fff',
                          fontSize: 16,
                          fontWeight: '600',
                          letterSpacing: -0.13,
                          lineHeight: 19.2,
                        }}
                      >
                        {e.host}
                      </T>
                    </Box>
                  </Tap>
                  <Tap
                    to={vh}
                    style={{
                      alignItems: 'center',
                      gap: 11,
                      minHeight: 48,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        overflow: 'hidden',
                      }}
                    >
                      <Img
                        src="img/poster-night-school.jpg"
                        at="60% 50%"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                    </Box>
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#F0CDCF',
                          fontSize: 14,
                        }}
                      >
                        Venue
                      </T>
                      <T
                        style={{
                          marginTop: 1,
                          color: '#fff',
                          fontSize: 16,
                          fontWeight: '600',
                          letterSpacing: -0.13,
                          lineHeight: 19.2,
                        }}
                      >
                        {e.venue}
                      </T>
                    </Box>
                  </Tap>
                </Grid>
              ) : null}
              {venueOnly ? (
                <Tap
                  to={vh}
                  style={{
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 56,
                    marginTop: 20,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src="img/poster-night-school.jpg"
                      at="60% 50%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </Box>
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#F3D3D5',
                        fontSize: 14,
                      }}
                    >
                      Venue and host
                    </T>
                    <T
                      style={{
                        marginTop: 1,
                        color: '#fff',
                        fontSize: 18,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      {e.venue}
                    </T>
                  </Box>
                </Tap>
              ) : null}
            </Box>
            <Box
              style={{
                zIndex: 2,
                marginTop: 48,
                gap: 48,
              }}
            >
              <Box
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <T
                  heading
                  style={{
                    color: '#fff',
                    fontSize: 24,
                    lineHeight: 27.6,
                    fontWeight: '600',
                    letterSpacing: -0.29,
                  }}
                >
                  About the night
                </T>
                <T
                  style={{
                    marginTop: 14,
                    overflow: 'hidden',
                    color: '#F2F2F2',
                    fontSize: 17,
                    lineHeight: 25.5,
                  }}
                >
                  {e.about}
                </T>
                <Tap
                  onPress={toggleAbout}
                  expanded={openAttr}
                  style={{
                    alignSelf: 'flex-start',
                    height: 44,
                    marginTop: 4,
                    alignItems: 'center',
                    gap: 6,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    {moreLabel}
                  </T>
                  <Icon
                    name="down"
                    size={18}
                    weight={2.2}
                    style={{
                      transform: `rotate(${turn})`,
                      transition: 'transform .2s ease-out',
                    }}
                  />
                </Tap>
              </Box>
              {artists ? (
                <Box
                  style={{
                    paddingHorizontal: 16,
                  }}
                >
                  <T
                    heading
                    style={{
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Artists
                  </T>
                  <Box
                    style={{
                      marginTop: 18,
                      gap: 16,
                    }}
                  >
                    <Box>
                      <Tap
                        label="Ishaan V, Disco, plays 10 PM. Open artist page"
                        onPress={art_ishaan}
                        style={{
                          width: '100%',
                          alignItems: 'center',
                          gap: 14,
                          flexDirection: 'row',
                        }}
                      >
                        <Img
                          src="img/artist-1.jpg"
                          style={{
                            width: 72,
                            height: 72,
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
                              fontSize: 20,
                              lineHeight: 23,
                              fontWeight: '600',
                              letterSpacing: -0.24,
                            }}
                          >
                            Ishaan V
                          </T>
                          <T
                            style={{
                              marginTop: 3,
                              color: '#B8B8B8',
                              textAlign: 'left',
                              fontSize: 15,
                              lineHeight: 20.3,
                            }}
                          >
                            Disco
                          </T>
                        </Box>
                        <T
                          lines={1}
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          10 PM
                        </T>
                        <Icon
                          name="forward"
                          size={18}
                          color="#8A8A8A"
                          weight={2}
                          style={{
                            marginLeft: -4,
                          }}
                        />
                      </Tap>
                    </Box>
                    <Box>
                      <Tap
                        label="Sub Rosa, Afro house, plays 11 PM. Open artist page"
                        onPress={art_subrosa}
                        style={{
                          width: '100%',
                          alignItems: 'center',
                          gap: 14,
                          flexDirection: 'row',
                        }}
                      >
                        <Img
                          src="img/artist-3.jpg"
                          style={{
                            width: 72,
                            height: 72,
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
                              fontSize: 20,
                              lineHeight: 23,
                              fontWeight: '600',
                              letterSpacing: -0.24,
                            }}
                          >
                            Sub Rosa
                          </T>
                          <T
                            style={{
                              marginTop: 3,
                              color: '#B8B8B8',
                              textAlign: 'left',
                              fontSize: 15,
                              lineHeight: 20.3,
                            }}
                          >
                            Afro house
                          </T>
                        </Box>
                        <T
                          lines={1}
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          11 PM
                        </T>
                        <Icon
                          name="forward"
                          size={18}
                          color="#8A8A8A"
                          weight={2}
                          style={{
                            marginLeft: -4,
                          }}
                        />
                      </Tap>
                    </Box>
                    <Box>
                      <Tap
                        label="Kaveh, House, plays 12:30 AM. Open artist page"
                        onPress={art_kaveh}
                        style={{
                          width: '100%',
                          alignItems: 'center',
                          gap: 14,
                          flexDirection: 'row',
                        }}
                      >
                        <Img
                          src="img/artist-2.jpg"
                          style={{
                            width: 72,
                            height: 72,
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
                              fontSize: 20,
                              lineHeight: 23,
                              fontWeight: '600',
                              letterSpacing: -0.24,
                            }}
                          >
                            Kaveh
                          </T>
                          <T
                            style={{
                              marginTop: 3,
                              color: '#B8B8B8',
                              textAlign: 'left',
                              fontSize: 15,
                              lineHeight: 20.3,
                            }}
                          >
                            House
                          </T>
                        </Box>
                        <T
                          lines={1}
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          12:30 AM
                        </T>
                        <Icon
                          name="forward"
                          size={18}
                          color="#8A8A8A"
                          weight={2}
                          style={{
                            marginLeft: -4,
                          }}
                        />
                      </Tap>
                    </Box>
                  </Box>
                </Box>
              ) : null}
              {rules ? (
                <Box
                  style={{
                    paddingHorizontal: 16,
                  }}
                >
                  <T
                    heading
                    style={{
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Good to know
                  </T>
                  <Box
                    style={{
                      marginTop: 8,
                    }}
                  >
                    <Grid
                      cols={[104, 'fill']}
                      gap={12}
                      style={{
                        paddingVertical: 13,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.16)',
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 16,
                          lineHeight: 22.4,
                        }}
                      >
                        Last entry
                      </T>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 22.4,
                          fontWeight: '500',
                        }}
                      >
                        1 AM. VIP can come in any time.
                      </T>
                    </Grid>
                    <Grid
                      cols={[104, 'fill']}
                      gap={12}
                      style={{
                        paddingVertical: 13,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.16)',
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 16,
                          lineHeight: 22.4,
                        }}
                      >
                        Age
                      </T>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 22.4,
                          fontWeight: '500',
                        }}
                      >
                        21 and over. Bring a photo ID.
                      </T>
                    </Grid>
                    <Grid
                      cols={[104, 'fill']}
                      gap={12}
                      style={{
                        paddingVertical: 13,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.16)',
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 16,
                          lineHeight: 22.4,
                        }}
                      >
                        Dress code
                      </T>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 22.4,
                          fontWeight: '500',
                        }}
                      >
                        {e.dress}
                      </T>
                    </Grid>
                    <Grid
                      cols={[104, 'fill']}
                      gap={12}
                      style={{
                        paddingVertical: 13,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.16)',
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 16,
                          lineHeight: 22.4,
                        }}
                      >
                        Drinks
                      </T>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 22.4,
                          fontWeight: '500',
                        }}
                      >
                        Not included in the ticket.
                      </T>
                    </Grid>
                    <Grid
                      cols={[104, 'fill']}
                      gap={12}
                      style={{
                        paddingVertical: 13,
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 16,
                          lineHeight: 22.4,
                        }}
                      >
                        Refunds
                      </T>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 22.4,
                          fontWeight: '500',
                        }}
                      >
                        {e.refund}
                      </T>
                    </Grid>
                  </Box>
                </Box>
              ) : null}
              <Box
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <T
                  heading
                  style={{
                    color: '#fff',
                    fontSize: 24,
                    lineHeight: 27.6,
                    fontWeight: '600',
                    letterSpacing: -0.29,
                  }}
                >
                  Where it is
                </T>
                <Tap
                  label={`Open the map at ${e.venue}`}
                  to="Map"
                  style={{
                    height: 216,
                    marginTop: 16,
                    borderRadius: 26,
                    overflow: 'hidden',
                    backgroundColor: '#0D0D0D',
                  }}
                >
                  <Img
                    src="img/map-small.jpg"
                    fit="fill"
                    style={{
                      position: 'absolute',
                      left: mapL,
                      top: mapT,
                      width: 2480,
                      height: 2040,
                      maxWidth: 'none',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 173,
                      top: 136,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 148,
                      top: 50,
                      width: 62,
                      height: 78,
                      borderRadius: 14,
                      overflow: 'hidden',
                      transform: 'rotate(-4deg)',
                      boxShadow: '0 0 0 3px #fff,0 8px 20px rgba(0,0,0,.7)',
                    }}
                  >
                    <Img
                      src={e.img}
                      at="50% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    {e.lamp ? (
                      <T
                        quiet
                        oneLine
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: 23,
                          transform: 'scaleY(1.12)',
                          transformOrigin: '50% 0',
                          color: '#FFE3DB',
                          fontFamily: 'SixCaps',
                          fontSize: 32,
                          lineHeight: 32,
                          textAlign: 'center',
                        }}
                      >
                        RED LAMP
                      </T>
                    ) : null}
                  </Box>
                  <T
                    style={{
                      position: 'absolute',
                      right: 14,
                      bottom: 10,
                      color: '#B8B8B8',
                      fontSize: 12,
                    }}
                  >
                    © OpenStreetMap contributors
                  </T>
                </Tap>
                <Box
                  style={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginTop: 16,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 18,
                        lineHeight: 21.6,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      {e.venue}
                    </T>
                    <T
                      style={{
                        marginTop: 3,
                        color: '#B8B8B8',
                        fontSize: 15,
                        lineHeight: 20.3,
                      }}
                    >
                      {e.area}, {e.km} km away
                    </T>
                  </Box>
                  <Tap
                    to={dirs}
                    style={{
                      height: 48,
                      paddingHorizontal: 20,
                      borderRadius: 24,
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                      flexShrink: 1,
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: '#000',
                        fontSize: 16,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Directions
                    </T>
                  </Tap>
                </Box>
              </Box>
              <Box>
                <Box
                  style={{
                    paddingHorizontal: 16,
                  }}
                >
                  <T
                    heading
                    style={{
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    More like this
                  </T>
                </Box>
                <Scroll
                  across
                  style={{
                    marginTop: 16,
                  }}
                  inside={{
                    gap: 12,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                  }}
                >
                  {more.map((m: Sample, i: Sample) => (
                    <Tap
                      key={i}
                      label={`Open ${m.name}`}
                      onPress={m.go}
                      style={{
                        width: 174,
                        height: 236,
                        borderRadius: 24,
                        overflow: 'hidden',
                        backgroundColor: '#0B0B0B',
                        boxShadow: 'inset 0 0 0 1px #000',
                        justifyContent: 'center',
                      }}
                    >
                      <Img
                        src={m.img}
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
                          minWidth: 112,
                          height: 34,
                          paddingHorizontal: 12,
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
                            textAlign: 'left',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          {m.date}
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 10,
                          bottom: 14,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 18,
                            lineHeight: 20.7,
                            fontWeight: '600',
                            letterSpacing: -0.18,
                          }}
                        >
                          {m.name}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            textAlign: 'left',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          {m.venue}, Pune
                        </T>
                        <T
                          style={{
                            marginTop: 6,
                            color: '#FF4400',
                            textAlign: 'left',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          {m.p}
                        </T>
                      </Box>
                    </Tap>
                  ))}
                </Scroll>
              </Box>
            </Box>
          </Box>
        </Scroll>
        <Box
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 15,
            paddingTop: 36,
            paddingHorizontal: 16,
            paddingBottom: safeBottom(34),
            background: 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.62) 42%,#000 74%)',
            pointerEvents: 'box-none',
          }}
        >
          {ended ? (
            <Tap
              label="This night has ended. See what’s on"
              to="Explore"
              style={{
                pointerEvents: 'auto',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#1F1F1F',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 26,
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 17,
                  fontWeight: '600',
                  letterSpacing: -0.14,
                }}
              >
                This night has ended
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#FF6A33',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                See what’s on
              </T>
            </Tap>
          ) : null}
          {notice ? (
            <Cta onPress={calmTap} {...(calmAt ? { amount: calmAt } : null)}>
              {calmCta}
            </Cta>
          ) : null}
          {tapToFill ? (
            <Tap
              onPress={fill}
              style={{
                visibility: btn,
                pointerEvents: 'auto',
                width: '100%',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 26,
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 19,
                  fontWeight: '600',
                  letterSpacing: -0.15,
                }}
              >
                {cta}
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '500',
                }}
              >
                {from}
              </T>
            </Tap>
          ) : null}
          {tapToGo ? (
            <Tap
              to="Tiers"
              style={{
                pointerEvents: 'auto',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 26,
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 19,
                  fontWeight: '600',
                  letterSpacing: -0.15,
                }}
              >
                {cta}
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '500',
                }}
              >
                {from}
              </T>
            </Tap>
          ) : null}
        </Box>
        {sharing ? (
          <ShareSheet
            share={v}
            title="Share this night"
            name={e.name}
            about={`${e.date}, ${e.time}\n${e.venue}, ${e.area}`}
            img={e.img}
            at="50% 0"
            art={{ width: 62, height: 78, borderRadius: 12 }}
          />
        ) : null}
        {toastOn ? <Toast key={toastKey} text={toastT} bad={toastBad} /> : null}
        {opening ? (
          <Layer onBack={close} style={{ animation: rev }}>
            <Tiers ev={e} back={close} />
          </Layer>
        ) : null}
        {artOpen ? (
          <Box
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: vh(100),
              zIndex: 26,
              overflow: 'hidden',
            }}
          >
            <Artist artist={artId} back={artClose} open={artPick} />
          </Box>
        ) : null}
        {filling ? (
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 24,
              overflow: 'hidden',
            }}
          >
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: safeBottom(34),
                height: 64,
                backgroundColor: '#FF6B3F',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 26,
                animation: 'c1dot .3s both',
                flexDirection: 'row',
              }}
            >
              <Box
                style={{
                  animation: 'clear .1s ease-out both',
                  flexShrink: 1,
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 19,
                    fontWeight: '600',
                    letterSpacing: -0.15,
                  }}
                >
                  Get tickets
                </T>
              </Box>
              <Box
                style={{
                  animation: 'clear .1s ease-out both',
                  flexShrink: 1,
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 16,
                    fontWeight: '500',
                  }}
                >
                  {from}
                </T>
              </Box>
            </Box>
            <Box
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                backgroundColor: '#FF6B3F',
                animation: 'draw .52s cubic-bezier(.55,0,.25,1) .27s both',
              }}
            />
          </Box>
        ) : null}
      </Page>
    );
  }
}
