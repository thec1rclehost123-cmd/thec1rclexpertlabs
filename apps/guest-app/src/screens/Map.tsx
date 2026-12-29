import { Event } from '@/screens/Event';
import { Screen } from '@/screens/Screen';
import {
  Box,
  Icon,
  Img,
  Page,
  Scroll,
  Slides,
  T,
  Tap,
  lettering,
  makePan,
  safeBottom,
  safeTop,
  screenWidth,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 21 Map */
export class Map extends Screen {
  raf: Sample;
  g: Sample;
  renderVals() {
    const v: Sample = this._rv0() || {};
    v.evOn = !!this.state.evId;
    v.evId = this.state.evId || 'lamp';
    v.evBack = () =>
      this.setState({
        evId: null,
      });
    v.openEv = (id: Sample) => {
      const t = id;
      if (t) {
        this.setState({
          evId: t,
        });
      }
    };
    return v;
  }
  mid = screenWidth() / 2;
  f: Sample = [];
  start: Sample;
  move: Sample;
  pan = makePan(() => ({ start: this.start, move: this.move, end: () => undefined }));
  HOME = {
    x: 822,
    y: 668,
    z: 1.04,
    t: 46,
  };
  override state: Sample = {
    sel: 'lamp',
    cam: this.HOME,
    tab: 'All',
    moved: false,
    area: null,
  };
  override componentDidMount() {
    if (!this.still()) {
      const h = this.HOME;
      this.fly(h, 1300, {
        x: h.x,
        y: h.y - 30,
        z: 0.84,
        t: 6,
      });
    }
  }
  override componentWillUnmount() {
    cancelAnimationFrame(this.raf);
  }
  clamp(c: Sample) {
    return {
      ...c,
      x: Math.max(170, Math.min(1100, c.x)),
      y: Math.max(330 + Math.max(0, 1.6 - c.z) * 260, Math.min(930, c.y)),
      z: Math.max(0.9, Math.min(3, c.z)),
    };
  }
  // screen point of a place on the tilted ground, and the way back
  put(c: Sample, x: Sample, y: Sample) {
    const r = (c.t * Math.PI) / 180;
    const v = (y - c.y) * c.z;
    const s = 1000 / Math.max(60, 1000 - v * Math.sin(r));
    return {
      sx: this.mid + (x - c.x) * c.z * s,
      sy: 420 + v * Math.cos(r) * s,
      s,
    };
  }
  off(c: Sample, sx: Sample, sy: Sample) {
    const r = (c.t * Math.PI) / 180;
    const Y = sy - 420;
    const v = (Y * 1000) / (1000 * Math.cos(r) + Y * Math.sin(r));
    const s = 1000 / (1000 - v * Math.sin(r));
    return {
      x: (sx - this.mid) / s / c.z,
      y: v / c.z,
    };
  }
  fly(to: Sample, ms = 800, from: Sample = this.state.cam) {
    cancelAnimationFrame(this.raf);
    to = this.clamp(to);
    if (this.still())
      return this.setState({
        cam: to,
      });
    const dip = Math.min(
      0.55,
      (Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.z, to.z)) / 1600,
    );
    const t0 = Date.now();
    const L = Math.log;
    const step = () => {
      const p = Math.min(1, Math.max(0, (Date.now() - t0) / ms));
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const m = (k: Sample) => from[k] + (to[k] - from[k]) * e;
      this.setState({
        cam:
          p === 1
            ? to
            : {
                x: m('x'),
                y: m('y'),
                t: m('t'),
                z: Math.exp(L(from.z) + (L(to.z) - L(from.z)) * e - dip * Math.sin(Math.PI * e)),
              },
      });
      if (p < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  _rv0() {
    const E = [
      {
        id: 'lamp',
        n: 'Red Lamp',
        d: 19,
        date: 'Sat, 19 Dec',
        v: 'base',
        venue: 'The Basement',
        km: 1.7,
        p: 899,
        price: '₹899',
        img: 'img/poster-red-lamp.jpg',
        pos: '50% 0',
        t: 'RED LAMP',
        ts: "font-family:'Six Caps';font-size:47cqw;color:#FFE3DB;line-height:1;transform:scaleY(1.12);transform-origin:50% 0;white-space:nowrap;text-shadow:0 0 7px rgba(255,60,60,.8);top:35cqw",
        r: 1,
        go: true,
        stay: false,
      },
      {
        id: 'afro',
        n: 'House of Afro',
        d: 25,
        date: 'Fri, 25 Dec',
        v: 'base',
        venue: 'The Basement',
        km: 1.7,
        p: 599,
        price: '₹599',
        img: 'img/poster-house-of-afro.jpg',
        pos: '50% 50%',
        t: '',
        ts: '',
        r: 7,
        go: false,
        stay: true,
      },
      {
        id: 'gold',
        n: 'Gold Rush',
        d: 20,
        date: 'Sun, 20 Dec',
        v: 'kila',
        venue: 'Kila Hall',
        km: 2.1,
        p: 0,
        price: 'Guestlist',
        img: 'img/poster-gold-rush.jpg',
        pos: '50% 50%',
        t: 'Gold\nRush',
        ts: "font-family:'Gravitas One';font-size:25cqw;color:#FFE39A;line-height:.92;top:40cqw",
        r: 4,
        go: false,
        stay: true,
      },
      {
        id: 'eclipse',
        n: 'Eclipse',
        d: 26,
        date: 'Sat, 26 Dec',
        v: 'kila',
        venue: 'Kila Hall',
        km: 2.1,
        p: 499,
        price: '₹499',
        img: 'img/poster-eclipse.jpg',
        pos: '50% 0',
        t: '',
        ts: '',
        r: 6,
        go: false,
        stay: true,
      },
      {
        id: 'aqua',
        n: 'Aqua Sundays',
        d: 27,
        date: 'Sun, 27 Dec',
        v: 'pool',
        venue: 'The Pool Deck',
        km: 2.7,
        p: 0,
        price: 'Free',
        img: 'img/poster-aqua-sundays.jpg',
        pos: '50% 50%',
        t: '',
        ts: '',
        r: 8,
        go: false,
        stay: true,
      },
      {
        id: 'redroom',
        n: 'Red Room',
        d: 18,
        date: 'Fri, 18 Dec',
        v: 'sub',
        venue: 'Substation',
        km: 3.4,
        p: 799,
        price: '₹799',
        img: 'img/poster-red-room.jpg',
        pos: '50% 0',
        t: '',
        ts: '',
        r: 9,
        go: false,
        stay: true,
      },
      {
        id: 'nosig',
        n: 'No Signal',
        d: 20,
        date: 'Sun, 20 Dec',
        v: 'sub',
        venue: 'Substation',
        km: 3.4,
        p: 1299,
        price: '₹1,299',
        img: 'img/poster-no-signal.jpg',
        pos: '50% 0',
        t: '',
        ts: '',
        r: 11,
        go: false,
        stay: true,
      },
      {
        id: 'midnight',
        n: 'Midnight Club',
        d: 19,
        date: 'Sat, 19 Dec',
        v: 'dist',
        venue: 'District Club',
        km: 5.2,
        p: 699,
        price: '₹699',
        img: 'img/poster-midnight-club.jpg',
        pos: '50% 50%',
        t: '',
        ts: '',
        r: 10,
        go: false,
        stay: true,
      },
      {
        id: 'neon',
        n: 'Neon District',
        d: 31,
        date: 'Thu, 31 Dec',
        v: 'dist',
        venue: 'District Club',
        km: 5.2,
        p: 1999,
        price: '₹1,999',
        img: 'img/poster-neon-district.jpg',
        pos: '50% 0',
        t: '',
        ts: '',
        r: 2,
        go: false,
        stay: true,
      },
      {
        id: 'laser',
        n: 'Laser Church',
        d: 18,
        date: 'Fri, 18 Dec',
        v: 'bunker',
        venue: 'Bunker X',
        km: 5.7,
        p: 799,
        price: '₹799',
        img: 'img/poster-laser-church.jpg',
        pos: '50% 60%',
        t: 'Laser\nChurch',
        ts: "font-family:'Jacquard 24';font-size:30cqw;color:#C9FFD3;line-height:.74;text-shadow:0 0 22px #00C94B;top:20cqw",
        r: 5,
        go: false,
        stay: true,
      },
      {
        id: 'disco',
        n: 'Disco Inferno',
        d: 31,
        date: 'Thu, 31 Dec',
        v: 'glass',
        venue: 'Glasshouse',
        km: 12.5,
        p: 1999,
        price: '₹1,999',
        img: 'img/poster-disco-inferno.jpg',
        pos: '30% 0',
        t: 'DISCO\nINFERNO',
        ts: "font-family:'Monoton';font-size:16cqw;color:#FFC2EC;line-height:1.05;text-shadow:0 0 9px #FF3FB4;top:44cqw",
        r: 3,
        go: false,
        stay: true,
      },
    ];
    const V = [
      {
        id: 'base',
        n: 'The Basement',
        x: 748,
        y: 624,
      },
      {
        id: 'kila',
        n: 'Kila Hall',
        x: 680,
        y: 746,
      },
      {
        id: 'glass',
        n: 'Glasshouse',
        x: 218,
        y: 514,
      },
      {
        id: 'sub',
        n: 'Substation',
        x: 918,
        y: 667,
      },
      {
        id: 'bunker',
        n: 'Bunker X',
        x: 986,
        y: 555,
      },
      {
        id: 'dist',
        n: 'District Club',
        x: 845,
        y: 474,
      },
      {
        id: 'pool',
        n: 'The Pool Deck',
        x: 772,
        y: 825,
      },
    ];
    const HOODS = [
      ['Shivajinagar', 524, 657],
      ['Aundh', 325, 509],
      ['Deccan', 486, 749],
      ['Hadapsar', 956, 815],
      ['Wagholi', 1170, 407],
      ['Kothrud', 350, 799],
      ['Lohegaon', 898, 326],
      ['Katraj', 583, 1044],
      ['Vishrantwadi', 670, 443],
      ['Magarpatta', 918, 743],
      ['Koregaon Park', 748, 644],
      ['Camp', 680, 766],
      ['Baner', 218, 534],
      ['Mundhwa', 918, 687],
      ['Kharadi', 986, 575],
      ['Viman Nagar', 845, 494],
      ['Wanowrie', 772, 845],
    ];
    const st: Sample = this.state;
    const v: Sample = {};
    const cam = st.cam;
    const NEAR = 2.2;
    const near = cam.z > 1.55;
    const KEEP: Sample = {
      All: () => true,
      Tonight: (e: Sample) => e.d === 14,
      Weekend: (e: Sample) => e.d >= 18 && e.d <= 20,
      Free: (e: Sample) => e.p === 0,
      Trending: (e: Sample) => e.r <= 4,
    };
    const pool = E.filter(KEEP[st.tab]);
    const list = st.area ? pool.filter((e) => st.area.includes(e.v)) : pool;
    const cur = list.find((e) => e.id === st.sel) || list[0];
    const idx = cur ? list.indexOf(cur) : 0;
    const spot: Sample = (id: Sample) => V.find((x) => x.id === id);
    const at = (p: Sample, z: Sample) => {
      const c = {
        ...this.HOME,
        z,
      };
      const o = this.off(c, this.mid, 505);
      return {
        ...c,
        x: p.x - o.x,
        y: p.y - o.y,
      };
    };
    const zoomTo = (e: Sample, extra: Sample) => {
      this.setState({
        sel: e.id,
        moved: false,
        ...extra,
      });
      this.fly(at(spot(e.v), Math.max(NEAR, cam.z)), 850);
    };
    const see = (e: Sample, extra: Sample = {}) => {
      this.setState({
        sel: e.id,
        ...extra,
      });
      if (near) return this.fly(at(spot(e.v), cam.z), 900);
      const p: Sample = spot(e.v);
      const q = this.put(this.HOME, p.x, p.y);
      const ok = q.sx > 40 && q.sx < 350 && q.sy > 250 && q.sy < 640;
      this.fly(ok ? this.HOME : at(p, this.HOME.z), 700);
    };
    v.pins = V.map((p, i) => {
      const l: Sample = pool.filter((e) => e.v === p.id);
      if (!l.length) return null;
      const on = !!cur && cur.v === p.id;
      const e = on ? cur : l[0];
      const back = l.find((x: Sample) => x !== e);
      return {
        ...p,
        e,
        back: back || e,
        more: l.length > 1,
        count: String(l.length),
        on,
        lbl: p.n + ', ' + (l.length > 1 ? l.length + ' events' : l[0].n),
        sx: this.put(cam, p.x, p.y).sx,
        sy: this.put(cam, p.x, p.y).sy,
        b: on ? '#FF4400' : '#fff',
        bw: on ? 3 : 2,
        s: on ? 1.22 : 1,
        rot: on ? 0 : i % 2 ? 4 : -5,
        gl: on ? 1 : 0.55,
        gs: Math.min(1, 1.5 / cam.z),
        dl: 500 + i * 70,
        go: () => {
          zoomTo(on && near ? l[(l.indexOf(cur) + 1) % l.length] : on ? cur : l[0], {
            area: null,
          });
        },
      };
    }).filter(Boolean);
    v.pins.forEach((p: Sample) => {
      p.k = Math.min(1.6, 0.86 * Math.pow(this.put(cam, p.x, p.y).s, 1.1) * Math.pow(cam.z, 0.6));
      p.z = p.on ? 1500 : 100 + Math.round(Math.max(0, Math.min(1300, p.sy)));
    });
    v.hoods = HOODS.map(([n, x, y]: Sample) => {
      const q = this.put(cam, x, y + 8);
      return {
        n,
        ...q,
        o: v.pins.some((p: Sample) => {
          const k = p.k * p.s;
          const h = n.length * 3.4 + 4;
          return (
            Math.abs(p.sx - q.sx) < 33 * k + h &&
            q.sy > p.sy - 94 * k - 8 &&
            q.sy < p.sy + (p.on && near ? 52 : 6)
          );
        })
          ? 0
          : Math.max(0, Math.min(0.9, (q.sy - 190) / 90, (680 - q.sy) / 30)),
      };
    });
    v.me = {
      ...this.put(cam, 765, 699),
      z: 50,
    };
    v.close = near;
    v.spot = cur
      ? {
          ...this.put(cam, spot(cur.v).x, spot(cur.v).y),
          n: spot(cur.v).n,
        }
      : {
          sx: 0,
          sy: -99,
          n: '',
        };
    v.ground = `translate(${this.mid}px,420px) perspective(1000px) rotateX(${cam.t}deg) scale(${cam.z}) translate(${-cam.x}px,${-cam.y}px)`;
    v.moved = st.moved;
    // one finger drags the ground, two fingers pinch; the place you grab stays under your finger
    const grab = () => {
      const l: Sample = this.f;
      const c = this.state.cam;
      const m: Sample =
        l.length > 1
          ? {
              x: (l[0].x + l[1].x) / 2,
              y: (l[0].y + l[1].y) / 2,
            }
          : l[0];
      if (!m) return (this.g = null);
      const o = this.off(c, m.x, m.y);
      this.g = {
        x: c.x + o.x,
        y: c.y + o.y,
        z: c.z,
        d: l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0,
        m,
      };
    };
    const land = (y: number) => Math.max(130, y);
    this.start = (f: Sample) => {
      this.f = f.map((p: Sample) => ({ x: p.x, y: land(p.y) }));
      cancelAnimationFrame(this.raf);
      grab();
    };
    this.move = (f: Sample) => {
      this.f = f.map((p: Sample) => ({ x: p.x, y: land(p.y) }));
      const l: Sample = this.f;
      const g = this.g;
      const two = l.length > 1;
      const m: Sample = two
        ? {
            x: (l[0].x + l[1].x) / 2,
            y: (l[0].y + l[1].y) / 2,
          }
        : l[0];
      const c = this.clamp({
        ...this.state.cam,
        t: this.HOME.t,
        z:
          two && g.d
            ? (g.z * Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)) / g.d
            : this.state.cam.z,
      });
      const o = this.off(c, m.x, m.y);
      this.setState({
        cam: this.clamp({
          ...c,
          x: g.x - o.x,
          y: g.y - o.y,
        }),
        moved: true,
      });
    };
    v.home = () => {
      this.setState({
        moved: false,
        area: null,
        sel: 'lamp',
      });
      this.fly(this.HOME, 800);
    };
    v.out = () => {
      const p = cur && this.put(this.HOME, spot(cur.v).x, spot(cur.v).y);
      this.setState({
        moved: false,
      });
      this.fly(
        !p || (p.sx > 40 && p.sx < this.mid * 2 - 40) ? this.HOME : at(spot(cur.v), this.HOME.z),
        800,
      );
    };
    v.searchArea = () =>
      this.setState({
        moved: false,
        area: V.filter((p) => {
          const q = this.put(cam, p.x, p.y);
          return q.sx > 0 && q.sx < this.mid * 2 && q.sy > 200 && q.sy < 690;
        }).map((p) => p.id),
      });
    v.pills = ['All', 'Tonight', 'Weekend', 'Free', 'Trending'].map((n) => ({
      n,
      on: st.tab === n,
      bg: st.tab === n ? '#FF6B3F' : '#1E1E1E',
      c: st.tab === n ? '#000' : '#fff',
      go: () => {
        const f = E.find(KEEP[n]);
        if (f)
          see(f, {
            tab: n,
            area: null,
            moved: false,
          });
        else {
          this.setState({ tab: n, area: null, moved: false });
          this.fly(this.HOME, 800);
        }
      },
    }));
    v.cards = list.map((e) => ({
      ...e,
      sh:
        e === cur
          ? 'inset 0 0 0 1px rgba(255,255,255,.34)'
          : 'inset 0 0 0 1px rgba(255,255,255,.1)',
    }));
    v.has = list.length > 0;
    v.empty = !list.length;
    v.slide = (n: number) => {
      const next = list[n];
      if (next) see(next);
    };
    v.idx = idx;
    v.emptyL = st.area ? 'Nothing on in this area' : 'Nothing on tonight';
    v.emptyB = st.area ? 'Show all of Pune' : 'See this weekend';
    v.emptyGo = st.area ? v.home : v.pills[2].go;
    return v;
  }
  override render() {
    const {
      idx,
      slide,
      cards,
      close,
      empty,
      emptyB,
      emptyGo,
      emptyL,
      evBack,
      evId,
      evOn,
      ground,
      has,
      home,
      hoods,
      me,
      moved,
      openEv,
      out,
      pills,
      pins,
      searchArea,
      spot,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          {...this.pan}
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            backgroundColor: '#000',
          }}
        >
          <Box
            quiet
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
              <Img
                src="img/map-night.webp"
                fit="fill"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 110,
                  width: 1240,
                  height: 1020,
                  maxWidth: 'none',
                }}
              />
              {pins.map((p: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    position: 'absolute',
                    left: p.x,
                    top: p.y,
                    width: 130,
                    height: 130,
                    marginTop: -65,
                    marginLeft: -65,
                    borderRadius: '50%',
                    background:
                      'radial-gradient(closest-side,rgba(255,96,24,.85),rgba(255,68,0,.3) 38%,rgba(255,68,0,0))',
                    opacity: p.gl,
                    transform: `scale(${p.gs})`,
                  }}
                />
              ))}
              <Box
                style={{
                  position: 'absolute',
                  left: 765,
                  top: 699,
                  width: 56,
                  height: 56,
                  marginTop: -28,
                  marginLeft: -28,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(closest-side,rgba(255,255,255,.34),rgba(255,255,255,.12) 70%,rgba(255,255,255,0))',
                }}
              />
            </Box>
          </Box>
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
            }}
          >
            {hoods.map((h: Sample, i: Sample) => (
              <T
                key={i}
                lines={1}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate(${h.sx}px,${h.sy}px) translate(-50%,-50%)`,
                  opacity: h.o,
                  color: '#F2F2F2',
                  fontSize: 12,
                  fontWeight: '600',
                  textShadow: '0 0 3px #000,0 0 6px #000,0 0 12px #000',
                }}
              >
                {h.n}
              </T>
            ))}
          </Box>
          <Box
            label="You are here"
            role="img"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: `translate(${me.sx}px,${me.sy}px)`,
              zIndex: me.z,
            }}
          >
            <Box
              style={{
                position: 'absolute',
                left: -10,
                top: -10,
                width: 20,
                height: 20,
                borderRadius: '50%',
                backgroundColor: '#fff',
                borderWidth: 5,
                borderColor: '#FF4400',
                boxShadow: '0 0 0 2px #000',
              }}
            />
          </Box>
          {pins.map((p: Sample, i: Sample) => (
            <Tap
              key={i}
              label={p.lbl}
              onPress={p.go}
              on={p.on}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 60,
                height: 92,
                marginTop: -92,
                marginLeft: -30,
                transformOrigin: '50% 100%',
                transform: `translate(${p.sx}px,${p.sy}px) scale(${p.k})`,
                zIndex: p.z,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: '50% 100%',
                  transform: `scale(${p.s})`,
                  transition: 'transform .3s cubic-bezier(.2,.9,.25,1)',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    transformOrigin: '50% 100%',
                    animation: `rise4 .5s cubic-bezier(.2,.9,.25,1) ${p.dl}ms both`,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: 0,
                      width: 2,
                      height: 24,
                      marginLeft: -1,
                      background: `linear-gradient(180deg,${p.b},rgba(255,255,255,.9))`,
                    }}
                  />
                  <Box
                    quiet
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: -3,
                      width: 8,
                      height: 6,
                      marginLeft: -4,
                      borderRadius: '50%',
                      backgroundColor: '#fff',
                      boxShadow: '0 0 10px 3px #FF4400',
                    }}
                  />
                  {p.more ? (
                    <Box
                      style={{
                        position: 'absolute',
                        left: 5,
                        top: 2,
                        transform: 'rotate(9deg)',
                        boxShadow: '0 0 0 2px #BDBDBD',
                        borderRadius: 12,
                      }}
                    >
                      <Box
                        measure
                        style={{
                          width: 50,
                          height: 64,
                          borderRadius: 12,
                          overflow: 'hidden',
                          backgroundColor: '#111',
                        }}
                      >
                        <Img
                          src={p.back.img}
                          at={p.back.pos}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                          }}
                        />
                        {p.back.t ? (
                          <T
                            quiet
                            style={{
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              color: '#fff',
                              textAlign: 'center',
                              ...lettering(p.back.ts),
                            }}
                          >
                            {p.back.t}
                          </T>
                        ) : null}
                      </Box>
                    </Box>
                  ) : null}
                  <Box
                    style={{
                      position: 'absolute',
                      left: 5,
                      top: 2,
                      transform: `rotate(${p.rot}deg)`,
                      borderRadius: 12,
                      boxShadow: `0 0 0 ${p.bw}px ${p.b},0 8px 20px #000`,
                    }}
                  >
                    <Box
                      measure
                      style={{
                        width: 50,
                        height: 64,
                        borderRadius: 12,
                        overflow: 'hidden',
                        backgroundColor: '#111',
                      }}
                    >
                      <Img
                        src={p.back.img}
                        at={p.back.pos}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      {p.back.t ? (
                        <T
                          quiet
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            color: '#fff',
                            textAlign: 'center',
                            ...lettering(p.back.ts),
                          }}
                        >
                          {p.back.t}
                        </T>
                      ) : null}
                    </Box>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 5,
                      top: 2,
                      transform: `rotate(${p.rot}deg)`,
                      borderRadius: 12,
                      boxShadow: `0 0 0 3px ${p.b},0 8px 20px #000`,
                    }}
                  >
                    <Box
                      measure
                      style={{
                        width: 50,
                        height: 64,
                        borderRadius: 12,
                        overflow: 'hidden',
                        backgroundColor: '#111',
                      }}
                    >
                      <Img
                        src={p.e.img}
                        at={p.e.pos}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                        }}
                      />
                      {p.e.t ? (
                        <T
                          quiet
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            color: '#fff',
                            textAlign: 'center',
                            ...lettering(p.e.ts),
                          }}
                        >
                          {p.e.t}
                        </T>
                      ) : null}
                    </Box>
                  </Box>
                  {p.more ? (
                    <Box
                      style={{
                        position: 'absolute',
                        right: -6,
                        top: -7,
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: '#FF4400',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 0 0 2px #000',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#000',
                          fontSize: 13,
                          fontWeight: '700',
                          flexShrink: 1,
                        }}
                      >
                        {p.count}
                      </T>
                    </Box>
                  ) : null}
                </Box>
              </Box>
            </Tap>
          ))}
          {close ? (
            <Box
              quiet
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                zIndex: 2000,
                transform: `translate(${spot.sx}px,${spot.sy}px) translate(-50%,14px)`,
                height: 30,
                paddingHorizontal: 13,
                borderRadius: 15,
                backgroundColor: '#000',
                alignItems: 'center',
                pointerEvents: 'none',
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <T
                lines={1}
                style={{
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                {spot.n}
              </T>
            </Box>
          ) : null}
        </Box>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 270,
            background: 'linear-gradient(180deg,#000 30%,rgba(0,0,0,.72) 60%,rgba(0,0,0,0))',
            pointerEvents: 'none',
          }}
        />
        <Box
          quiet
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            left: 0,
            height: 270,
            background: 'linear-gradient(180deg,rgba(0,0,0,0),#000 88%)',
            pointerEvents: 'none',
          }}
        />
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: safeTop(54),
            alignItems: 'center',
            gap: 8,
            flexDirection: 'row',
          }}
        >
          <Tap
            label="Back to Explore"
            to="Explore"
            back
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(22,22,22,.94)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 6px 20px rgba(0,0,0,.5)',
              width: 50,
              height: 50,
              borderRadius: 25,
              flexDirection: 'row',
            }}
          >
            <Icon name="back" size={22} />
          </Tap>
          <Box
            style={{
              flex: 1,
              height: 50,
              borderRadius: 25,
              backgroundColor: 'rgba(22,22,22,.94)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 6px 20px rgba(0,0,0,.5)',
              alignItems: 'center',
              paddingRight: 3,
              flexDirection: 'row',
              boxSizing: 'content-box',
            }}
          >
            <Tap
              to="Search"
              style={{
                flex: 1,
                height: 50,
                paddingLeft: 17,
                alignItems: 'center',
                gap: 10,
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <Icon name="search" size={20} color="#C8C8C8" />
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 16,
                  flexShrink: 1,
                }}
              >
                Search Pune
              </T>
            </Tap>
            <Tap
              label="Filters"
              to="Filters"
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="filters" size={21} />
            </Tap>
          </Box>
        </Box>
        <Scroll
          across
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: safeTop(54) + 48,
          }}
          inside={{
            gap: 8,
            paddingTop: 14,
            paddingHorizontal: 16,
            paddingBottom: 26,
            flexDirection: 'row',
          }}
        >
          {pills.map((k: Sample, i: Sample) => (
            <Tap
              key={i}
              onPress={k.go}
              on={k.on}
              style={{
                height: 44,
                borderRadius: 22,
                paddingHorizontal: 15,
                background: k.bg,
                boxShadow: '0 4px 14px rgba(0,0,0,.45)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                lines={1}
                style={{
                  color: k.c,
                  fontWeight: '600',
                  fontSize: 14,
                }}
              >
                {k.n}
              </T>
            </Tap>
          ))}
        </Scroll>
        {moved ? (
          <Tap
            onPress={searchArea}
            style={{
              position: 'absolute',
              left: '50%',
              top: 176,
              transform: 'translateX(-50%)',
              height: 44,
              paddingHorizontal: 20,
              borderRadius: 22,
              backgroundColor: '#fff',
              boxShadow: '0 6px 20px rgba(0,0,0,.6)',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <T
              lines={1}
              style={{
                color: '#000',
                fontSize: 15,
                fontWeight: '600',
              }}
            >
              Search this area
            </T>
          </Tap>
        ) : null}
        {close ? (
          <Tap
            label="Zoom out to the whole city"
            onPress={out}
            style={{
              position: 'absolute',
              right: 16,
              bottom: 234,
              width: 50,
              height: 50,
              borderRadius: 25,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(22,22,22,.94)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 6px 20px rgba(0,0,0,.5)',
              flexDirection: 'row',
            }}
          >
            <Icon name="spread" size={22} />
          </Tap>
        ) : null}
        <Tap
          label="Back to my location"
          onPress={home}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(22,22,22,.94)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 6px 20px rgba(0,0,0,.5)',
            position: 'absolute',
            right: 16,
            bottom: 174,
            width: 50,
            height: 50,
            borderRadius: 25,
            flexDirection: 'row',
          }}
        >
          <Icon name="locate" size={22} />
        </Tap>
        <Tap
          to="https://www.openstreetmap.org/copyright"
          style={{
            position: 'absolute',
            left: 18,
            bottom: 160,
          }}
        >
          <T
            style={{
              color: '#B0B0B0',
              fontSize: 12,
              lineHeight: 40,
            }}
          >
            © OpenStreetMap contributors
          </T>
        </Tap>
        {has ? (
          <Box
            style={{ position: 'absolute', left: 0, right: 0, bottom: safeBottom(28), height: 128 }}
          >
            <Slides index={idx} onIndex={slide} step={336} gap={10} side={32} height={128}>
              {cards.map((e: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    flexShrink: 1,
                  }}
                >
                  {e.go ? (
                    <Tap
                      to="Event"
                      style={{
                        width: 326,
                        height: 128,
                        borderRadius: 26,
                        backgroundColor: '#1A1A1A',
                        padding: 12,
                        alignItems: 'center',
                        gap: 14,
                        boxShadow: e.sh,
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        measure
                        style={{
                          width: 78,
                          height: 104,
                          borderRadius: 14,
                          overflow: 'hidden',
                          backgroundColor: '#111',
                        }}
                      >
                        <Img
                          src={e.img}
                          at={e.pos}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                          }}
                        />
                        {e.t ? (
                          <T
                            quiet
                            style={{
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              color: '#fff',
                              textAlign: 'center',
                              ...lettering(e.ts),
                            }}
                          >
                            {e.t}
                          </T>
                        ) : null}
                      </Box>
                      <Box
                        style={{
                          flex: 1,
                          alignSelf: 'stretch',
                          paddingVertical: 3,
                          boxSizing: 'content-box',
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 20,
                            lineHeight: 24,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          {e.n}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#C8C8C8',
                            fontSize: 15,
                            lineHeight: 21,
                          }}
                        >
                          {e.date} at 10 PM
                        </T>
                        <T
                          lines={1}
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            lineHeight: 21,
                          }}
                        >
                          {e.venue}, {e.km} km
                        </T>
                        <T
                          style={{
                            marginTop: 'auto',
                            color: '#FF6A33',
                            fontSize: 17,
                            fontWeight: '600',
                          }}
                        >
                          {e.price}
                        </T>
                      </Box>
                    </Tap>
                  ) : null}
                  {e.stay ? (
                    <Box
                      style={{
                        width: 326,
                        height: 128,
                        borderRadius: 26,
                        backgroundColor: '#1A1A1A',
                        padding: 12,
                        alignItems: 'center',
                        gap: 14,
                        boxShadow: e.sh,
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        measure
                        style={{
                          width: 78,
                          height: 104,
                          borderRadius: 14,
                          overflow: 'hidden',
                          backgroundColor: '#111',
                        }}
                      >
                        <Img
                          src={e.img}
                          at={e.pos}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                          }}
                        />
                        {e.t ? (
                          <T
                            quiet
                            style={{
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              color: '#fff',
                              textAlign: 'center',
                              ...lettering(e.ts),
                            }}
                          >
                            {e.t}
                          </T>
                        ) : null}
                      </Box>
                      <Box
                        style={{
                          flex: 1,
                          alignSelf: 'stretch',
                          paddingVertical: 3,
                          boxSizing: 'content-box',
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 20,
                            lineHeight: 24,
                            fontWeight: '600',
                            letterSpacing: -0.2,
                          }}
                        >
                          {e.n}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#C8C8C8',
                            fontSize: 15,
                            lineHeight: 21,
                          }}
                        >
                          {e.date} at 10 PM
                        </T>
                        <T
                          lines={1}
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            lineHeight: 21,
                          }}
                        >
                          {e.venue}, {e.km} km
                        </T>
                        <T
                          style={{
                            marginTop: 'auto',
                            color: '#FF6A33',
                            fontSize: 17,
                            fontWeight: '600',
                          }}
                        >
                          {e.price}
                        </T>
                      </Box>
                      <Tap
                        label={`Open ${e.n}`}
                        onPress={() => openEv(e.id)}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          zIndex: 3,
                          borderRadius: 'inherit',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    </Box>
                  ) : null}
                </Box>
              ))}
            </Slides>
          </Box>
        ) : null}
        {empty ? (
          <Box
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 28,
              height: 128,
              borderRadius: 26,
              backgroundColor: '#1A1A1A',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
              padding: 18,
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <T
              style={{
                color: '#fff',
                fontSize: 20,
                fontWeight: '600',
                letterSpacing: -0.2,
              }}
            >
              {emptyL}
            </T>
            <Tap
              onPress={emptyGo}
              style={{
                height: 48,
                paddingHorizontal: 22,
                borderRadius: 24,
                backgroundColor: '#fff',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                {emptyB}
              </T>
            </Tap>
          </Box>
        ) : null}
        {evOn ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 300,
              backgroundColor: '#000',
              animation: 'fade .28s ease-out',
            }}
          >
            <Event ev={evId} back={evBack} />
          </Box>
        ) : null}
      </Page>
    );
  }
}
