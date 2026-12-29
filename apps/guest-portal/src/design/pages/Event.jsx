import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { ORDER, rs, dk, dayOf, long, eventOf, topEl } from '../data/events.js';
import { EXTRAS, linesOf } from '../data/extras.js';
import { VN, HO, slug } from '../data/places.js';
import Checkout from '../components/Checkout.jsx';
import Extras from '../components/Extras.jsx';
import EventCard from '../components/EventCard.jsx';
import Going from '../components/Going.jsx';
import Guestlist from '../components/Guestlist.jsx';
import Poster from '../components/Poster.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Tables from '../components/Tables.jsx';
import Tiers from '../components/Tiers.jsx';
import Waitlist from '../components/Waitlist.jsx';
import WaitOffer from '../components/WaitOffer.jsx';
import '../styles/Event.css';

// Event page and ticket flow
export default class Event extends Base {
  state = {
    id: this.props.ev || 'lamp',
    status: this.props.status || 'sale',
    step:
      {
        tiers: 'tiers',
        wait: 'tiers',
        pay: 'pay',
        failed: 'pay',
        checking: 'pay',
        extras: 'extras',
        going: 'going',
        guest: 'guest',
        sent: 'guest',
        tables: 'tables',
      }[this.props.start] || 'event',
    cart: { ga: 2, cp: 0, vip: 0 },
    extras: {},
    offer: { offer: 'open', 'offer-gone': 'gone' }[this.props.start] || '',
    tries: 0,
    kept: null,
    order: null,
    fresh: true,
    saved: {},
    own: [],
    table: null,
    line: this.props.start === 'wait' ? 'Early bird' : '',
    menu: false,
    more: false,
    panel: '',
    copied: false,
    codeOpen: false,
    code: '',
    codeMsg: '',
    toast: '',
    wipe: 0,
  };
  componentWillUnmount() {
    [this.t, this.w1, this.w2, this.w3].forEach(clearTimeout);
  }
  tell = (t) => {
    clearTimeout(this.t);
    this.setState({ toast: t, menu: false });
    this.t = setTimeout(() => this.setState({ toast: '' }), 2400);
  };
  top = () =>
    setTimeout(() => {
      let el = topEl();
      while (el) {
        el.scrollTop = 0;
        el = el.parentElement;
      }
      if (typeof scrollTo === 'function') scrollTo(0, 0);
    }, 0);
  to = (step, more) => {
    this.setState(Object.assign({ step, panel: '', menu: false }, more || {}));
    this.top();
  };
  // Booking, saving and joining a line need an account; a signed-out guest logs in and carries on from the same spot.
  need = (f) => (this.props.gate ? this.props.gate(f) : f());
  list = () => this.props.orders || this.state.own;
  add = (o) => {
    if (this.props.add) return this.props.add(o);
    const id = 'x' + this.state.own.length;
    this.setState({ own: this.state.own.concat(Object.assign({ id }, o)) });
    return id;
  };
  drop = (id) =>
    this.props.drop
      ? this.props.drop(id)
      : this.setState({ own: this.state.own.filter((o) => o.id !== id) });
  tickets = (ev) => {
    const still =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
    const b =
      ev &&
      ev.currentTarget &&
      ev.currentTarget.getBoundingClientRect &&
      ev.currentTarget.getBoundingClientRect();
    if (this.state.wipe) return;
    if (still || !b) return this.to('tiers');
    this.setState({
      wipe: 1,
      panel: '',
      wx: b.left + b.width / 2 + 'px',
      wy: b.top + b.height / 2 + 'px',
    });
    this.w1 = setTimeout(() => this.to('tiers'), 500);
    this.w2 = setTimeout(() => this.setState({ wipe: 2 }), 560);
    this.w3 = setTimeout(() => this.setState({ wipe: 0 }), 880);
  };
  unlock = (ev) => {
    const c = this.state.code.trim().toUpperCase();
    if (c === 'C1RCLE') {
      this.setState({ code: '', codeMsg: '', codeOpen: false });
      return this.tickets(ev);
    }
    this.setState({
      codeMsg: c ? 'That code doesn’t match this event.' : 'Enter your code first.',
    });
  };
  renderVals() {
    const S = this.state;
    const st = S.status;
    const e = Object.assign({}, eventOf(S.id), { moving: st === 'postponed' });
    const free = !e.price;
    const over = st === 'cancelled' || st === 'ended';
    const held = this.list().find(
      (o) =>
        o.ev === e.id &&
        !o.ago &&
        (st === 'soldout'
          ? o.kind === 'wait' && o.type !== 'Early bird'
          : free && (o.kind === 'free' || o.kind === 'guestlist')),
    );
    const on = !!held;
    const early = this.list().find(
      (o) => o.ev === e.id && o.kind === 'wait' && o.type === 'Early bird',
    );
    const saved = this.props.saves ? this.props.saves.includes(e.id) : !!S.saved[e.id];
    const hosted = (this.props.separateHost ?? true) && e.host !== e.venue;
    const later = (t) => () => this.tell(t);
    const goTo = (a, b) => this.props.go && b && this.props.go(a, b);
    const see = (id) =>
      this.props.go ? this.props.go('tickets', { open: id }) : this.tell('Opens your tickets');
    const leave = (t) => () => {
      this.drop(held.id);
      this.tell(t);
    };
    const F = [
      ['Kabir', '/design-assets/img/kabir.webp'],
      ['Tara', '/design-assets/img/tara.webp'],
      ['Arya', '/design-assets/img/arya.webp'],
      ['Riya', '/design-assets/img/riya.webp'],
      ['Isha', '/design-assets/img/isha.webp'],
      ['Meher', '/design-assets/img/meher.webp'],
    ];
    const VI = {
      'The Basement': '/design-assets/img/basement.webp',
      Glasshouse: '/design-assets/img/disco.webp',
      Substation: '/design-assets/img/laser.webp',
      'Bunker X': '/design-assets/img/stage.webp',
      'Kila Hall': '/design-assets/img/gold.webp',
    };
    // Nights that are on, but can't be booked right now.
    const calm = {
      postponed: [
        'This night is postponed',
        'The host will set a new date. If you have a ticket, it’s safe and moves with the night.',
      ],
      paused: ['Ticket sales are paused', 'The host has stopped sales for now. Check back soon.'],
      soon: [
        'Tickets aren’t on sale yet',
        'Sales open on ' +
          long(new Date(Date.now() + 864e5)) +
          ' at 6 PM. Save this night so you can find it again.',
      ],
      held: [
        'Every ticket is in someone’s cart',
        'If they don’t finish paying, the tickets come back here.',
      ],
    }[st];
    const save = () =>
      this.need(() => {
        this.tell(saved ? 'Removed from Saved' : 'Saved. Find it in Saved events');
        if (this.props.save) this.props.save(e.id);
        else this.setState({ saved: Object.assign({}, S.saved, { [e.id]: !saved }) });
      });
    const seeMore = () => {
      const m = document.querySelector('[data-more]');
      if (m)
        m.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
          block: 'start',
        });
    };
    const cta = over
      ? ['See other nights', '', '#FFFFFF', seeMore]
      : st === 'postponed' || st === 'paused'
        ? ['See other nights', '', '#FFFFFF', seeMore]
        : st === 'soon'
          ? [saved ? 'Saved' : 'Save this night', 'Not on sale yet', '#FFFFFF', save]
          : st === 'held'
            ? [
                'Check again',
                'All held',
                '#FF6B3F',
                () => {
                  // In the sample, a ticket comes back on the second check.
                  if (S.tries) {
                    this.setState({ status: 'sale', tries: 0 });
                    return this.tell('A ticket came back. Get it now');
                  }
                  this.setState({ tries: 1 });
                  this.tell('Still held. Try again in a minute');
                },
              ]
            : st === 'soldout'
              ? on
                ? ['You’re on the waitlist', 'Leave', '#FFFFFF', leave('You left the waitlist')]
                : [
                    'Join the waitlist',
                    'Sold out',
                    '#FF6B3F',
                    () => this.need(() => this.setState({ line: 'General entry' })),
                  ]
              : st === 'private'
                ? [
                    'Enter your code',
                    'Private',
                    '#FF6B3F',
                    () => this.setState({ panel: 'code', codeMsg: '' }),
                  ]
                : free && e.right === 'Guestlist'
                  ? on
                    ? ['Request sent', 'See it', '#FFFFFF', () => see(held.id)]
                    : ['Count me in', e.right, '#FF6B3F', () => this.need(() => this.to('guest'))]
                  : free
                    ? on
                      ? ['You’re on the list', 'Undo', '#FFFFFF', leave('Removed from the list')]
                      : [
                          'Count me in',
                          e.right,
                          '#FF6B3F',
                          () =>
                            this.need(() => {
                              this.add({ ev: e.id, kind: 'free' });
                              this.tell('You’re on the list. Your pass is in Tickets');
                            }),
                        ]
                    : ['Get tickets', 'from ' + rs(e.price), '#FF6B3F', this.tickets];
    const c = over ? '#2E2E2E' : e.col;
    const rgb = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(',');
    const day =
      st === 'postponed'
        ? 'New date to come'
        : long(dayOf(e, st === 'ended' ? (e.yearly ? -365 : -7) : 0));
    return {
      e,
      day,
      atEvent: S.step === 'event',
      atTiers: S.step === 'tiers',
      atPay: S.step === 'pay',
      atExtras: S.step === 'extras',
      extras: S.extras,
      setExtras: (extras) => this.setState({ extras }),
      lines: linesOf(e.id, S.extras),
      fromTiers: () =>
        EXTRAS[e.id]
          ? this.to('extras', { fresh: false })
          : this.need(() => this.to('pay', { fresh: false, table: null })),
      offExtras: () => this.to('tiers', { fresh: false }),
      checking: this.props.start === 'checking' && S.fresh,
      toWallet: () => (this.props.go ? this.props.go('tickets') : this.tell('Opens your tickets')),
      offer: S.offer,
      shutOffer: () => this.setState({ offer: '' }),
      takeOffer: () =>
        this.need(() => {
          this.fromOffer = true;
          this.to('pay', {
            fresh: false,
            table: null,
            offer: '',
            extras: {},
            cart: { ga: 1, cp: 0, vip: 0 },
          });
        }),
      dropOffer: () => {
        this.drop('w1');
        this.setState({ offer: '' });
        this.tell('You left the waitlist');
      },
      atGuest: S.step === 'guest',
      atTables: S.step === 'tables',
      who: this.props.who || 'Aayush',
      asked: this.props.start === 'sent' && S.fresh,
      toGuest: () => this.need(() => this.to('guest', { fresh: false })),
      toTables: () => this.to('tables', { fresh: false }),
      offGuest: () => this.to(free ? 'event' : 'tiers', { fresh: false }),
      book: (table) => this.need(() => this.to('pay', { fresh: false, table })),
      table: S.table,
      tableN: S.table ? S.table.id : 0,
      ask: (people) => {
        this.gid = this.add({ ev: e.id, kind: 'guestlist', status: 'pending', people });
      },
      seeGuest: () => see(this.gid || 'g1'),
      lineOn: !!S.line,
      line: S.line,
      early: !!early,
      openLine: () => this.need(() => this.setState({ line: 'Early bird' })),
      inLine: !!(S.line === 'Early bird' ? early : held),
      shutLine: () => this.setState({ line: '' }),
      joinLine: (x) =>
        this.add({ ev: e.id, kind: 'wait', status: 'wait', type: x.type, by: x.by, n: x.n }),
      leaveLine: () => {
        const o = S.line === 'Early bird' ? early : held;
        if (o) this.drop(o.id);
        this.setState({ line: '' });
        this.tell('You left the waitlist');
      },
      viewTicket: () =>
        see((S.order && S.order.id) || this.add({ ev: e.id, cart: S.cart, via: 'Google Pay' })),
      atGoing: S.step === 'going',
      toEvent: () => this.to('event', { fresh: false }),
      toTiers: () =>
        this.to(S.table ? 'tables' : EXTRAS[e.id] ? 'extras' : 'tiers', { fresh: false }),
      toPay: () => this.need(() => this.to('pay', { fresh: false, table: null })),
      paidFor: (order) => {
        this.oid = this.add(order);
        if (this.fromOffer) this.drop('w1');
      },
      toGoing: (order) => this.to('going', { order: Object.assign({}, order, { id: this.oid }) }),
      cart: S.cart,
      setCart: (cart) => this.setState({ cart }),
      kept: S.kept,
      keep: (kept) => this.setState({ kept }),
      order: S.order || { ev: e.id, cart: S.cart },
      failFirst: this.props.start === 'failed' && S.fresh,
      wiping: S.wipe > 0,
      wipeO: S.wipe === 2 ? 0 : 1,
      wx: S.wx,
      wy: S.wy,
      bgD:
        'linear-gradient(180deg,' +
        c +
        ' 0,' +
        c +
        ' 420px,' +
        dk(c, 0.8) +
        ' 640px,' +
        dk(c, 0.5) +
        ' 860px,' +
        dk(c, 0.25) +
        ' 1080px,' +
        dk(c, 0.08) +
        ' 1240px,#000 1340px)',
      bgM:
        'linear-gradient(180deg,' +
        c +
        ' 0,' +
        c +
        ' 636px,' +
        dk(c, 0.8) +
        ' 720px,' +
        dk(c, 0.5) +
        ' 830px,' +
        dk(c, 0.25) +
        ' 960px,' +
        dk(c, 0.08) +
        ' 1090px,#000 1220px)',
      fade:
        'linear-gradient(180deg,rgba(0,0,0,.45),rgba(' +
        rgb +
        ',0) 20%,rgba(' +
        rgb +
        ',0) 62%,' +
        c +
        ' 97%)',
      glow: !over && !this.props.noPoster,
      over,
      noPoster: !!this.props.noPoster && S.id === (this.props.ev || 'lamp'),
      people: st !== 'cancelled',
      goingT: 'Kabir, Tara and others ' + (st === 'ended' ? 'went' : 'going'),
      goingL: st === 'ended' ? 'See who went' : 'See who’s going',
      note: over || !!calm,
      noteT: calm ? calm[0] : st === 'cancelled' ? 'This night is cancelled' : 'This night is over',
      noteP: calm
        ? calm[1]
        : st === 'cancelled'
          ? 'If you have a ticket, you get everything back, booking fee included. It returns to the way you paid.'
          : 'Thanks for coming. If you were there, your ticket is under past events.',
      act: cta[3],
      ctaL: cta[0],
      ctaR: cta[1],
      ctaBg: cta[2],
      ctaC: cta[2] === '#FF6B3F' ? '#fff' : '#000',
      ctaS: cta[2] === '#FF6B3F' ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      tell: this.tell,
      saved,
      unsaved: !saved,
      toggleSave: save,
      menu: S.menu,
      toggleMenu: () => this.setState({ menu: !S.menu }),
      report: () =>
        this.props.go
          ? this.props.go('help', { ask: 'Report an event', note: e.name + ', ' + e.date + ': ' })
          : this.tell('Opens Help'),
      goTo: this.props.go,
      hostPage: () => goTo('host', slug(HO, e.host)),
      venuePage: () => goTo('venue', slug(VN, e.venue)),
      faces: F.map((f, i) => ({ n: f[0], img: f[1], ml: i ? '-11px' : '0px', z: 9 - i })),
      hosted,
      venueOnly: !hosted,
      artists: (this.props.showArtists ?? true) && e.id === 'lamp',
      hostImg: e.host === 'THE C1RCLE' ? '/design-assets/img/host.webp' : e.img,
      venueImg: VI[e.venue] || e.img,
      lineup: [
        {
          n: 'Ishaan V',
          g: 'Disco',
          t: '10 PM',
          img: '/design-assets/img/ishaan.webp',
          go: () => goTo('artist', 'ishaan'),
        },
        {
          n: 'Sub Rosa',
          g: 'Afro house',
          t: '11 PM',
          img: '/design-assets/img/subrosa.webp',
          go: () => goTo('artist', 'subrosa'),
        },
        {
          n: 'Kaveh',
          g: 'House',
          t: '12:30 AM',
          img: '/design-assets/img/kaveh.webp',
          go: () => goTo('artist', 'kaveh'),
        },
      ],
      rules: [
        { k: 'Last entry', v: e.last || '1 AM. VIP can come in any time.' },
        { k: 'Age', v: '21 and over. Bring a photo ID.' },
        { k: 'Dress code', v: e.dress },
        { k: 'Drinks', v: free ? 'Not included. Pay at the bar.' : 'Not included in the ticket.' },
        {
          k: 'Refunds',
          v:
            st === 'cancelled'
              ? 'Everything back, booking fee included.'
              : e.moving
                ? 'If you have a ticket, you can ask for a refund in Tickets.'
                : e.refund,
        },
      ],
      longAbout: e.about.length > 420,
      more: S.more,
      aboutCls: S.more ? 'ev-about-open' : 'ev-about',
      moreLabel: S.more ? 'Show less' : 'Show more',
      turn: S.more ? '180deg' : '0deg',
      toggleAbout: () => this.setState({ more: !S.more }),
      codeRow: st === 'sale' && !free,
      codeOpen: S.codeOpen,
      codeShut: !S.codeOpen,
      openCode: () => this.setState({ codeOpen: true }),
      code: S.code,
      codeMsg: S.codeMsg,
      typeCode: (x) => this.setState({ code: x.target.value, codeMsg: '' }),
      enterCode: (x) => {
        if (x.key === 'Enter') this.unlock(x);
      },
      unlock: this.unlock,
      mapX: 'calc(50% - ' + e.x * 2 + 'px)',
      mapY: 938 - e.y * 2 + 'px',
      mapL: 'See ' + e.venue + ' on the map',
      maps:
        'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.area + ' Pune'),
      dirs:
        'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(e.area + ' Pune'),
      cards: ORDER.filter((k) => k !== e.id)
        .slice(0, 6)
        .map((k) => ({
          id: k,
          go: () => {
            this.setState({
              id: k,
              status: 'sale',
              table: null,
              order: null,
              more: false,
              codeOpen: false,
              code: '',
              codeMsg: '',
              cart: { ga: 2, cp: 0, vip: 0 },
              extras: {},
              tries: 0,
              kept: null,
            });
            this.to('event');
          },
        })),
      panel: !!S.panel,
      sharing: S.panel === 'share',
      going: S.panel === 'going',
      asking: S.panel === 'code',
      panelTitle: { going: 'Who’s going', code: 'Enter your code' }[S.panel] || 'Share this night',
      panelBg: S.panel === 'going' ? dk(e.col, 0.17) : '#141414',
      openShare: () => this.setState({ panel: 'share', copied: false, menu: false }),
      openGoing: () => this.setState({ panel: 'going' }),
      shut: () => this.setState({ panel: '' }),
      link: 'thec1rcle.com/e/' + e.name.toLowerCase().replace(/ /g, '-'),
      copy: () => this.setState({ copied: true }),
      copyT: S.copied ? 'Copied' : 'Copy link',
      copyBg: S.copied ? '#FF6B3F' : '#fff',
      copyC: S.copied ? '#fff' : '#000',
      copyS: S.copied ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      toastOn: !!S.toast,
      toastT: S.toast,
    };
  }

  render() {
    const {
      aboutCls,
      act,
      artists,
      ask,
      asked,
      asking,
      atEvent,
      atExtras,
      checking,
      dropOffer,
      extras,
      fromTiers,
      lines,
      offExtras,
      offer,
      setExtras,
      shutOffer,
      takeOffer,
      toWallet,
      atGoing,
      atGuest,
      atPay,
      atTables,
      atTiers,
      bgD,
      bgM,
      book,
      cards,
      cart,
      code,
      codeMsg,
      codeOpen,
      codeRow,
      codeShut,
      copy,
      copyBg,
      copyC,
      copyS,
      copyT,
      ctaBg,
      ctaC,
      ctaL,
      ctaR,
      ctaS,
      day,
      dirs,
      e,
      early,
      enterCode,
      faces,
      fade,
      failFirst,
      glow,
      goTo,
      going,
      goingL,
      goingT,
      hostImg,
      hostPage,
      hosted,
      inLine,
      joinLine,
      keep,
      kept,
      leaveLine,
      line,
      lineOn,
      lineup,
      link,
      longAbout,
      mapL,
      mapX,
      mapY,
      maps,
      menu,
      more,
      moreLabel,
      noPoster,
      note,
      noteP,
      noteT,
      offGuest,
      openCode,
      openGoing,
      openLine,
      openShare,
      order,
      over,
      paidFor,
      panel,
      panelBg,
      panelTitle,
      people,
      report,
      rules,
      saved,
      seeGuest,
      setCart,
      sharing,
      shut,
      shutLine,
      table,
      tableN,
      tell,
      toEvent,
      toGoing,
      toGuest,
      toPay,
      toTables,
      toTiers,
      toastOn,
      toastT,
      toggleAbout,
      toggleMenu,
      toggleSave,
      turn,
      typeCode,
      unlock,
      unsaved,
      venueImg,
      venueOnly,
      venuePage,
      viewTicket,
      who,
      wipeO,
      wiping,
      wx,
      wy,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          data-top
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          {atEvent ? (
            <div style={{ container: 'ev / inline-size', position: 'relative', overflowX: 'clip' }}>
              <div
                aria-hidden="true"
                className="ed"
                style={{
                  position: 'absolute',
                  inset: '0 0 auto',
                  height: '1360px',
                  overflow: 'hidden',
                  background: bgD,
                }}
              >
                {glow ? (
                  <img
                    src={e.img}
                    alt=""
                    style={{
                      position: 'absolute',
                      left: '-10%',
                      top: '-140px',
                      width: '120%',
                      height: '1080px',
                      objectFit: 'cover',
                      objectPosition: '50% 40%',
                      filter: 'blur(80px) saturate(1.25) brightness(.72)',
                      opacity: '.6',
                      WebkitMaskImage: 'linear-gradient(180deg,#000 45%,transparent)',
                      maskImage: 'linear-gradient(180deg,#000 45%,transparent)',
                    }}
                  />
                ) : null}
              </div>
              <div
                aria-hidden="true"
                className="em"
                style={{
                  position: 'absolute',
                  inset: '0 0 auto',
                  height: '1220px',
                  background: bgM,
                }}
              />
              <div className="ev-hd">
                <SiteHeader active="explore" go={goTo} tell={tell} bare={true} />
              </div>
              <main className="ev-cols">
                <div className="ev-left">
                  <div className="ev-poster">
                    <Poster ev={e.id} big={true} missing={noPoster} dim={over} />
                    <div
                      aria-hidden="true"
                      className="em"
                      style={{ position: 'absolute', inset: '0', background: fade }}
                    />
                    <div
                      aria-hidden="true"
                      className="ed"
                      style={{
                        position: 'absolute',
                        inset: '0',
                        borderRadius: '28px',
                        background: 'linear-gradient(180deg,rgba(0,0,0,.4),rgba(0,0,0,0) 22%)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
                      }}
                    />
                    <h1
                      style={{
                        position: 'absolute',
                        width: '1px',
                        height: '1px',
                        overflow: 'hidden',
                        clipPath: 'inset(50%)',
                        margin: '0',
                      }}
                    >
                      {e.name}
                    </h1>
                    <div
                      className="ev-act"
                      style={{
                        position: 'absolute',
                        right: '16px',
                        top: '14px',
                        display: 'flex',
                        gap: '8px',
                        zIndex: '3',
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Save event"
                        aria-pressed={saved}
                        onClick={toggleSave}
                        style={ui.round}
                      >
                        {saved ? (
                          <svg
                            aria-hidden="true"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="#FF6B3F"
                            stroke="#FF6B3F"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                            style={{ display: 'block', animation: 'evpop .4s ease-out' }}
                          >
                            <path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" />
                          </svg>
                        ) : null}
                        {unsaved ? <Icon name="heart" /> : null}
                      </button>
                      <button type="button" aria-label="Share" onClick={openShare} style={ui.round}>
                        <Icon name="share" />
                      </button>
                      <button
                        type="button"
                        data-menu
                        aria-label="More options"
                        aria-expanded={menu}
                        onClick={toggleMenu}
                        style={ui.round}
                      >
                        <Icon name="dots" />
                      </button>
                    </div>
                    {menu ? (
                      <div
                        className="ev-mn"
                        style={{
                          position: 'absolute',
                          right: '16px',
                          top: '66px',
                          zIndex: '9',
                          minWidth: '208px',
                          background: '#1A1A1A',
                          borderRadius: '20px',
                          overflow: 'hidden',
                          boxShadow: '0 0 0 1px rgba(255,255,255,.14),0 18px 50px rgba(0,0,0,.6)',
                          animation: 'evfade .16s ease-out',
                        }}
                      >
                        <button
                          type="button"
                          onClick={report}
                          style={{
                            ...ui.bare,
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            height: '52px',
                            padding: '0 18px',
                            fontSize: '16px',
                            fontWeight: '600',
                          }}
                        >
                          <Icon name="flag" />
                          Report this event
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="ed"
                    onClick={act}
                    style={{
                      ...ui.cta,
                      background: ctaBg,
                      color: ctaC,
                      boxShadow: ctaS,
                      marginTop: '16px',
                      position: 'relative',
                      zIndex: '1',
                    }}
                  >
                    <span style={{ fontSize: '19px', fontWeight: '600', letterSpacing: '-.008em' }}>
                      {ctaL}
                    </span>
                    <span style={{ fontSize: '16px', fontWeight: '500' }}>{ctaR}</span>
                  </button>
                </div>
                <div className="ev-right">
                  {note ? (
                    <div
                      role="status"
                      className="ed"
                      style={{
                        borderRadius: '24px',
                        background: 'rgba(0,0,0,.62)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14)',
                        padding: '18px 20px',
                        marginBottom: '28px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '20px',
                          lineHeight: '1.2',
                          fontWeight: '600',
                          letterSpacing: '-.012em',
                        }}
                      >
                        {noteT}
                      </div>
                      <p
                        style={{
                          margin: '6px 0 0',
                          fontSize: '16px',
                          lineHeight: '1.45',
                          color: '#E6E6E6',
                        }}
                      >
                        {noteP}
                      </p>
                    </div>
                  ) : null}
                  <div className="ed">
                    <p
                      className="ev-day"
                      style={{
                        margin: '0',
                        fontSize: '48px',
                        lineHeight: '1.05',
                        fontWeight: '600',
                        letterSpacing: '-.025em',
                        textWrap: 'balance',
                      }}
                    >
                      {day}
                    </p>
                    <p
                      style={{
                        margin: '14px 0 0',
                        fontSize: '22px',
                        lineHeight: '1.35',
                        fontWeight: '500',
                      }}
                    >
                      {e.moving ? 'At ' : e.time + ' at '}
                      {e.venue}, {e.area}
                    </p>
                  </div>
                  <div
                    className="em ev-pill"
                    style={{
                      width: 'fit-content',
                      margin: '0 auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '14px 22px 14px 18px',
                      borderRadius: '26px',
                      background: 'rgba(0,0,0,.8)',
                      fontSize: '17px',
                      lineHeight: '1.3',
                      fontWeight: '500',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                      }}
                    >
                      <Icon name="pin" />
                      <span>
                        {e.venue}, {e.area}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                      }}
                    >
                      <Icon name="cal" />
                      <span>
                        {day}
                        {e.moving ? '' : ', ' + e.time}
                      </span>
                    </div>
                  </div>
                  {note ? (
                    <div
                      role="status"
                      className="em"
                      style={{
                        borderRadius: '24px',
                        background: 'rgba(0,0,0,.62)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14)',
                        padding: '18px 20px',
                        marginTop: '16px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '20px',
                          lineHeight: '1.2',
                          fontWeight: '600',
                          letterSpacing: '-.012em',
                        }}
                      >
                        {noteT}
                      </div>
                      <p
                        style={{
                          margin: '6px 0 0',
                          fontSize: '16px',
                          lineHeight: '1.45',
                          color: '#E6E6E6',
                        }}
                      >
                        {noteP}
                      </p>
                    </div>
                  ) : null}
                  {people ? (
                    <button
                      type="button"
                      onClick={openGoing}
                      aria-label={goingL}
                      className="ev-going"
                      style={{ ...ui.bare, display: 'block' }}
                    >
                      <span className="ev-faces" style={{ display: 'flex' }}>
                        {faces.map((f, i) => (
                          <img
                            key={i}
                            src={f.img}
                            alt=""
                            style={{
                              width: '60px',
                              height: '60px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              marginLeft: f.ml,
                              boxShadow: `0 0 0 2px ${e.col}`,
                              position: 'relative',
                              zIndex: f.z,
                              flexShrink: '0',
                            }}
                          />
                        ))}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          marginTop: '12px',
                          fontSize: '17px',
                          fontWeight: '600',
                          letterSpacing: '-.008em',
                        }}
                      >
                        {goingT}
                      </span>
                    </button>
                  ) : null}
                  {hosted ? (
                    <div className="ev-who">
                      <button
                        type="button"
                        onClick={hostPage}
                        style={{
                          ...ui.bare,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          minHeight: '52px',
                        }}
                      >
                        <img
                          src={hostImg}
                          alt=""
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: '46% 22%',
                            flexShrink: '0',
                          }}
                        />
                        <span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '14px',
                              color: 'rgba(255,255,255,.84)',
                            }}
                          >
                            Host
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '16px',
                              fontWeight: '600',
                              letterSpacing: '-.008em',
                              marginTop: '1px',
                              whiteSpace: 'nowrap',
                              lineHeight: '1.2',
                            }}
                          >
                            {e.host}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={venuePage}
                        style={{
                          ...ui.bare,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          minHeight: '52px',
                        }}
                      >
                        <img
                          src={venueImg}
                          alt=""
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: '60% 50%',
                            flexShrink: '0',
                          }}
                        />
                        <span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '14px',
                              color: 'rgba(255,255,255,.84)',
                            }}
                          >
                            Venue
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '16px',
                              fontWeight: '600',
                              letterSpacing: '-.008em',
                              marginTop: '1px',
                              whiteSpace: 'nowrap',
                              lineHeight: '1.2',
                            }}
                          >
                            {e.venue}
                          </span>
                        </span>
                      </button>
                    </div>
                  ) : null}
                  {venueOnly ? (
                    <div className="ev-who">
                      <button
                        type="button"
                        onClick={venuePage}
                        style={{
                          ...ui.bare,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          minHeight: '52px',
                        }}
                      >
                        <img
                          src={venueImg}
                          alt=""
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: '60% 50%',
                            flexShrink: '0',
                          }}
                        />
                        <span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '14px',
                              color: 'rgba(255,255,255,.84)',
                            }}
                          >
                            Venue and host
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '17px',
                              fontWeight: '600',
                              marginTop: '1px',
                              lineHeight: '1.2',
                            }}
                          >
                            {e.venue}
                          </span>
                        </span>
                      </button>
                    </div>
                  ) : null}
                  <div
                    style={{
                      marginTop: '52px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '52px',
                    }}
                  >
                    <section>
                      <h2 style={ui.h2}>About the night</h2>
                      <div
                        id="about-text"
                        className={aboutCls}
                        style={{
                          marginTop: '14px',
                          fontSize: '17px',
                          lineHeight: '1.55',
                          color: '#F2F2F2',
                          whiteSpace: 'pre-line',
                        }}
                      >
                        {e.about}
                      </div>
                      {longAbout ? (
                        <button
                          type="button"
                          aria-controls="about-text"
                          aria-expanded={more}
                          onClick={toggleAbout}
                          style={{
                            ...ui.bare,
                            height: '44px',
                            marginTop: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '16px',
                            fontWeight: '600',
                          }}
                        >
                          {moreLabel}
                          <svg
                            aria-hidden="true"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{
                              display: 'block',
                              transform: `rotate(${turn})`,
                              transition: 'transform .2s ease-out',
                            }}
                          >
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                      ) : null}
                    </section>
                    {artists ? (
                      <section>
                        <h2 style={ui.h2}>Artists</h2>
                        <ul
                          style={{
                            listStyle: 'none',
                            margin: '18px 0 0',
                            padding: '0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '16px',
                          }}
                        >
                          {lineup.map((a, i) => (
                            <li key={i}>
                              <button
                                type="button"
                                onClick={a.go}
                                style={{
                                  ...ui.bare,
                                  width: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '14px',
                                }}
                              >
                                <img
                                  src={a.img}
                                  alt=""
                                  style={{
                                    width: '72px',
                                    height: '72px',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    flexShrink: '0',
                                  }}
                                />
                                <span style={{ flex: '1', minWidth: '0' }}>
                                  <span
                                    style={{
                                      display: 'block',
                                      fontSize: '20px',
                                      lineHeight: '1.15',
                                      fontWeight: '600',
                                      letterSpacing: '-.012em',
                                    }}
                                  >
                                    {a.n}
                                  </span>
                                  <span
                                    style={{
                                      display: 'block',
                                      fontSize: '15px',
                                      lineHeight: '1.35',
                                      color: '#C8C8C8',
                                      marginTop: '3px',
                                    }}
                                  >
                                    {a.g}
                                  </span>
                                </span>
                                <span
                                  style={{
                                    fontSize: '16px',
                                    fontWeight: '600',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {a.t}
                                </span>
                                <Icon name="next" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}
                    <section>
                      <h2 style={ui.h2}>Good to know</h2>
                      <dl style={{ margin: '8px 0 0' }}>
                        {rules.map((r, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '112px minmax(0,1fr)',
                              gap: '12px',
                              padding: '14px 0',
                              borderBottom: '1px solid rgba(255,255,255,.16)',
                              fontSize: '16px',
                              lineHeight: '1.4',
                            }}
                          >
                            <dt style={{ color: '#C8C8C8' }}>{r.k}</dt>
                            <dd style={{ margin: '0', fontWeight: '500' }}>{r.v}</dd>
                          </div>
                        ))}
                      </dl>
                      {codeRow ? (
                        <>
                          {codeShut ? (
                            <button
                              type="button"
                              onClick={openCode}
                              style={{
                                ...ui.bare,
                                height: '48px',
                                marginTop: '6px',
                                fontSize: '16px',
                                fontWeight: '600',
                              }}
                            >
                              Have a private ticket code?
                            </button>
                          ) : null}
                          {codeOpen ? (
                            <div style={{ marginTop: '16px' }}>
                              <label
                                htmlFor="pcode"
                                style={{ display: 'block', fontSize: '15px', color: '#C8C8C8' }}
                              >
                                Private ticket code
                              </label>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  marginTop: '8px',
                                  height: '56px',
                                  borderRadius: '28px',
                                  background: '#1F1F1F',
                                  padding: '0 6px 0 22px',
                                }}
                              >
                                <input
                                  id="pcode"
                                  className="ring"
                                  type="text"
                                  value={code ?? ''}
                                  onChange={typeCode}
                                  autoComplete="off"
                                  style={{
                                    flex: '1',
                                    minWidth: '0',
                                    border: '0',
                                    outline: '0',
                                    background: 'none',
                                    color: '#fff',
                                    font: 'inherit',
                                    fontSize: '17px',
                                    height: '100%',
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={unlock}
                                  style={{
                                    ...ui.bare,
                                    height: '44px',
                                    padding: '0 20px',
                                    borderRadius: '22px',
                                    background: '#fff',
                                    color: '#000',
                                    fontSize: '16px',
                                    fontWeight: '600',
                                  }}
                                >
                                  Unlock
                                </button>
                              </div>
                              <div
                                role="status"
                                style={{
                                  minHeight: '20px',
                                  marginTop: '8px',
                                  fontSize: '15px',
                                  color: '#FF6B3F',
                                }}
                              >
                                {codeMsg}
                              </div>
                            </div>
                          ) : null}
                        </>
                      ) : null}
                    </section>
                    <section>
                      <h2 style={ui.h2}>Where it is</h2>
                      <a
                        href={maps}
                        target="_blank"
                        rel="noopener"
                        aria-label={mapL}
                        style={{
                          display: 'block',
                          position: 'relative',
                          height: '248px',
                          marginTop: '16px',
                          borderRadius: '26px',
                          overflow: 'hidden',
                          background: '#0D0D0D',
                        }}
                      >
                        <img
                          loading="lazy"
                          decoding="async"
                          src="/design-assets/img/map.webp"
                          alt=""
                          style={{
                            position: 'absolute',
                            left: mapX,
                            top: mapY,
                            width: '2480px',
                            height: '1240px',
                            maxWidth: 'none',
                            filter: 'brightness(1.25)',
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            left: 'calc(50% - 6px)',
                            top: '152px',
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: '#fff',
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            left: 'calc(50% - 31px)',
                            top: '62px',
                            width: '62px',
                            height: '78px',
                            borderRadius: '14px',
                            overflow: 'hidden',
                            transform: 'rotate(-4deg)',
                            boxShadow: '0 0 0 3px #fff,0 8px 20px rgba(0,0,0,.7)',
                          }}
                        >
                          <Poster ev={e.id} missing={noPoster} />
                        </span>
                        <span
                          style={{
                            position: 'absolute',
                            right: '10px',
                            bottom: '10px',
                            fontSize: '12px',
                            color: '#E0E0E0',
                            background: 'rgba(0,0,0,.78)',
                            padding: '4px 9px',
                            borderRadius: '12px',
                          }}
                        >
                          © OpenStreetMap contributors
                        </span>
                      </a>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          marginTop: '16px',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: '18px',
                              lineHeight: '1.2',
                              fontWeight: '600',
                              letterSpacing: '-.008em',
                            }}
                          >
                            {e.venue}
                          </div>
                          <div
                            style={{
                              fontSize: '15px',
                              lineHeight: '1.35',
                              color: '#C8C8C8',
                              marginTop: '3px',
                            }}
                          >
                            {e.area}, Pune
                          </div>
                        </div>
                        <a
                          href={dirs}
                          target="_blank"
                          rel="noopener"
                          style={{
                            height: '48px',
                            padding: '0 22px',
                            borderRadius: '24px',
                            background: '#fff',
                            color: '#000',
                            fontSize: '16px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            whiteSpace: 'nowrap',
                            textDecoration: 'none',
                          }}
                        >
                          Directions
                        </a>
                      </div>
                    </section>
                  </div>
                </div>
              </main>
              <section
                data-more
                className="ev-more-wrap"
                style={{
                  position: 'relative',
                  zIndex: '2',
                  boxSizing: 'border-box',
                  maxWidth: '1200px',
                  margin: '0 auto',
                }}
              >
                <h2 style={{ ...ui.h2, marginBottom: '18px' }}>More like this</h2>
                <div className="ev-more">
                  {cards.map((c, i) => (
                    <div key={i}>
                      <EventCard item={c} />
                    </div>
                  ))}
                </div>
              </section>
              <div style={{ position: 'relative', zIndex: '2', marginTop: '72px' }}>
                <SiteFooter go={goTo} tell={tell} />
              </div>
              <div
                className="em"
                style={{
                  position: 'sticky',
                  bottom: '0',
                  zIndex: '15',
                  padding: '36px 16px 24px',
                  background: 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.62) 42%,#000 74%)',
                  pointerEvents: 'none',
                }}
              >
                <button
                  type="button"
                  onClick={act}
                  style={{
                    ...ui.cta,
                    background: ctaBg,
                    color: ctaC,
                    boxShadow: ctaS,
                    pointerEvents: 'auto',
                  }}
                >
                  <span style={{ fontSize: '19px', fontWeight: '600', letterSpacing: '-.008em' }}>
                    {ctaL}
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: '500' }}>{ctaR}</span>
                </button>
              </div>
            </div>
          ) : null}
          {atTiers ? (
            <Tiers
              go={goTo}
              ev={e.id}
              cart={cart}
              change={setCart}
              back={toEvent}
              next={fromTiers}
              guestlist={toGuest}
              tables={toTables}
              wait={openLine}
              waiting={early}
              tell={tell}
            />
          ) : null}
          {atExtras ? (
            <Extras
              go={goTo}
              ev={e.id}
              cart={cart}
              on={extras}
              change={setExtras}
              back={offExtras}
              next={toPay}
              tell={tell}
            />
          ) : null}
          {offer ? (
            <WaitOffer
              ev={e.id}
              gone={offer === 'gone'}
              take={takeOffer}
              leave={dropOffer}
              close={shutOffer}
            />
          ) : null}
          {atPay ? (
            <Checkout
              extras={lines}
              check={checking}
              tickets={toWallet}
              who={who}
              go={goTo}
              ev={e.id}
              cart={cart}
              table={table}
              kept={kept}
              keep={keep}
              fail={failFirst}
              back={toTiers}
              done={paidFor}
              next={toGoing}
              tell={tell}
            />
          ) : null}
          {atGoing ? (
            <Going
              go={goTo}
              order={order}
              back={toEvent}
              share={openShare}
              view={viewTicket}
              tell={tell}
            />
          ) : null}
          {atGuest ? (
            <Guestlist
              who={who}
              ev={e.id}
              sent={asked}
              send={ask}
              see={seeGuest}
              tickets={toTiers}
              back={offGuest}
              go={goTo}
              tell={tell}
            />
          ) : null}
          {atTables ? (
            <Tables ev={e.id} pick={tableN} book={book} back={offGuest} go={goTo} tell={tell} />
          ) : null}
          {lineOn ? (
            <Waitlist
              ev={e.id}
              type={line}
              joined={inLine}
              join={joinLine}
              leave={leaveLine}
              close={shutLine}
            />
          ) : null}
          {wiping ? (
            <div
              aria-hidden="true"
              style={{
                position: 'fixed',
                inset: '0',
                zIndex: '95',
                overflow: 'hidden',
                opacity: wipeO,
                transition: 'opacity .3s ease-out',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: wx,
                  top: wy,
                  width: '64px',
                  height: '64px',
                  margin: '-32px 0 0 -32px',
                  borderRadius: '50%',
                  background: '#FF6B3F',
                  animation: 'evwipe .52s cubic-bezier(.55,0,.75,.4) both',
                }}
              />
            </div>
          ) : null}
          {panel ? (
            <div
              style={{ position: 'fixed', inset: '0', zIndex: '80', containerType: 'inline-size' }}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={shut}
                style={{
                  border: '0',
                  padding: '0',
                  cursor: 'pointer',
                  position: 'absolute',
                  inset: '0',
                  width: '100%',
                  background: 'rgba(14,0,3,.7)',
                  animation: 'evfade .2s ease-out',
                }}
              />
              <div
                className="pn"
                role="dialog"
                aria-modal="true"
                aria-label={panelTitle}
                style={{ ...ui.pn, background: panelBg }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '18px',
                  }}
                >
                  <h2
                    style={{
                      margin: '0 0 0 4px',
                      fontSize: '24px',
                      fontWeight: '600',
                      letterSpacing: '-.012em',
                    }}
                  >
                    {panelTitle}
                  </h2>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={shut}
                    style={{ ...ui.round, background: 'rgba(255,255,255,.12)' }}
                  >
                    <Icon name="x" />
                  </button>
                </div>
                {sharing ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        padding: '12px',
                        borderRadius: '22px',
                        background: '#1F1F1F',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: '62px',
                          height: '78px',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          flexShrink: '0',
                        }}
                      >
                        <Poster ev={e.id} missing={noPoster} />
                      </div>
                      <div>
                        <div
                          style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '-.012em' }}
                        >
                          {e.name}
                        </div>
                        <div style={{ fontSize: '15px', color: '#C8C8C8', marginTop: '4px' }}>
                          {day}
                          {e.moving ? '' : ', ' + e.time}
                        </div>
                        <div style={{ fontSize: '15px', color: '#C8C8C8', marginTop: '2px' }}>
                          {e.venue}, {e.area}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        marginTop: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        height: '56px',
                        borderRadius: '28px',
                        background: '#1F1F1F',
                        padding: '0 6px 0 20px',
                      }}
                    >
                      <span
                        style={{
                          flex: '1',
                          minWidth: '0',
                          fontSize: '16px',
                          color: '#E0E0E0',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {link}
                      </span>
                      <button
                        type="button"
                        onClick={copy}
                        aria-live="polite"
                        style={{
                          ...ui.bare,
                          height: '44px',
                          minWidth: '96px',
                          textAlign: 'center',
                          borderRadius: '22px',
                          background: copyBg,
                          color: copyC,
                          boxShadow: copyS,
                          fontSize: '16px',
                          fontWeight: '600',
                        }}
                      >
                        {copyT}
                      </button>
                    </div>
                  </>
                ) : null}
                {asking ? (
                  <>
                    <p
                      style={{
                        margin: '0 4px 16px',
                        fontSize: '16px',
                        lineHeight: '1.45',
                        color: '#D6D6D6',
                      }}
                    >
                      Tickets for this night are private. The host gives the code to the people they
                      invite.
                    </p>
                    <label
                      htmlFor="pcode2"
                      style={{
                        display: 'block',
                        margin: '0 4px',
                        fontSize: '15px',
                        color: '#C8C8C8',
                      }}
                    >
                      Your code
                    </label>
                    <input
                      id="pcode2"
                      type="text"
                      value={code ?? ''}
                      onChange={typeCode}
                      onKeyDown={enterCode}
                      autoComplete="off"
                      style={{
                        display: 'block',
                        width: '100%',
                        boxSizing: 'border-box',
                        marginTop: '8px',
                        height: '56px',
                        border: '0',
                        borderRadius: '28px',
                        background: '#2A2A2A',
                        padding: '0 22px',
                        color: '#fff',
                        font: 'inherit',
                        fontSize: '17px',
                      }}
                    />
                    <div
                      role="alert"
                      style={{
                        minHeight: '22px',
                        margin: '8px 4px 10px',
                        fontSize: '15px',
                        color: '#FF6B3F',
                      }}
                    >
                      {codeMsg}
                    </div>
                    <button type="button" onClick={unlock} style={ui.cta}>
                      <span style={{ fontSize: '19px', fontWeight: '600' }}>See tickets</span>
                      <Icon name="next" />
                    </button>
                  </>
                ) : null}
                {going ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
                      gap: '20px 8px',
                    }}
                  >
                    {faces.map((f, i) => (
                      <div key={i} style={{ textAlign: 'center' }}>
                        <img
                          src={f.img}
                          alt=""
                          style={{
                            display: 'block',
                            width: '104px',
                            height: '104px',
                            maxWidth: '100%',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            margin: '0 auto',
                          }}
                        />
                        <span
                          style={{
                            display: 'block',
                            marginTop: '8px',
                            fontSize: '16px',
                            fontWeight: '500',
                          }}
                        >
                          {f.n}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {toastOn ? (
            <div
              role="status"
              style={{
                position: 'fixed',
                left: '16px',
                right: '16px',
                top: '88px',
                zIndex: '90',
                pointerEvents: 'none',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  minHeight: '52px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 22px',
                  borderRadius: '26px',
                  background: 'rgba(28,28,28,.96)',
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 12px 30px rgba(0,0,0,.5)',
                  fontSize: '16px',
                  fontWeight: '500',
                  animation: 'evtoast .25s ease-out',
                }}
              >
                {toastT}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
