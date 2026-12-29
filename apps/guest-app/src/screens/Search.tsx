import { demo } from '@/data/demo';
import { Event } from '@/screens/Event';
import { Screen } from '@/screens/Screen';
import { Box, Field, Grid, Icon, Img, Page, Scroll, T, Tap, lettering, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 17 Search */
export class Search extends Screen {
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
  override state: Sample = {
    q: null,
    scope: 'All',
    f: null,
    recent: ['Red Lamp', 'Koregaon Park', 'Afrobeats'],
  };
  override componentDidMount() {
    if (!this.props.filtered) return;
    {
      const f = demo.get('filters');
      if (f)
        this.setState({
          f,
        });
    }
  }
  _rv0() {
    const E = [
      {
        id: 'laser',
        n: 'Laser Church',
        d: 18,
        date: 'Fri, 18 Dec',
        v: 'bunker',
        venue: 'Bunker X',
        area: 'Kharadi',
        km: 5.7,
        p: 799,
        price: '₹799',
        s: 'techno',
        b: ['tickets'],
        ho: 'THE C1RCLE',
        img: 'img/poster-laser-church.jpg',
        card: 'img/poster-laser-church.jpg',
        cpos: '50% 60%',
        pos: '50% 60%',
        t: 'Laser\nChurch',
        cs: "font-family:'Jacquard 24';font-size:30cqw;color:#C9FFD3;line-height:.74;text-shadow:0 0 22px #00C94B;top:29cqw",
        ts: "font-family:'Jacquard 24';font-size:30cqw;color:#C9FFD3;line-height:.74;text-shadow:0 0 22px #00C94B;top:20cqw",
        r: 5,
        go: false,
        stay: true,
        ch: '100%',
      },
      {
        id: 'lamp',
        n: 'Red Lamp',
        d: 19,
        date: 'Sat, 19 Dec',
        v: 'base',
        venue: 'The Basement',
        area: 'Koregaon Park',
        km: 1.7,
        p: 899,
        price: '₹899',
        s: 'techno',
        b: ['tickets', 'tables'],
        ho: 'THE C1RCLE',
        img: 'img/poster-red-lamp.jpg',
        card: 'img/poster-red-lamp.jpg',
        cpos: '50% 0',
        pos: '50% 0',
        t: 'RED LAMP',
        cs: "font-family:'Six Caps';font-size:47cqw;color:#FFE3DB;line-height:1;transform:scaleY(1.12);transform-origin:50% 0;white-space:nowrap;text-shadow:0 0 7px rgba(255,60,60,.8);top:28cqw",
        ts: "font-family:'Six Caps';font-size:47cqw;color:#FFE3DB;line-height:1;transform:scaleY(1.12);transform-origin:50% 0;white-space:nowrap;text-shadow:0 0 7px rgba(255,60,60,.8);top:35cqw",
        r: 1,
        go: true,
        stay: false,
        ch: '100%',
      },
      {
        id: 'gold',
        n: 'Gold Rush',
        d: 20,
        date: 'Sun, 20 Dec',
        v: 'kila',
        venue: 'Kila Hall',
        area: 'Camp',
        km: 2.1,
        p: 0,
        price: 'Guestlist',
        s: 'afrobeats',
        b: ['guestlist', 'tables'],
        ho: 'Kila Hall',
        img: 'img/poster-gold-rush.jpg',
        card: 'img/poster-gold-rush.jpg',
        cpos: '50% 50%',
        pos: '50% 50%',
        t: 'Gold\nRush',
        cs: "font-family:'Gravitas One';font-size:25cqw;color:#FFE39A;line-height:.92;top:31cqw",
        ts: "font-family:'Gravitas One';font-size:25cqw;color:#FFE39A;line-height:.92;top:40cqw",
        r: 4,
        go: false,
        stay: true,
        ch: '100%',
      },
      {
        id: 'disco',
        n: 'Disco Inferno',
        d: 31,
        date: 'Thu, 31 Dec',
        v: 'glass',
        venue: 'Glasshouse',
        area: 'Baner',
        km: 12.5,
        p: 1999,
        price: '₹1,999',
        s: 'live',
        b: ['tickets', 'tables'],
        ho: 'Glasshouse',
        img: 'img/poster-disco-inferno.jpg',
        card: 'img/poster-disco-inferno.jpg',
        cpos: '30% 0',
        pos: '30% 0',
        t: 'DISCO\nINFERNO',
        cs: "font-family:'Monoton';font-size:16cqw;color:#FFC2EC;line-height:1.05;text-shadow:0 0 9px #FF3FB4;top:36cqw",
        ts: "font-family:'Monoton';font-size:16cqw;color:#FFC2EC;line-height:1.05;text-shadow:0 0 9px #FF3FB4;top:44cqw",
        r: 3,
        go: false,
        stay: true,
        ch: '100%',
      },
      {
        id: 'eclipse',
        n: 'Eclipse',
        d: 26,
        date: 'Sat, 26 Dec',
        v: 'kila',
        venue: 'Kila Hall',
        area: 'Camp',
        km: 2.1,
        p: 499,
        price: '₹499',
        s: 'techno',
        b: ['tickets'],
        ho: 'THE C1RCLE',
        img: 'img/poster-eclipse.jpg',
        card: 'img/poster-eclipse.jpg',
        cpos: '50% 0',
        pos: '50% 0',
        t: '',
        cs: '',
        ts: '',
        r: 6,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'neon',
        n: 'Neon District',
        d: 31,
        date: 'Thu, 31 Dec',
        v: 'dist',
        venue: 'District Club',
        area: 'Viman Nagar',
        km: 5.2,
        p: 1999,
        price: '₹1,999',
        s: 'hiphop',
        b: ['tickets', 'tables'],
        ho: 'District Club',
        img: 'img/poster-neon-district.jpg',
        card: 'img/poster-neon-district.jpg',
        cpos: '50% 0',
        pos: '50% 0',
        t: '',
        cs: '',
        ts: '',
        r: 2,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'afro',
        n: 'House of Afro',
        d: 25,
        date: 'Fri, 25 Dec',
        v: 'base',
        venue: 'The Basement',
        area: 'Koregaon Park',
        km: 1.7,
        p: 599,
        price: '₹599',
        s: 'afrobeats',
        b: ['tickets', 'guestlist'],
        ho: 'House of Afro',
        img: 'img/poster-house-of-afro.jpg',
        card: 'img/poster-house-of-afro-wide.jpg',
        cpos: '50% 0',
        pos: '50% 50%',
        t: '',
        cs: '',
        ts: '',
        r: 7,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'aqua',
        n: 'Aqua Sundays',
        d: 27,
        date: 'Sun, 27 Dec',
        v: 'pool',
        venue: 'The Pool Deck',
        area: 'Wanowrie',
        km: 2.7,
        p: 0,
        price: 'Free',
        s: 'live',
        b: ['tickets'],
        ho: 'Aqua Sundays',
        img: 'img/poster-aqua-sundays.jpg',
        card: 'img/poster-aqua-sundays-wide.jpg',
        cpos: '50% 0',
        pos: '50% 50%',
        t: '',
        cs: '',
        ts: '',
        r: 8,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'redroom',
        n: 'Red Room',
        d: 18,
        date: 'Fri, 18 Dec',
        v: 'sub',
        venue: 'Substation',
        area: 'Mundhwa',
        km: 3.4,
        p: 799,
        price: '₹799',
        s: 'hiphop',
        b: ['tickets', 'guestlist'],
        ho: 'Substation',
        img: 'img/poster-red-room.jpg',
        card: 'img/poster-red-room.jpg',
        cpos: '50% 0',
        pos: '50% 0',
        t: '',
        cs: '',
        ts: '',
        r: 9,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'midnight',
        n: 'Midnight Club',
        d: 19,
        date: 'Sat, 19 Dec',
        v: 'dist',
        venue: 'District Club',
        area: 'Viman Nagar',
        km: 5.2,
        p: 699,
        price: '₹699',
        s: 'bollywood',
        b: ['tickets', 'tables'],
        ho: 'District Club',
        img: 'img/poster-midnight-club.jpg',
        card: 'img/poster-midnight-club-wide.jpg',
        cpos: '50% 0',
        pos: '50% 50%',
        t: '',
        cs: '',
        ts: '',
        r: 10,
        go: false,
        stay: true,
        ch: 'auto',
      },
      {
        id: 'nosig',
        n: 'No Signal',
        d: 20,
        date: 'Sun, 20 Dec',
        v: 'sub',
        venue: 'Substation',
        area: 'Mundhwa',
        km: 3.4,
        p: 1299,
        price: '₹1,299',
        s: 'techno',
        b: ['tickets'],
        ho: 'THE C1RCLE',
        img: 'img/poster-no-signal.jpg',
        card: 'img/poster-no-signal.jpg',
        cpos: '50% 0',
        pos: '50% 0',
        t: '',
        cs: '',
        ts: '',
        r: 11,
        go: false,
        stay: true,
        ch: 'auto',
      },
    ];
    const V = [
      {
        id: 'base',
        n: 'The Basement',
        h: '#VenueBasement',
        img: 'img/poster-night-school.jpg',
        pos: '50% 40%',
        s: 'Koregaon Park',
      },
      {
        id: 'kila',
        n: 'Kila Hall',
        h: '#VenueKila',
        img: 'img/poster-gold-rush.jpg',
        pos: '50% 30%',
        s: 'Camp',
      },
      {
        id: 'glass',
        n: 'Glasshouse',
        h: '#VenueGlasshouse',
        img: 'img/poster-disco-inferno.jpg',
        pos: '50% 0',
        s: 'Baner',
      },
      {
        id: 'sub',
        n: 'Substation',
        h: '#VenueSubstation',
        img: 'img/poster-laser-church.jpg',
        pos: '50% 40%',
        s: 'Mundhwa',
      },
      {
        id: 'bunker',
        n: 'Bunker X',
        h: '',
        img: 'img/poster-after-hours.jpg',
        pos: '50% 40%',
        s: 'Kharadi',
      },
      {
        id: 'dist',
        n: 'District Club',
        h: '',
        img: 'img/poster-neon-district.jpg',
        pos: '50% 0',
        s: 'Viman Nagar',
      },
      {
        id: 'pool',
        n: 'The Pool Deck',
        h: '',
        img: 'img/poster-aqua-sundays-square.jpg',
        pos: '50% 50%',
        s: 'Wanowrie',
      },
    ];
    const AR = [
      {
        n: 'Kaveh',
        s: 'House \u00B7 Deep house',
        k: 'house deep house dj',
        h: '#Artist',
        img: 'img/artist-2.jpg',
        pos: '50% 30%',
      },
      {
        n: 'Ishaan V',
        s: 'Disco \u00B7 House',
        k: 'disco nu-disco house dj',
        h: '#61A',
        img: 'img/artist-1.jpg',
        pos: '50% 30%',
      },
      {
        n: 'Sub Rosa',
        s: 'Afro house \u00B7 Amapiano',
        k: 'afro house afrobeats amapiano dj',
        h: '#61B',
        img: 'img/artist-3.jpg',
        pos: '50% 30%',
      },
    ];
    const H = [
      {
        n: 'THE C1RCLE',
        s: '18.2K followers',
        h: '#Host',
        img: 'img/crowd.jpg',
        pos: '44% 22%',
      },
      {
        n: 'District Club',
        s: '9.6K followers',
        h: '',
        img: 'img/poster-neon-district.jpg',
        pos: '50% 0',
      },
      {
        n: 'Aqua Sundays',
        s: '4.8K followers',
        h: '',
        img: 'img/poster-aqua-sundays-square.jpg',
        pos: '50% 50%',
      },
      {
        n: 'House of Afro',
        s: '6.3K followers',
        h: '',
        img: 'img/poster-house-of-afro-square.jpg',
        pos: '50% 50%',
      },
    ];
    const BLANK = {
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
    const q = this.state.q ?? this.props.q ?? '';
    const k = q.trim().toLowerCase().replace('’', "'");
    const on = !!this.props.filtered && !k;
    const v: Sample = {
      q,
    };
    const set = (x: Sample) =>
      this.setState({
        q: x,
        scope: 'All',
      });
    const ALSO: Sample = {
      techno: 'techno',
      hiphop: 'hip-hop hiphop',
      afrobeats: 'afrobeats',
      bollywood: 'bollywood',
      live: 'live music',
    };
    const has = (...w: Sample[]) => !!k && w.join(' ').toLowerCase().includes(k);
    const sc = this.state.scope;
    const ev = E.filter((e) =>
      has(
        e.n,
        e.venue,
        e.area,
        e.ho,
        ALSO[e.s],
        e.date,
        e.p === 0 ? 'free guestlist' : '',
        e.d === 31 ? "new year's eve nye" : '',
        e.v === 'pool' || e.v === 'glass' ? 'rooftops' : '',
      ),
    ).sort((a, b) => a.d - b.d);
    const tag = (x: Sample) => ({
      ...x,
      link: !!x.h,
      flat: !x.h,
    });
    const ve = V.filter((x) => has(x.n, x.s)).map(tag);
    const ho = H.filter((x) => has(x.n)).map(tag);
    const ar = AR.filter((x) => has(x.n, x.s, x.k)).map(tag);
    const hit = ev.length + ve.length + ho.length + ar.length > 0;
    v.type = (text: Sample) => set(text);
    v.clear = () => set('');
    v.tryQ = ['Techno', 'Afro beats', 'Bollywood', 'Free'];
    v.pickQ = (id: Sample) => set(id);
    v.typed = !!q;
    v.untyped = !q;
    v.home = !k && !on;
    v.typedHits = !!k && hit;
    v.none = !!k && !hit;
    v.recent = this.state.recent.map((t: Sample) => ({
      t,
      lbl: 'Remove ' + t,
      go: () => set(t),
      drop: () =>
        this.setState({
          recent: this.state.recent.filter((r: Sample) => r !== t),
        }),
    }));
    v.hasRecent = v.recent.length > 0;
    v.wipe = () =>
      this.setState({
        recent: [],
      });
    v.freeT = () => set('Free');
    v.discoT = () => set('Disco');
    v.poolT = () => set('Rooftops');
    v.technoT = () => set('Techno');
    const show = (n: Sample) => sc === 'All' || sc === n;
    v.scopes = [
      ['All', 1],
      ['Events', ev.length],
      ['Artists', ar.length],
      ['Venues', ve.length],
      ['Hosts', ho.length],
    ]
      .filter((s) => s[1])
      .map(([n]) => ({
        n,
        on: sc === n,
        go: () =>
          this.setState({
            scope: n,
          }),
        bg: sc === n ? '#FF6B3F' : 'rgba(255,255,255,.12)',
        c: sc === n ? '#000' : '#fff',
      }));
    v.events = ev;
    v.venues = ve;
    v.hosts = ho;
    v.hasE = ev.length > 0 && show('Events');
    v.hasV = ve.length > 0 && show('Venues');
    v.hasH = ho.length > 0 && show('Hosts');
    v.artists = ar;
    v.hasR = ar.length > 0 && show('Artists');
    const f = this.state.f || START;
    const put = (p: Sample) => {
      const n = {
        ...f,
        ...p,
      };
      save(n);
      this.setState({
        f: n,
      });
    };
    const SC: Sample = {
      techno: 'Techno',
      hiphop: 'Hip-hop',
      afrobeats: 'Afrobeats',
      bollywood: 'Bollywood',
      live: 'Live',
    };
    const BK: Sample = {
      tickets: 'Tickets',
      guestlist: 'Guestlist',
      tables: 'Tables',
    };
    const chips = [];
    if (f.a != null)
      chips.push([
        span(f),
        {
          a: null,
          b: null,
        },
      ]);
    if (f.max < 2000)
      chips.push([
        f.max === 0 ? 'Free only' : 'Up to ' + rupee(f.max),
        {
          max: 2000,
        },
      ]);
    f.scenes.forEach((s: Sample) =>
      chips.push([
        SC[s],
        {
          scenes: f.scenes.filter((x: Sample) => x !== s),
        },
      ]),
    );
    f.book.forEach((s: Sample) =>
      chips.push([
        BK[s],
        {
          book: f.book.filter((x: Sample) => x !== s),
        },
      ]),
    );
    if (f.km < 20)
      chips.push([
        'Within ' + f.km + ' km',
        {
          km: 20,
        },
      ]);
    const found = run(f);
    v.chips = chips.map(([n, p]) => ({
      n,
      lbl: 'Remove filter: ' + n,
      drop: () => put(p),
    }));
    v.nf = String(chips.length);
    v.badge = on && chips.length > 0;
    v.filtered = on;
    v.found = found;
    v.hasF = found.length > 0;
    v.noF = !found.length;
    v.nEvents = String(found.length);
    v.wEvents = found.length === 1 ? 'event' : 'events';
    v.sort = f.sort;
    return v;
  }
  override render() {
    const {
      artists,
      badge,
      chips,
      clear,
      discoT,
      evBack,
      evId,
      evOn,
      events,
      filtered,
      found,
      freeT,
      hasE,
      hasF,
      hasH,
      hasR,
      hasRecent,
      hasV,
      home,
      hosts,
      nEvents,
      nf,
      noF,
      none,
      openEv,
      pickQ,
      poolT,
      q,
      recent,
      scopes,
      sort,
      technoT,
      tryQ,
      type,
      typed,
      typedHits,
      untyped,
      venues,
      wEvents,
      wipe,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page
        scroll
        pinned={
          evOn ? (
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
          ) : null
        }
      >
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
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
          <Box
            style={{
              flex: 1,
              height: 50,
              borderRadius: 25,
              backgroundColor: 'rgba(255,255,255,.14)',
              alignItems: 'center',
              paddingRight: 3,
              paddingLeft: 16,
              gap: 10,
              flexDirection: 'row',
              boxSizing: 'content-box',
            }}
          >
            <Icon name="search" size={20} color="#C8C8C8" />
            <Field
              label="Search events, venues and hosts"
              placeholder="Events, venues, hosts"
              value={q}
              onChange={type}
              style={{
                flex: 1,
                color: '#fff',
                fontSize: 17,
                fontWeight: '500',
              }}
            />
            {typed ? (
              <Tap
                label="Clear search"
                onPress={clear}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="close" size={20} />
              </Tap>
            ) : null}
            {untyped ? (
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
                {badge ? (
                  <Box
                    style={{
                      position: 'absolute',
                      right: 1,
                      top: 2,
                      minWidth: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: '#FF4400',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        fontSize: 12,
                        fontWeight: '700',
                        flexShrink: 1,
                      }}
                    >
                      {nf}
                    </T>
                  </Box>
                ) : null}
              </Tap>
            ) : null}
          </Box>
        </Box>
        {home ? (
          <Box
            style={{
              paddingTop: 26,
              paddingBottom: 44,
              gap: 32,
            }}
          >
            {hasRecent ? (
              <Box
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <Box
                  style={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: 44,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      alignItems: 'center',
                      gap: 10,
                      flexDirection: 'row',
                      flexShrink: 1,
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
                      Recent{' '}
                      <T
                        style={{
                          color: '#FF4400',
                        }}
                      >
                        searches
                      </T>
                    </T>
                  </Box>
                  <Tap
                    onPress={wipe}
                    style={{
                      height: 44,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#FF6A33',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Clear all
                    </T>
                  </Tap>
                </Box>
                <Box
                  style={{
                    marginTop: 4,
                  }}
                >
                  {recent.map((r: Sample, i: Sample) => (
                    <Box
                      key={i}
                      style={{
                        alignItems: 'center',
                        height: 50,
                        flexDirection: 'row',
                      }}
                    >
                      <Tap
                        onPress={r.go}
                        style={{
                          flex: 1,
                          height: 50,
                          alignItems: 'center',
                          gap: 14,
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="clock" size={21} color="#A8A8A8" />
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '500',
                            letterSpacing: -0.1,
                            textAlign: 'left',
                            flexShrink: 1,
                          }}
                        >
                          {r.t}
                        </T>
                      </Tap>
                      <Tap
                        label={r.lbl}
                        onPress={r.drop}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: -12,
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="close" size={18} color="#A8A8A8" />
                      </Tap>
                    </Box>
                  ))}
                </Box>
              </Box>
            ) : null}
            <Box
              style={{
                paddingHorizontal: 16,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  minHeight: 44,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    Popular in{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      Pune
                    </T>
                  </T>
                </Box>
              </Box>
              <Grid
                cols={2}
                gap={10}
                style={{
                  marginTop: 10,
                }}
              >
                <Tap
                  onPress={freeT}
                  style={{
                    height: 92,
                    borderRadius: 20,
                    overflow: 'hidden',
                    backgroundColor: '#111',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-after-hours.jpg"
                    at="50% 46%"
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
                      background: 'linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.82))',
                    }}
                  />
                  <T
                    style={{
                      position: 'absolute',
                      left: 14,
                      bottom: 12,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Free entry
                  </T>
                </Tap>
                <Tap
                  onPress={discoT}
                  style={{
                    height: 92,
                    borderRadius: 20,
                    overflow: 'hidden',
                    backgroundColor: '#111',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-blue-hour.jpg"
                    at="50% 62%"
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
                      background: 'linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.82))',
                    }}
                  />
                  <T
                    style={{
                      position: 'absolute',
                      left: 14,
                      bottom: 12,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Disco nights
                  </T>
                </Tap>
                <Tap
                  onPress={poolT}
                  style={{
                    height: 92,
                    borderRadius: 20,
                    overflow: 'hidden',
                    backgroundColor: '#111',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-disco-inferno.jpg"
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
                      background: 'linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.82))',
                    }}
                  />
                  <T
                    style={{
                      position: 'absolute',
                      left: 14,
                      bottom: 12,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Rooftops
                  </T>
                </Tap>
                <Tap
                  onPress={technoT}
                  style={{
                    height: 92,
                    borderRadius: 20,
                    overflow: 'hidden',
                    backgroundColor: '#111',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    at="50% 55%"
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
                      background: 'linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.82))',
                    }}
                  />
                  <T
                    style={{
                      position: 'absolute',
                      left: 14,
                      bottom: 12,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Techno
                  </T>
                </Tap>
              </Grid>
            </Box>
            <Box>
              <Box
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <Box
                  style={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: 44,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      alignItems: 'center',
                      gap: 10,
                      flexDirection: 'row',
                      flexShrink: 1,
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
                </Box>
              </Box>
              <Scroll
                across
                inside={{
                  gap: 18,
                  paddingTop: 12,
                  paddingHorizontal: 16,
                  paddingBottom: 2,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="VenueBasement"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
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
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    The Basement
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Koregaon Park
                  </T>
                </Tap>
                <Tap
                  to="VenueKila"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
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
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Kila Hall
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Camp
                  </T>
                </Tap>
                <Tap
                  to="VenueGlasshouse"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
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
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Glasshouse
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Baner
                  </T>
                </Tap>
                <Tap
                  to="VenueSubstation"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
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
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Substation
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Mundhwa
                  </T>
                </Tap>
              </Scroll>
            </Box>
          </Box>
        ) : null}
        {typedHits ? (
          <Box
            style={{
              paddingTop: 16,
              paddingBottom: 44,
            }}
          >
            <Scroll
              across
              style={{
                marginTop: -14,
                marginBottom: -26,
              }}
              inside={{
                gap: 8,
                paddingTop: 14,
                paddingHorizontal: 16,
                paddingBottom: 26,
                flexDirection: 'row',
              }}
            >
              {scopes.map((s: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={s.go}
                  on={s.on}
                  style={{
                    height: 44,
                    paddingHorizontal: 17,
                    borderRadius: 22,
                    background: s.bg,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      color: s.c,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {s.n}
                  </T>
                </Tap>
              ))}
            </Scroll>
            <Box
              style={{
                paddingTop: 24,
                paddingHorizontal: 16,
                gap: 26,
              }}
            >
              {hasE ? (
                <Box>
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 10,
                        flexDirection: 'row',
                        flexShrink: 1,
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
                        Matching{' '}
                        <T
                          style={{
                            color: '#FF4400',
                          }}
                        >
                          events
                        </T>
                      </T>
                    </Box>
                  </Box>
                  <Grid
                    cols={2}
                    gap={10}
                    style={{
                      marginTop: 10,
                    }}
                  >
                    {events.map((e: Sample, i: Sample) => (
                      <Box key={i}>
                        {e.go ? (
                          <Tap
                            to="Event"
                            style={{
                              height: 236,
                              borderRadius: 24,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                position: 'absolute',
                                inset: 0,
                              }}
                            >
                              <Img
                                src={e.card}
                                at={e.cpos}
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  width: '100%',
                                  height: e.ch,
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
                                    ...lettering(e.cs),
                                  }}
                                >
                                  {e.t}
                                </T>
                              ) : null}
                            </Box>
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
                                  fontSize: 14,
                                  fontWeight: '600',
                                  flexShrink: 1,
                                }}
                              >
                                {e.date}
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
                                  fontSize: 18,
                                  lineHeight: 20.7,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {e.n}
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
                                {e.venue}, Pune
                              </T>
                              <T
                                style={{
                                  marginTop: 6,
                                  color: '#FF4400',
                                  fontSize: 16,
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
                              height: 236,
                              borderRadius: 24,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                position: 'absolute',
                                inset: 0,
                              }}
                            >
                              <Img
                                src={e.card}
                                at={e.cpos}
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  width: '100%',
                                  height: e.ch,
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
                                    ...lettering(e.cs),
                                  }}
                                >
                                  {e.t}
                                </T>
                              ) : null}
                            </Box>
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
                                  fontSize: 14,
                                  fontWeight: '600',
                                  flexShrink: 1,
                                }}
                              >
                                {e.date}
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
                                  fontSize: 18,
                                  lineHeight: 20.7,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {e.n}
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
                                {e.venue}, Pune
                              </T>
                              <T
                                style={{
                                  marginTop: 6,
                                  color: '#FF4400',
                                  fontSize: 16,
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
                  </Grid>
                </Box>
              ) : null}
              {hasR ? (
                <Box>
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 10,
                        flexDirection: 'row',
                        flexShrink: 1,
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
                        Matching{' '}
                        <T
                          style={{
                            color: '#FF4400',
                          }}
                        >
                          artists
                        </T>
                      </T>
                    </Box>
                  </Box>
                  <Box
                    style={{
                      marginTop: 4,
                    }}
                  >
                    {artists.map((r: Sample, i: Sample) => (
                      <Box key={i}>
                        {r.link ? (
                          <Tap
                            to={r.h}
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={r.img}
                                at={r.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {r.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {r.s}
                              </T>
                            </Box>
                            <Icon name="forward" size={20} color="#A0A0A0" weight={2} />
                          </Tap>
                        ) : null}
                        {r.flat ? (
                          <Box
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={r.img}
                                at={r.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {r.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {r.s}
                              </T>
                            </Box>
                          </Box>
                        ) : null}
                      </Box>
                    ))}
                  </Box>
                </Box>
              ) : null}
              {hasV ? (
                <Box>
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 10,
                        flexDirection: 'row',
                        flexShrink: 1,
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
                        Matching{' '}
                        <T
                          style={{
                            color: '#FF4400',
                          }}
                        >
                          venues
                        </T>
                      </T>
                    </Box>
                  </Box>
                  <Box
                    style={{
                      marginTop: 4,
                    }}
                  >
                    {venues.map((v: Sample, i: Sample) => (
                      <Box key={i}>
                        {v.link ? (
                          <Tap
                            to={v.h}
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={v.img}
                                at={v.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {v.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {v.s}
                              </T>
                            </Box>
                            <Icon name="forward" size={20} color="#A0A0A0" weight={2} />
                          </Tap>
                        ) : null}
                        {v.flat ? (
                          <Box
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={v.img}
                                at={v.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {v.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {v.s}
                              </T>
                            </Box>
                          </Box>
                        ) : null}
                      </Box>
                    ))}
                  </Box>
                </Box>
              ) : null}
              {hasH ? (
                <Box>
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 10,
                        flexDirection: 'row',
                        flexShrink: 1,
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
                        Matching{' '}
                        <T
                          style={{
                            color: '#FF4400',
                          }}
                        >
                          hosts
                        </T>
                      </T>
                    </Box>
                  </Box>
                  <Box
                    style={{
                      marginTop: 4,
                    }}
                  >
                    {hosts.map((h: Sample, i: Sample) => (
                      <Box key={i}>
                        {h.link ? (
                          <Tap
                            to={h.h}
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={h.img}
                                at={h.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {h.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {h.s}
                              </T>
                            </Box>
                            <Icon name="forward" size={20} color="#A0A0A0" weight={2} />
                          </Tap>
                        ) : null}
                        {h.flat ? (
                          <Box
                            style={{
                              alignItems: 'center',
                              gap: 14,
                              minHeight: 72,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                backgroundColor: '#111',
                              }}
                            >
                              <Img
                                src={h.img}
                                at={h.pos}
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
                                flex: 1,
                              }}
                            >
                              <T
                                style={{
                                  color: '#fff',
                                  fontSize: 18,
                                  lineHeight: 21.6,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {h.n}
                              </T>
                              <T
                                style={{
                                  marginTop: 2,
                                  color: '#C8C8C8',
                                  fontSize: 15,
                                }}
                              >
                                {h.s}
                              </T>
                            </Box>
                          </Box>
                        ) : null}
                      </Box>
                    ))}
                  </Box>
                </Box>
              ) : null}
            </Box>
          </Box>
        ) : null}
        {none ? (
          <Box
            style={{
              paddingTop: 20,
            }}
          >
            <EmptyState
              kind="search"
              head={`No results for “${q}”`}
              text="Check the spelling, or try one of these."
              chips={tryQ}
              pick={pickQ}
              cta2="Clear search"
              go2={clear}
              open={openEv}
            />
          </Box>
        ) : null}
        {filtered ? (
          <Box
            style={{
              paddingTop: 16,
              paddingBottom: 44,
            }}
          >
            <Scroll
              across
              style={{
                marginTop: -14,
                marginBottom: -26,
              }}
              inside={{
                gap: 8,
                paddingTop: 14,
                paddingHorizontal: 16,
                paddingBottom: 26,
                flexDirection: 'row',
              }}
            >
              {chips.map((c: Sample, i: Sample) => (
                <Tap
                  key={i}
                  label={c.lbl}
                  onPress={c.drop}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    paddingRight: 12,
                    paddingLeft: 16,
                    backgroundColor: '#fff',
                    alignItems: 'center',
                    gap: 7,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      color: '#000',
                      fontSize: 15,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    {c.n}
                  </T>
                  <Icon name="close" size={16} color="#000" weight={2.2} />
                </Tap>
              ))}
            </Scroll>
            <Box
              style={{
                paddingTop: 24,
                paddingHorizontal: 16,
              }}
            >
              {hasF ? (
                <>
                  <Box
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      minHeight: 44,
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'center',
                        gap: 10,
                        flexDirection: 'row',
                        flexShrink: 1,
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
                        {nEvents}{' '}
                        <T
                          style={{
                            color: '#FF4400',
                          }}
                        >
                          {wEvents}
                        </T>
                      </T>
                    </Box>
                    <Tap
                      to="Filters"
                      style={{
                        alignItems: 'center',
                        height: 44,
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#FF6A33',
                          fontSize: 15,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        {sort}
                      </T>
                    </Tap>
                  </Box>
                  <Grid
                    cols={2}
                    gap={10}
                    style={{
                      marginTop: 10,
                    }}
                  >
                    {found.map((e: Sample, i: Sample) => (
                      <Box key={i}>
                        {e.go ? (
                          <Tap
                            to="Event"
                            style={{
                              height: 236,
                              borderRadius: 24,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                position: 'absolute',
                                inset: 0,
                              }}
                            >
                              <Img
                                src={e.card}
                                at={e.cpos}
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  width: '100%',
                                  height: e.ch,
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
                                    ...lettering(e.cs),
                                  }}
                                >
                                  {e.t}
                                </T>
                              ) : null}
                            </Box>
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
                                  fontSize: 14,
                                  fontWeight: '600',
                                  flexShrink: 1,
                                }}
                              >
                                {e.date}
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
                                  fontSize: 18,
                                  lineHeight: 20.7,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {e.n}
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
                                {e.venue}, Pune
                              </T>
                              <T
                                style={{
                                  marginTop: 6,
                                  color: '#FF4400',
                                  fontSize: 16,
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
                              height: 236,
                              borderRadius: 24,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Box
                              measure
                              style={{
                                position: 'absolute',
                                inset: 0,
                              }}
                            >
                              <Img
                                src={e.card}
                                at={e.cpos}
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  width: '100%',
                                  height: e.ch,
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
                                    ...lettering(e.cs),
                                  }}
                                >
                                  {e.t}
                                </T>
                              ) : null}
                            </Box>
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
                                  fontSize: 14,
                                  fontWeight: '600',
                                  flexShrink: 1,
                                }}
                              >
                                {e.date}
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
                                  fontSize: 18,
                                  lineHeight: 20.7,
                                  fontWeight: '600',
                                  letterSpacing: -0.18,
                                }}
                              >
                                {e.n}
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
                                {e.venue}, Pune
                              </T>
                              <T
                                style={{
                                  marginTop: 6,
                                  color: '#FF4400',
                                  fontSize: 16,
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
                  </Grid>
                </>
              ) : null}
              {noF ? (
                <Box
                  style={{
                    paddingVertical: 90,
                    paddingHorizontal: 16,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 28,
                      lineHeight: 32.2,
                      fontWeight: '600',
                      letterSpacing: -0.39,
                    }}
                  >
                    Nothing fits those filters
                  </T>
                  <T
                    style={{
                      marginTop: 12,
                      marginBottom: 26,
                      color: '#C8C8C8',
                      textAlign: 'center',
                      fontSize: 16,
                      lineHeight: 23.2,
                    }}
                  >
                    Remove one, or pick a wider range of dates.
                  </T>
                  <Tap
                    to="Filters"
                    style={{
                      alignItems: 'center',
                      height: 52,
                      paddingHorizontal: 28,
                      borderRadius: 26,
                      backgroundColor: '#fff',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                      alignSelf: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        textAlign: 'center',
                        fontSize: 17,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Change filters
                    </T>
                  </Tap>
                </Box>
              ) : null}
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
