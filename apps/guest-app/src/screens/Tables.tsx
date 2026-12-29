import { default as Svg, Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { demo } from '@/data/demo';
import { Checkout } from '@/screens/Checkout';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Layer, Page, Scroll, T, Tap, safeBottom, safeTop, screenWidth } from '@/ui';

import type { Sample } from '@/data/demo';

// Three light beams from the DJ. Each is a few thin slices on top of each other, so its edges are soft.
const BEAMS = [31, 1, -29].flatMap((angle) =>
  [8, 6, 4, 2].map((half) => {
    const x = (a: number): string => (220 + 290 * Math.tan((a * Math.PI) / 180)).toFixed(1);
    return `M220 0L${x(angle - half)} 290L${x(angle + half)} 290Z`;
  }),
);

/** 28 VIP tables */
export class Tables extends Screen {
  raf: Sample;
  HOME = {
    x: 170,
    y: 206,
    z: 1.02,
  };
  override state = {
    sel: 4,
    party: 0,
    list: false,
    cam: this.HOME,
  };
  TABLES = [
    {
      id: 1,
      x: 104,
      y: 92,
      w: 60,
      h: 34,
      seats: 10,
      min: 60000,
      at: 'Beside the DJ',
      gone: true,
    },
    {
      id: 2,
      x: 236,
      y: 92,
      w: 60,
      h: 34,
      seats: 10,
      min: 60000,
      at: 'Beside the DJ',
      gone: false,
    },
    {
      id: 3,
      x: 34,
      y: 158,
      w: 34,
      h: 56,
      seats: 8,
      min: 40000,
      at: 'Left wall, near the DJ',
      gone: false,
    },
    {
      id: 4,
      x: 306,
      y: 158,
      w: 34,
      h: 56,
      seats: 6,
      min: 25000,
      at: 'Right of the dance floor',
      gone: false,
    },
    {
      id: 5,
      x: 34,
      y: 232,
      w: 34,
      h: 56,
      seats: 6,
      min: 25000,
      at: 'Left of the dance floor',
      gone: true,
    },
    {
      id: 6,
      x: 306,
      y: 232,
      w: 34,
      h: 56,
      seats: 6,
      min: 25000,
      at: 'Right of the dance floor',
      gone: false,
    },
    {
      id: 7,
      x: 34,
      y: 306,
      w: 34,
      h: 48,
      seats: 4,
      min: 15000,
      at: 'Back left, quieter',
      gone: false,
    },
    {
      id: 8,
      x: 120,
      y: 322,
      w: 38,
      h: 38,
      seats: 4,
      min: 15000,
      at: 'Behind the dance floor',
      gone: false,
    },
    {
      id: 9,
      x: 220,
      y: 322,
      w: 38,
      h: 38,
      seats: 4,
      min: 15000,
      at: 'Behind the dance floor',
      gone: true,
    },
  ];
  override componentDidMount() {
    if (!this.still())
      this.fly(this.HOME, 1100, {
        x: 170,
        y: 120,
        z: 0.8,
      });
  }
  override componentWillUnmount() {
    cancelAnimationFrame(this.raf);
  }
  fly(to: Sample, ms: Sample, from: Sample = this.state.cam) {
    cancelAnimationFrame(this.raf);
    if (this.still())
      return this.setState({
        cam: to,
      });
    const t0 = Date.now();
    const step = () => {
      const p = Math.min(1, Math.max(0, (Date.now() - t0) / ms));
      const e = 1 - Math.pow(1 - p, 4);
      const c: Sample = {};
      for (const k in to) c[k] = from[k] + (to[k] - from[k]) * e;
      this.setState({
        cam: p === 1 ? to : c,
      });
      if (p < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  put(x: Sample, y: Sample) {
    const c = this.state.cam;
    const r = (44 * Math.PI) / 180;
    const v = (y - c.y) * c.z;
    const s = 900 / (900 - v * Math.sin(r));
    return {
      sx: screenWidth() / 2 + (x - c.x) * c.z * s,
      sy: 350 + v * Math.cos(r) * s,
      s,
    };
  }
  renderVals() {
    const s: Sample = this.state;
    const c = s.cam;
    const rs = (x: Sample) => '\u20B9' + x.toLocaleString('en-IN');
    const need: Sample = [0, 5, 7][s.party];
    const ok = (t: Sample) => !t.gone && t.seats >= need;
    const cur: Sample = this.TABLES.find((t) => t.id === s.sel);
    const pick = (t: Sample) => {
      this.setState({
        sel: t.id,
      });
      this.fly(
        {
          x: 170 + (t.x - 170) * 0.08,
          y: 206 + (t.y - 206) * 0.22,
          z: 1.05,
        },
        600,
      );
    };
    const v: Sample = {
      evo: demo.curEv(),
      isPlan: !s.list,
      isList: s.list,
      togL: s.list ? 'Show the floor plan' : 'Show as a list',
      tog: () =>
        this.setState({
          list: !s.list,
        }),
      ground: `translate(${screenWidth() / 2}px,350px) perspective(900px) rotateX(44deg) scale(${c.z}) translate(${-c.x}px,${-c.y}px)`,
      dj: this.put(170, 12),
      bar: this.put(268, 370),
      door: this.put(70, 372),
    };
    const b = this.put(170, 46);
    v.beams = `translate(${b.sx}px,${b.sy}px)`;
    v.tables = this.TABLES.map((t) => {
      const on = t.id === s.sel;
      const can = ok(t);
      const p = this.put(t.x, t.y);
      return {
        ...t,
        sx: p.sx,
        sy: p.sy,
        k: p.s * (on ? 1.16 : 1),
        on: on ? 'true' : 'false',
        off: !can,
        lx: t.x - t.w / 2,
        ly: t.y - t.h / 2,
        r: t.w === t.h ? 19 : 10,
        bg: on ? '#FF4400' : can ? '#FFD2B8' : '#24191B',
        bd: on ? '#FFB08A' : can ? '#FFF1E8' : '#4A3B3E',
        gl: on
          ? '0 0 34px 12px rgba(255,68,0,.75)'
          : can
            ? '0 0 20px 4px rgba(255,170,120,.42)'
            : 'none',
        z: on ? 500 : Math.round(100 + p.sy),
        o: can || t.gone ? 1 : 0.6,
        sign: on ? 'Table ' + t.id : t.gone ? 'Taken' : String(t.id),
        sc: on ? '#FF4400' : '#fff',
        sb: on ? '#FF4400' : can ? '#fff' : '#3A2C2F',
        sf: on ? '#000' : can ? '#000' : '#E6DCD9',
        pole: can ? 22 : 0,
        lift: can ? 26 : 0,
        lb: on ? '#4A0A16' : '#1A1A1A',
        lo: can ? 1 : 0.6,
        side: t.gone ? 'Taken' : !can ? 'Too small' : rs(t.min),
        lbl:
          'Table ' +
          t.id +
          ', ' +
          t.at +
          ', up to ' +
          t.seats +
          ' people, ' +
          (t.gone ? 'taken' : rs(t.min)),
        go: () => {
          if (can) pick(t);
        },
      };
    });
    v.c = {
      id: cur.id,
      at: cur.at,
      seats: cur.seats,
      now: rs(cur.min / 5),
      rest: rs(cur.min * 0.8) + ' more',
    };
    v.booking = {
      n: cur.id,
      seats: cur.seats,
      min: cur.min,
    };
    v.book = () =>
      this.setState({
        paying: true,
      });
    v.paying = !!s.paying;
    v.home = () =>
      this.setState({
        paying: false,
      });
    [0, 1, 2].forEach((k) => {
      const on = s.party === k;
      v['pa' + k] = on ? 'true' : 'false';
      v['pb' + k] = on ? '#fff' : 'rgba(0,0,0,.42)';
      v['pc' + k] = on ? '#000' : '#fff';
      v['pg' + k] = () => {
        const min: Sample = [0, 5, 7][k];
        const keep =
          cur.seats >= min ? cur : this.TABLES.filter((t) => !t.gone && t.seats >= min).pop();
        this.setState({
          party: k,
        });
        if (keep !== cur) pick(keep);
      };
    });
    return v;
  }
  override render() {
    const {
      bar,
      beams,
      book,
      booking,
      c,
      dj,
      door,
      evo,
      ground,
      home,
      isList,
      isPlan,
      pa0,
      pa1,
      pa2,
      paying,
      pb0,
      pb1,
      pb2,
      pc0,
      pc1,
      pc2,
      pg0,
      pg1,
      pg2,
      tables,
      tog,
      togL,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 520,
            background:
              'radial-gradient(90% 60% at 50% 34%,rgba(255,40,20,.5),rgba(255,40,20,0)),linear-gradient(180deg,#A90A1F 0,#5E0611 24%,#1C0308 60%,#000)',
          }}
        />
        {isPlan ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
            }}
          >
            <Box
              style={{
                position: 'absolute',
                inset: 0,
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 0,
                  height: 0,
                  transformOrigin: '0 0',
                  transform: ground,
                }}
              >
                <Svg
                  width={340}
                  height={400}
                  viewBox="0 0 340 400"
                  fill="none"
                  color="#fff"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    overflow: 'visible',
                  }}
                >
                  <Rect
                    x={4}
                    y={22}
                    width={332}
                    height={364}
                    rx={18}
                    fill="#12080A"
                    stroke="rgba(255,255,255,.28)"
                    strokeWidth={2}
                  />
                  <Rect x={86} y={119} width={168} height={170} rx={8} fill="#0A0204" />
                  <Rect x={91} y={124} width={18} height={16} rx={2} fill="#C21028" opacity={0.8} />
                  <Rect
                    x={91}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.95}
                  />
                  <Rect
                    x={91}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.55}
                  />
                  <Rect
                    x={91}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.35}
                  />
                  <Rect
                    x={91}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.95}
                  />
                  <Rect x={91} y={214} width={18} height={16} rx={2} fill="#2A0308" opacity={0.8} />
                  <Rect
                    x={91}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.55}
                  />
                  <Rect x={91} y={250} width={18} height={16} rx={2} fill="#2A0308" opacity={0.8} />
                  <Rect
                    x={91}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.55}
                  />
                  <Rect
                    x={111}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={111}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.35}
                  />
                  <Rect
                    x={111}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.8}
                  />
                  <Rect
                    x={111}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.55}
                  />
                  <Rect
                    x={111}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.8}
                  />
                  <Rect
                    x={111}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.8}
                  />
                  <Rect
                    x={111}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={111}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.95}
                  />
                  <Rect
                    x={111}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.55}
                  />
                  <Rect
                    x={131}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.55}
                  />
                  <Rect
                    x={131}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.8}
                  />
                  <Rect
                    x={131}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={131}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={131}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.8}
                  />
                  <Rect
                    x={131}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.55}
                  />
                  <Rect
                    x={131}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.95}
                  />
                  <Rect
                    x={131}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.8}
                  />
                  <Rect
                    x={131}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.95}
                  />
                  <Rect
                    x={151}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.55}
                  />
                  <Rect
                    x={151}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.8}
                  />
                  <Rect
                    x={151}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.35}
                  />
                  <Rect
                    x={151}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.95}
                  />
                  <Rect
                    x={151}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.8}
                  />
                  <Rect
                    x={151}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.95}
                  />
                  <Rect
                    x={151}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.8}
                  />
                  <Rect
                    x={151}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.55}
                  />
                  <Rect
                    x={151}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.95}
                  />
                  <Rect
                    x={171}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.95}
                  />
                  <Rect
                    x={171}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.55}
                  />
                  <Rect
                    x={171}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.95}
                  />
                  <Rect
                    x={171}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.8}
                  />
                  <Rect
                    x={171}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.55}
                  />
                  <Rect
                    x={171}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.35}
                  />
                  <Rect
                    x={171}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.55}
                  />
                  <Rect
                    x={171}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.55}
                  />
                  <Rect
                    x={171}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.35}
                  />
                  <Rect
                    x={191}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.35}
                  />
                  <Rect
                    x={191}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.8}
                  />
                  <Rect
                    x={191}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.95}
                  />
                  <Rect
                    x={191}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.35}
                  />
                  <Rect
                    x={211}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.55}
                  />
                  <Rect
                    x={211}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.8}
                  />
                  <Rect
                    x={211}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#C21028"
                    opacity={0.8}
                  />
                  <Rect
                    x={211}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.55}
                  />
                  <Rect
                    x={211}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.35}
                  />
                  <Rect
                    x={211}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.35}
                  />
                  <Rect
                    x={211}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.55}
                  />
                  <Rect
                    x={211}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.8}
                  />
                  <Rect
                    x={211}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#7A0817"
                    opacity={0.35}
                  />
                  <Rect
                    x={231}
                    y={124}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.55}
                  />
                  <Rect
                    x={231}
                    y={142}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#4A0510"
                    opacity={0.55}
                  />
                  <Rect
                    x={231}
                    y={160}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.35}
                  />
                  <Rect
                    x={231}
                    y={178}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF4400"
                    opacity={0.35}
                  />
                  <Rect
                    x={231}
                    y={196}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#FF7A3C"
                    opacity={0.55}
                  />
                  <Rect
                    x={231}
                    y={214}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.55}
                  />
                  <Rect
                    x={231}
                    y={232}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.35}
                  />
                  <Rect
                    x={231}
                    y={250}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.95}
                  />
                  <Rect
                    x={231}
                    y={268}
                    width={18}
                    height={16}
                    rx={2}
                    fill="#2A0308"
                    opacity={0.55}
                  />
                  <Rect x={132} y={36} width={76} height={26} rx={6} fill="#FF4400" />
                  <Circle cx={152} cy={49} r={9} fill="#000" />
                  <Circle cx={188} cy={49} r={9} fill="#000" />
                  <Rect x={165} y={42} width={10} height={14} rx={2} fill="#000" />
                  <Rect x={216} y={362} width={104} height={16} rx={8} fill="#2E2426" />
                  <Path d="M44 386h52" stroke="#0E0506" strokeWidth={6} />
                  <Path d="M44 386h52" stroke="#fff" strokeWidth={2} strokeDasharray="3 5" />
                </Svg>
                {tables.map((t: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      position: 'absolute',
                      left: t.lx,
                      top: t.ly,
                      width: t.w,
                      height: t.h,
                      borderRadius: t.r,
                      background: t.bg,
                      boxShadow: t.gl,
                      transition: 'background .25s,box-shadow .25s',
                      borderWidth: 2,
                      borderColor: t.bd,
                    }}
                  />
                ))}
              </Box>
            </Box>
            <Box
              quiet
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '100%',
                height: 560,
                transform: beams,
                transformOrigin: '0 0',
                mixBlendMode: 'screen',
                pointerEvents: 'none',
              }}
            >
              <Svg width={440} height={290} style={{ position: 'absolute', left: -220, top: 0 }}>
                <Defs>
                  <LinearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FF5A2A" stopOpacity={0.16} />
                    <Stop offset="0.92" stopColor="#FF5A2A" stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                {BEAMS.map((d) => (
                  <Path key={d} d={d} fill="url(#beam)" />
                ))}
              </Svg>
            </Box>
            <T
              quiet
              lines={1}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate(${dj.sx}px,${dj.sy}px) translate(-50%,-50%)`,
                color: '#fff',
                fontSize: 13,
                fontWeight: '600',
                textShadow: '0 0 6px #000,0 0 10px #000',
              }}
            >
              DJ
            </T>
            <T
              quiet
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate(${bar.sx}px,${bar.sy}px) translate(-50%,-50%)`,
                color: '#fff',
                fontSize: 13,
                fontWeight: '600',
                textShadow: '0 0 6px #000',
              }}
            >
              Bar
            </T>
            <T
              quiet
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate(${door.sx}px,${door.sy}px) translate(-50%,-50%)`,
                color: '#fff',
                fontSize: 13,
                fontWeight: '600',
                textShadow: '0 0 6px #000',
              }}
            >
              Entrance
            </T>
            {tables.map((t: Sample, i: Sample) => (
              <Tap
                key={i}
                label={t.lbl}
                onPress={t.go}
                disabled={t.off}
                on={t.on}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 56,
                  height: 64,
                  marginTop: -58,
                  marginLeft: -28,
                  transformOrigin: '50% 90%',
                  transform: `translate(${t.sx}px,${t.sy}px) scale(${t.k})`,
                  zIndex: t.z,
                  opacity: t.o,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    left: '50%',
                    bottom: 6,
                    width: 2,
                    height: t.pole,
                    marginLeft: -1,
                    background: t.sc,
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    left: '50%',
                    bottom: t.lift,
                    transform: 'translateX(-50%)',
                    height: 30,
                    width: t.sign.length > 2 ? 26 + t.sign.length * 8 : 26,
                    borderRadius: 9,
                    background: t.sb,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0,0,0,.6)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      color: t.sf,
                      fontSize: 15,
                      fontWeight: '700',
                      flexShrink: 0,
                    }}
                  >
                    {t.sign}
                  </T>
                </Box>
              </Tap>
            ))}
          </Box>
        ) : null}
        <Box
          quiet
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            left: 0,
            height: 400,
            background: 'linear-gradient(180deg,rgba(0,0,0,0),#000 24%)',
            pointerEvents: 'none',
          }}
        />
        {isList ? (
          <Scroll
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: 172,
              height: 372,
            }}
            inside={{
              gap: 8,
            }}
          >
            {tables.map((t: Sample, i: Sample) => (
              <Tap
                key={i}
                onPress={t.go}
                disabled={t.off}
                on={t.on}
                style={{
                  height: 68,
                  borderRadius: 22,
                  background: t.lb,
                  alignItems: 'center',
                  gap: 14,
                  paddingRight: 18,
                  paddingLeft: 14,
                  opacity: t.lo,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: t.sb,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: t.sf,
                      textAlign: 'left',
                      fontSize: 18,
                      fontWeight: '700',
                    }}
                  >
                    {t.id}
                  </T>
                </Box>
                <Box
                  style={{
                    flex: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    {t.at}
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#C8C8C8',
                      textAlign: 'left',
                      fontSize: 14,
                    }}
                  >
                    Up to {t.seats} people
                  </T>
                </Box>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 16,
                    fontWeight: '600',
                  }}
                >
                  {t.side}
                </T>
              </Tap>
            ))}
          </Scroll>
        ) : null}
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
          }}
        >
          <Box
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            <Tap
              label="Back"
              to="Tiers"
              back
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(30,0,6,.5)',
                alignItems: 'center',
                justifyContent: 'center',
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
                fontSize: 18,
                fontWeight: '600',
              }}
            >
              VIP tables
            </T>
            <Tap
              label={togL}
              onPress={tog}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(30,0,6,.5)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              {isPlan ? <Icon name="list" size={22} /> : null}
              {isList ? <Icon name="plan" size={22} /> : null}
            </Tap>
          </Box>
          <Box
            label="How many people"
            style={{
              gap: 8,
              marginTop: 14,
              flexDirection: 'row',
            }}
          >
            <Tap
              onPress={pg0}
              on={pa0}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: pb0,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                lines={1}
                style={{
                  color: pc0,
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Any size
              </T>
            </Tap>
            <Tap
              onPress={pg1}
              on={pa1}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: pb1,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                lines={1}
                style={{
                  color: pc1,
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                5 or more
              </T>
            </Tap>
            <Tap
              onPress={pg2}
              on={pa2}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                background: pb2,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                lines={1}
                style={{
                  color: pc2,
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                7 or more
              </T>
            </Tap>
          </Box>
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 120,
          }}
        >
          <Box
            live
            style={{
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: 12,
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                flexShrink: 1,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  fontSize: 32,
                  lineHeight: 35.2,
                  fontWeight: '600',
                  letterSpacing: -0.45,
                }}
              >
                Table {c.id}
              </T>
              <T
                style={{
                  marginTop: 5,
                  color: '#D0D0D0',
                  fontSize: 16,
                }}
              >
                {c.at}
              </T>
            </Box>
            <T
              lines={1}
              style={{
                flexShrink: 1,
                color: '#fff',
                textAlign: 'right',
                fontSize: 16,
                fontWeight: '600',
              }}
            >
              Up to {c.seats}
            </T>
          </Box>
          <Box
            style={{
              marginTop: 16,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,.16)',
              paddingTop: 14,
              gap: 8,
            }}
          >
            <Box
              style={{
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#D0D0D0',
                  fontSize: 16,
                }}
              >
                Entry for everyone, no queue
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#D0D0D0',
                  fontSize: 16,
                }}
              >
                Included
              </T>
            </Box>
            <Box
              style={{
                justifyContent: 'space-between',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#D0D0D0',
                  fontSize: 16,
                }}
              >
                Drinks and food at the club
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#D0D0D0',
                  fontSize: 16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {c.rest}
              </T>
            </Box>
          </Box>
        </Box>
        <Tap
          onPress={book}
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: safeBottom(34),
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
            Book table {c.id}
          </T>
          <T
            style={{
              flexShrink: 1,
              color: '#fff',
              fontSize: 19,
              fontWeight: '600',
              letterSpacing: -0.15,
              fontVariant: ['tabular-nums'],
            }}
          >
            {c.now} now
          </T>
        </Tap>
        {paying ? (
          <Layer onBack={home} style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <Checkout ev={evo} table={booking} back={home} />
          </Layer>
        ) : null}
      </Page>
    );
  }
}
