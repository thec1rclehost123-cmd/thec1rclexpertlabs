import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, Slider, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 19 Filters */
export class Filters extends Screen {
  override state = {
    f: null,
  };
  override componentDidMount() {
    const f = this.load();
    if (f)
      this.setState({
        f,
      });
  }
  load() {
    return demo.get('filters') ?? null;
  }
  renderVals() {
    const E = [
      {
        id: 'laser',
        d: 18,
        p: 799,
        s: 'techno',
        b: ['tickets'],
        km: 5.7,
        r: 5,
      },
      {
        id: 'lamp',
        d: 19,
        p: 899,
        s: 'techno',
        b: ['tickets', 'tables'],
        km: 1.7,
        r: 1,
      },
      {
        id: 'gold',
        d: 20,
        p: 0,
        s: 'afrobeats',
        b: ['guestlist', 'tables'],
        km: 2.1,
        r: 4,
      },
      {
        id: 'disco',
        d: 31,
        p: 1999,
        s: 'live',
        b: ['tickets', 'tables'],
        km: 12.5,
        r: 3,
      },
      {
        id: 'eclipse',
        d: 26,
        p: 499,
        s: 'techno',
        b: ['tickets'],
        km: 2.1,
        r: 6,
      },
      {
        id: 'neon',
        d: 31,
        p: 1999,
        s: 'hiphop',
        b: ['tickets', 'tables'],
        km: 5.2,
        r: 2,
      },
      {
        id: 'afro',
        d: 25,
        p: 599,
        s: 'afrobeats',
        b: ['tickets', 'guestlist'],
        km: 1.7,
        r: 7,
      },
      {
        id: 'aqua',
        d: 27,
        p: 0,
        s: 'live',
        b: ['tickets'],
        km: 2.7,
        r: 8,
      },
      {
        id: 'redroom',
        d: 18,
        p: 799,
        s: 'hiphop',
        b: ['tickets', 'guestlist'],
        km: 3.4,
        r: 9,
      },
      {
        id: 'midnight',
        d: 19,
        p: 699,
        s: 'bollywood',
        b: ['tickets', 'tables'],
        km: 5.2,
        r: 10,
      },
      {
        id: 'nosig',
        d: 20,
        p: 1299,
        s: 'techno',
        b: ['tickets'],
        km: 3.4,
        r: 11,
      },
    ];
    const BLANK: Sample = {
      a: null,
      b: null,
      max: 2000,
      scenes: [],
      book: [],
      km: 20,
      sort: 'Trending',
    };
    const START = {
      ...BLANK,
      a: 18,
      b: 20,
      max: 1500,
    };
    const T0 = demo.today.dow < 4 ? 14 + demo.today.dow : 14;
    const save = (f: Sample) => {
      demo.set('filters', f);
    };
    const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayName = (d: Sample) => WD[(d - 14) % 7] + ' ' + (d > 31 ? d - 31 + ' Jan' : d + ' Dec');
    const span = (f: Sample) =>
      f.a == null ? 'Any day' : f.a === f.b ? dayName(f.a) : dayName(f.a) + ' to ' + dayName(f.b);
    const rupee = (n: Sample) => '₹' + n.toLocaleString('en-IN');
    const run = (f: Sample) =>
      E.filter(
        (e) =>
          (f.a == null || (e.d >= f.a && e.d <= f.b)) &&
          (f.max >= 2000 || e.p <= f.max) &&
          (!f.scenes.length || f.scenes.includes(e.s)) &&
          (!f.book.length || f.book.some((b: Sample) => e.b.includes(b))) &&
          (f.km >= 20 || e.km <= f.km),
      ).sort(
        (
          {
            Trending: (x: Sample, y: Sample) => x.r - y.r,
            Soonest: (x: Sample, y: Sample) => x.d - y.d,
            'Lowest price': (x: Sample, y: Sample) => x.p - y.p,
            Nearest: (x: Sample, y: Sample) => x.km - y.km,
          } as Sample
        )[f.sort],
      );
    const f = this.state.f || START;
    const put = (p: Sample) =>
      this.setState({
        f: {
          ...f,
          ...p,
        },
      });
    const v: Sample = {};
    const n = run(f).length;
    const look = (on: Sample) => ({
      on,
      bg: on ? '#fff' : 'rgba(255,255,255,.1)',
      c: on ? '#000' : '#fff',
    });
    const tog = (l: Sample, x: Sample) =>
      l.includes(x) ? l.filter((y: Sample) => y !== x) : [...l, x];
    v.reset = () =>
      this.setState({
        f: BLANK,
      });
    v.keep = () => save(f);
    v.when = span(f);
    v.quick = [
      ['Tonight', T0, T0],
      ['This weekend', 18, 20],
    ].map(([t, a, b]) => {
      const on = f.a === a && f.b === b;
      return {
        n: t,
        ...look(on),
        go: () =>
          put(
            on
              ? {
                  a: null,
                  b: null,
                }
              : {
                  a,
                  b,
                },
          ),
      };
    });
    v.days = Array.from(
      {
        length: 21,
      },
      (_, i) => {
        const d = 14 + i;
        const on = f.a != null && d >= f.a && d <= f.b;
        const s = d === f.a;
        const e = d === f.b;
        const c = E.filter((x) => x.d === d).length;
        const L = s || i % 7 === 0 ? 24 : 0;
        const R = e || i % 7 === 6 ? 24 : 0;
        return {
          n: (d > 31 ? d - 31 + ' Jan' : d + ' Dec').split(' ')[0],
          on,
          lbl: dayName(d) + ', ' + (c === 1 ? '1 event' : c + ' events'),
          bg: on ? '#FF6B3F' : 'transparent',
          c: on ? '#000' : c ? '#fff' : '#A8A8A8',
          r: on ? `${L}px ${R}px ${R}px ${L}px` : '24px',
          dots: Array.from(
            {
              length: Math.min(c, 3),
            },
            () => ({
              c: on ? '#000' : '#FF4400',
            }),
          ),
          go: () =>
            put(
              f.a == null || f.a !== f.b || d === f.a
                ? d === f.a && f.a === f.b
                  ? {
                      a: null,
                      b: null,
                    }
                  : {
                      a: d,
                      b: d,
                    }
                : {
                    a: Math.min(d, f.a),
                    b: Math.max(d, f.a),
                  },
            ),
        };
      },
    );
    const N = Array.from(
      {
        length: 8,
      },
      (_, i) => E.filter((e) => e.p >= i * 250 && (e.p < (i + 1) * 250 || i === 7)).length,
    );
    const top = Math.max(...N);
    v.bars = N.map((c, i) => ({
      h: 5 + (47 * c) / top,
      c: i * 250 < f.max || i === 0 ? '#FF4400' : '#3A3A3A',
    }));
    const track = (p: Sample) => `linear-gradient(90deg,#FF4400 ${p}%,#3A3A3A ${p}%)`;
    v.max = f.max;
    v.maxBg = track(f.max / 20);
    v.setMax = (text: Sample) =>
      put({
        max: +text,
      });
    v.priceL = f.max >= 2000 ? 'Any price' : f.max === 0 ? 'Free only' : 'Up to ' + rupee(f.max);
    v.km = f.km;
    v.kmBg = track(((f.km - 2) / 18) * 100);
    v.setKm = (text: Sample) =>
      put({
        km: +text,
      });
    v.kmL = f.km >= 20 ? 'Anywhere in Pune' : 'Within ' + f.km + ' km';
    ['bollywood', 'techno', 'hiphop', 'afrobeats', 'live'].forEach((s: Sample) => {
      const on = f.scenes.includes(s);
      v['on_' + s] = on;
      v['t_' + s] = () =>
        put({
          scenes: tog(f.scenes, s),
        });
      v['ring_' + s] = on ? '0 0 0 3px #141414,0 0 0 6px #fff' : 'none';
    });
    v.sceneL = f.scenes.length ? f.scenes.length + ' picked' : 'All scenes';
    v.books = [
      ['Tickets', 'tickets'],
      ['Guestlist', 'guestlist'],
      ['Tables', 'tables'],
    ].map(([t, k]: Sample) => ({
      n: t,
      ...look(f.book.includes(k)),
      go: () =>
        put({
          book: tog(f.book, k),
        }),
    }));
    v.sorts = ['Trending', 'Soonest', 'Lowest price', 'Nearest'].map((t) => ({
      n: t,
      ...look(f.sort === t),
      go: () =>
        put({
          sort: t,
        }),
    }));
    v.some = n > 0;
    v.zero = !n;
    v.cta = 'Show ' + n + (n === 1 ? ' event' : ' events');
    v.zeroL = f.a === T0 && f.b === T0 ? 'Nothing on tonight' : 'Nothing fits, try fewer filters';
    return v;
  }
  override render() {
    const {
      bars,
      books,
      cta,
      days,
      keep,
      km,
      kmBg,
      kmL,
      max,
      maxBg,
      on_afrobeats,
      on_bollywood,
      on_hiphop,
      on_live,
      on_techno,
      priceL,
      quick,
      reset,
      ring_afrobeats,
      ring_bollywood,
      ring_hiphop,
      ring_live,
      ring_techno,
      sceneL,
      setKm,
      setMax,
      some,
      sorts,
      t_afrobeats,
      t_bollywood,
      t_hiphop,
      t_live,
      t_techno,
      when,
      zero,
      zeroL,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page
        scroll
        pinned={
          <>
            <Box
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 132,
                pointerEvents: 'none',
                background: 'linear-gradient(180deg,rgba(20,20,20,0),#141414 38%)',
              }}
            />
            {some ? (
              <Tap
                onPress={keep}
                to="20"
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  bottom: 30,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: '#FF6B3F',
                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 19,
                    fontWeight: '600',
                    letterSpacing: -0.15,
                    flexShrink: 1,
                  }}
                >
                  {cta}
                </T>
              </Tap>
            ) : null}
            {zero ? (
              <Box
                role="status"
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  bottom: 30,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: '#2A2A2A',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 17,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                    flexShrink: 1,
                  }}
                >
                  {zeroL}
                </T>
              </Box>
            ) : null}
          </>
        }
      >
        <Box
          quiet
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: safeTop(54),
            opacity: 0.4,
            justifyContent: 'space-between',
            alignItems: 'center',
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
                color: '#C8C8C8',
                fontSize: 14,
              }}
            >
              Evening, Aayush
            </T>
            <T
              style={{
                color: '#fff',
                fontSize: 28,
                lineHeight: 30.8,
                fontWeight: '600',
                letterSpacing: -0.39,
              }}
            >
              Pune
            </T>
          </Box>
        </Box>
        <Box
          label="Filters"
          role="dialog"
          style={{
            marginTop: 118,
            minHeight: 1312,
            backgroundColor: '#141414',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingTop: 10,
            paddingHorizontal: 16,
            paddingBottom: 132,
            gap: 30,
            boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
            animation: 'up .5s cubic-bezier(.2,.8,.2,1) both',
          }}
        >
          <Box
            style={{
              gap: 10,
              marginBottom: -8,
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
                gap: 14,
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flex: 1,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 30.8,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                Filters
              </T>
              <Tap
                onPress={reset}
                style={{
                  height: 44,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#FF6A33',
                    fontWeight: '600',
                    fontSize: 16,
                  }}
                >
                  Reset
                </T>
              </Tap>
              <Tap
                label="Close"
                to="Explore"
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
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                When
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                {when}
              </T>
            </Box>
            <Box style={{ flexDirection: 'row', gap: 8 }}>
              {quick.map((k: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={k.go}
                  on={k.on}
                  style={{
                    height: 48,
                    paddingHorizontal: 33,
                    borderRadius: 24,
                    background: k.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: k.c,
                      fontSize: 15,
                      fontWeight: '600',
                      letterSpacing: -0.06,
                    }}
                  >
                    {k.n}
                  </T>
                </Tap>
              ))}
            </Box>
            <Box>
              <Grid
                quiet
                cols={7}
                style={{
                  marginBottom: 4,
                }}
              >
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Mon
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Tue
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Wed
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Thu
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Fri
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Sat
                </T>
                <T
                  style={{
                    color: '#A8A8A8',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  Sun
                </T>
              </Grid>
              <Grid cols={7} rowGap={4}>
                {days.map((d: Sample, i: Sample) => (
                  <Tap
                    key={i}
                    label={d.lbl}
                    onPress={d.go}
                    on={d.on}
                    style={{
                      height: 48,
                      background: d.bg,
                      borderRadius: d.r,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                    }}
                  >
                    <T
                      style={{
                        color: d.c,
                        fontSize: 17,
                        fontWeight: '600',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {d.n}
                    </T>
                    <Box
                      style={{
                        height: 5,
                        gap: 3,
                        flexDirection: 'row',
                      }}
                    >
                      {d.dots.map((o: Sample, i: Sample) => (
                        <Box
                          key={i}
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: o.c,
                          }}
                        />
                      ))}
                    </Box>
                  </Tap>
                ))}
              </Grid>
              <T
                style={{
                  marginTop: 10,
                  color: '#A8A8A8',
                  fontSize: 14,
                  lineHeight: 19.6,
                }}
              >
                Each dot is an event. Tap two days for a range.
              </T>
            </Box>
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Price
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                {priceL}
              </T>
            </Box>
            <Box>
              <Box
                quiet
                style={{
                  alignItems: 'flex-end',
                  gap: 3,
                  height: 54,
                  paddingHorizontal: 14,
                  flexDirection: 'row',
                  boxSizing: 'content-box',
                }}
              >
                {bars.map((b: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      flex: 1,
                      height: b.h,
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      background: b.c,
                      transition: 'background .2s',
                    }}
                  />
                ))}
              </Box>
              <Slider
                label="Highest price"
                min={0}
                max={2000}
                step={100}
                value={max}
                onChange={setMax}
                track={maxBg}
              />
            </Box>
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Scene
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                {sceneL}
              </T>
            </Box>
            <Grid cols={3} gap={10}>
              <Tap
                label="Bollywood"
                span={2}
                onPress={t_bollywood}
                on={on_bollywood}
                style={{
                  height: 78,
                  borderRadius: 18,
                  backgroundColor: '#C4005F',
                  boxShadow: ring_bollywood,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: '#C4005F',
                  }}
                >
                  <Img
                    src="img/poster-disco-inferno.jpg"
                    at="50% 12%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#C4005F',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 6,
                      borderRadius: 11,
                      borderWidth: 3,
                      borderColor: '#FFE08A',
                      borderStyle: 'dotted',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#FFE9B0',
                        lineHeight: 39.9,
                        fontFamily: 'YatraOne',
                        fontSize: 42,
                        textShadow: '0 3px 0 #6B0034',
                        flexShrink: 1,
                      }}
                    >
                      Bollywood
                    </T>
                  </Box>
                </Box>
                {on_bollywood ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: -5,
                      top: -5,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      animation: 'pop .28s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={16} color="#000" weight={2.8} />
                  </Box>
                ) : null}
              </Tap>
              <Tap
                label="Techno"
                span={1}
                onPress={t_techno}
                on={on_techno}
                style={{
                  height: 78,
                  borderRadius: 18,
                  backgroundColor: '#00A63F',
                  boxShadow: ring_techno,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: '#00A63F',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#00A63F',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        lineHeight: 16.2,
                        fontFamily: 'Syncopate',
                        fontSize: 17,
                        fontWeight: '700',
                        letterSpacing: -1.02,
                        flexShrink: 1,
                      }}
                    >
                      TECHNO
                    </T>
                  </Box>
                </Box>
                {on_techno ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: -5,
                      top: -5,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      animation: 'pop .28s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={16} color="#000" weight={2.8} />
                  </Box>
                ) : null}
              </Tap>
              <Tap
                label="Hip-hop"
                span={1}
                onPress={t_hiphop}
                on={on_hiphop}
                style={{
                  height: 78,
                  borderRadius: 18,
                  backgroundColor: '#7B2BFF',
                  boxShadow: ring_hiphop,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: '#7B2BFF',
                  }}
                >
                  <Img
                    src="img/crowd.jpg"
                    at="50% 30%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#7B2BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-7deg)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        lineHeight: 31.4,
                        fontFamily: 'SedgwickAveDisplay',
                        fontSize: 33,
                        flexShrink: 1,
                      }}
                    >
                      Hip-hop
                    </T>
                  </Box>
                </Box>
                {on_hiphop ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: -5,
                      top: -5,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      animation: 'pop .28s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={16} color="#000" weight={2.8} />
                  </Box>
                ) : null}
              </Tap>
              <Tap
                label="Afrobeats"
                span={1}
                onPress={t_afrobeats}
                on={on_afrobeats}
                style={{
                  height: 78,
                  borderRadius: 18,
                  backgroundColor: '#FF7A00',
                  boxShadow: ring_afrobeats,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: '#FF7A00',
                  }}
                >
                  <Img
                    src="img/poster-gold-rush.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#FF7A00',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                    }}
                  >
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 29,
                        lineHeight: 24.7,
                        flexShrink: 1,
                      }}
                    >
                      Afro
                    </T>
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 29,
                        lineHeight: 24.7,
                        flexShrink: 1,
                      }}
                    >
                      beats
                    </T>
                  </Box>
                </Box>
                {on_afrobeats ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: -5,
                      top: -5,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      animation: 'pop .28s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={16} color="#000" weight={2.8} />
                  </Box>
                ) : null}
              </Tap>
              <Tap
                label="Live music"
                span={1}
                onPress={t_live}
                on={on_live}
                style={{
                  height: 78,
                  borderRadius: 18,
                  backgroundColor: '#006BFF',
                  boxShadow: ring_live,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: '#006BFF',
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
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#006BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'scaleY(1.2)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#D9F2FF',
                        lineHeight: 43.7,
                        fontFamily: 'Anton',
                        fontSize: 46,
                        flexShrink: 1,
                      }}
                    >
                      LIVE
                    </T>
                  </Box>
                </Box>
                {on_live ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: -5,
                      top: -5,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      animation: 'pop .28s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={16} color="#000" weight={2.8} />
                  </Box>
                ) : null}
              </Tap>
            </Grid>
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Getting in
              </T>
              <Box
                style={{
                  flexShrink: 1,
                }}
              />
            </Box>
            <Grid cols={3} gap={8}>
              {books.map((k: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={k.go}
                  on={k.on}
                  style={{
                    height: 48,
                    borderRadius: 24,
                    background: k.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: k.c,
                      fontSize: 15,
                      fontWeight: '600',
                      letterSpacing: -0.06,
                    }}
                  >
                    {k.n}
                  </T>
                </Tap>
              ))}
            </Grid>
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Distance
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                {kmL}
              </T>
            </Box>
            <Slider
              label="Distance"
              min={2}
              max={20}
              step={1}
              value={km}
              onChange={setKm}
              track={kmBg}
            />
          </Box>
          <Box
            style={{
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 20,
                  lineHeight: 24,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Sort by
              </T>
              <Box
                style={{
                  flexShrink: 1,
                }}
              />
            </Box>
            <Grid cols={2} gap={8}>
              {sorts.map((k: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={k.go}
                  on={k.on}
                  style={{
                    height: 48,
                    borderRadius: 24,
                    background: k.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: k.c,
                      fontSize: 15,
                      fontWeight: '600',
                      letterSpacing: -0.06,
                    }}
                  >
                    {k.n}
                  </T>
                </Tap>
              ))}
            </Grid>
          </Box>
        </Box>
      </Page>
    );
  }
}
