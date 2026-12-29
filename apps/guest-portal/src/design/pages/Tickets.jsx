import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, count, topEl } from '../data/events.js';
import { qrPath, orderOf, SEED, MINE } from '../data/orders.js';
import Fan from '../components/Fan.jsx';
import OrderDesk from '../components/OrderDesk.jsx';
import RefundAsk from '../components/RefundAsk.jsx';
import Stub from '../components/Stub.jsx';
import PhoneTabs from '../components/PhoneTabs.jsx';
import Poster from '../components/Poster.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Tickets.css';

// Tickets
export default class Tickets extends Base {
  state = {
    tab: this.props.tab || 'up',
    id: this.props.open || '',
    wide: !this.props.open,
    mode: this.props.mode || '',
    i: null,
    flip: !!this.props.flip,
    own: null,
  };
  top = () =>
    setTimeout(() => {
      let el = topEl();
      while (el) {
        el.scrollTop = 0;
        el = el.parentElement;
      }
      if (typeof scrollTo === 'function' && typeof innerWidth === 'number' && innerWidth < 860)
        scrollTo(0, 0);
    }, 0);
  renderVals() {
    const S = this.state;
    const p = this.props;
    const src = p.orders || S.own || SEED.concat(MINE);
    const go = p.go || (() => {});
    const tell = (t) => p.tell && p.tell(t);
    const edit =
      p.edit ||
      ((id, x) =>
        this.setState({ own: src.map((o) => (o.id === id ? Object.assign({}, o, x) : o)) }));
    const drop = p.drop || ((id) => this.setState({ own: src.filter((o) => o.id !== id) }));
    const all = src.map(orderOf);
    const past = S.tab === 'past';
    const list = all.filter((o) => o.past === past).sort((a, b) => (past ? b.t - a.t : a.t - b.t));
    // Open the one that was asked for, else the next night that already has a pass.
    const o =
      list.find((x) => x.id === S.id) ||
      list.find((x) => x.pass.length) ||
      list.find((x) => x.kind !== 'claim') ||
      null;
    const none = !o;
    const n = o ? o.pass.length : 0;
    const open = !S.wide && !!o;
    const i = o
      ? Math.min(
          S.i === null
            ? Math.max(
                0,
                o.pass.findIndex((_, k) => o.off[k] === undefined),
              )
            : S.i,
          Math.max(0, n - 1),
        )
      : 0;
    const to = (mode) => {
      this.setState({ mode: mode || '' });
      this.top();
    };
    const v = {
      cls: open ? 'is-open' : 'is-shut',
      go: p.go,
      tell: p.tell,
      edit,
      to,
      any: list.length > 0,
      none,
      ghosts: [1, 2, 3],
      browse: () => go('explore'),
      noneT: past ? 'No past events' : 'No upcoming tickets',
      noneP: past
        ? 'Events you’ve been to will be kept here.'
        : 'Events you book will appear here, ready to scan at the door.',
      tabs: [
        ['up', 'Upcoming'],
        ['past', 'Past'],
      ].map((t) => {
        const on = t[0] === S.tab;
        return {
          n: t[1],
          on,
          bg: on ? '#fff' : 'transparent',
          c: on ? '#000' : '#E0E0E0',
          go: () =>
            this.setState({ tab: t[0], id: '', wide: true, mode: '', i: null, flip: false }),
        };
      }),
      rows: list.map((x) => {
        const on = o && x.id === o.id;
        return {
          ev: x.ev,
          name: x.e.name,
          chip: x.chip,
          dot: x.chipC,
          date: x.later ? x.date : x.date + ', ' + x.e.time,
          venue: x.e.venue,
          count: x.count,
          label: [x.e.name, x.chip, x.day, x.e.venue, x.count].join(', '),
          cur: on ? 'true' : 'false',
          art: x.dead ? 'grayscale(1) brightness(.6)' : 'none',
          bg: on ? '#fff' : '#1C1614',
          c: on ? '#000' : '#fff',
          cut: on ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.3)',
          go: () => {
            if (x.kind === 'claim') return go('claim', 'offer');
            this.setState({ id: x.id, wide: false, mode: '', i: null, flip: false });
            this.top();
          },
        };
      }),
      paneBg: none
        ? '#0B0908'
        : o.dead
          ? 'linear-gradient(180deg,#303030,#161616 60%,#0A0A0A)'
          : 'linear-gradient(180deg,' +
            o.e.col +
            ',' +
            dk(o.e.col, 0.62) +
            ' 78%,' +
            dk(o.e.col, 0.5) +
            ')',
      paneL: none ? 'Tickets' : 'Your order',
      show: false,
      desk: false,
      isList: false,
      isWait: false,
      hasPass: false,
    };
    if (none) return v;
    const sent = o.sent[i];
    const off = o.off[i] !== undefined || o.status === 'hostoff';
    const later = o.later;
    const stop = off || o.past || later;
    const ok = !off && !sent && !o.past && !later;
    const d2 = (x) => String(x).padStart(2, '0');
    const ymd = (x) => x.getFullYear() + d2(x.getMonth() + 1) + d2(x.getDate());
    const hr = (parseInt(o.e.time, 10) % 12) + 12;
    const end = new Date(+o.when + 864e5);
    const links = [];
    if (o.kind === 'tickets' || o.kind === 'table')
      links.push({ n: 'Order and invoice', go: () => to('invoice') });
    if (Object.keys(o.off).length || o.status === 'hostoff')
      links.push({ n: 'Track the refund', go: () => to('refund') });
    if (sent)
      links.push({
        n: sent === 'a link' ? 'Take back the link' : 'Take back ' + sent + '’s pass',
        go: () => {
          const s = Object.assign({}, o.sent);
          delete s[i];
          edit(o.id, { sent: s });
          tell('The pass is yours again');
        },
      });
    if (o.asked) links.push({ n: 'Your refund request', go: () => to('asked') });
    else if (
      !o.past &&
      !later &&
      (o.kind === 'tickets' || o.kind === 'table') &&
      o.live.some((k) => !o.sent[k])
    )
      links.push({ n: 'Ask for a refund', go: () => to('ask') });
    if (o.kind === 'free')
      links.push({
        n: 'Give up my spot',
        go: () => {
          drop(o.id);
          this.setState({ id: '', wide: true });
          tell('Your spot is free again');
        },
      });
    if (o.past) links.push({ n: 'See the event', go: () => go('event', { ev: o.ev }) });
    const why =
      o.status === 'hostoff'
        ? 'The host cancelled this night'
        : off
          ? 'Refunded. This code no longer works.'
          : sent
            ? sent === 'a link'
              ? 'Sent by link. Whoever opens it first gets this pass.'
              : 'Sent to ' + sent + '. Your code works until they claim it.'
            : later
              ? 'New date to come. Your pass is safe, and the code comes back with the date.'
              : o.past
                ? 'You were there'
                : '';
    return Object.assign(v, {
      o,
      cur: o,
      mode: S.mode,
      desk: !!S.mode,
      show: !S.mode,
      shut: () => {
        this.setState({ wide: true, mode: '' });
        this.top();
      },
      when: o.day + (later ? ' at ' : ', ' + o.e.time + ' at ') + o.e.venue + ', ' + o.e.area,
      hasPass: n > 0,
      isList: o.kind === 'guestlist',
      isWait: o.kind === 'wait' && o.status !== 'offer',
      isOffer: o.kind === 'wait' && o.status === 'offer',
      seeOffer: () => go('event', { ev: o.ev, start: 'offer' }),
      news:
        o.status === 'moved'
          ? {
              t: 'The start time has changed',
              p:
                'It now starts at ' +
                o.e.time +
                ', not ' +
                o.was +
                '. The place and your passes stay the same.',
            }
          : later && !o.asked
            ? {
                t: 'This night is postponed',
                p: 'Keep your passes. We’ll show the new date here as soon as the host sets it.',
              }
            : null,
      fine:
        o.status === 'moved'
          ? () => {
              edit(o.id, { status: undefined, was: undefined });
              tell('Thanks. See you at ' + o.e.time);
            }
          : null,
      askBack: () => to('ask'),
      extrasT: !o.dead && o.extras && o.extras.length ? o.extras.map((x) => x.n).join(', ') : '',
      askMode: ['ask', 'asked', 'ask-closed'].includes(S.mode),
      help: () => go('help'),
      art: off || o.past ? 'grayscale(1) brightness(.62)' : 'none',
      scan: ok || (!!sent && !stop),
      noScan: stop,
      why,
      stub: off ? '#3A3A3A' : '#fff',
      stubC: off ? '#fff' : '#000',
      stubCut: off ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.45)',
      qr: qrPath(i + (o.ev === 'lamp' ? 0 : 3)),
      qrL: 'Entry QR code for pass ' + (i + 1),
      holder:
        sent && sent !== 'a link'
          ? sent
          : sent
            ? 'By link'
            : i === 0
              ? o.who || 'Aayush'
              : 'No name yet',
      type: n ? o.pass[i].name + (sent && !off ? ', not claimed yet' : '') : '',
      nth: '',
      nthL: n > 1 ? 'Pass ' + (i + 1) + ' of ' + n : off ? 'Your order' : 'Show this at the door',
      many: n > 1,
      first: i === 0,
      last: i === n - 1,
      firstO: i ? 1 : 0.35,
      lastO: i < n - 1 ? 1 : 0.35,
      prev: () => i && this.setState({ i: i - 1 }),
      next: () => i < n - 1 && this.setState({ i: i + 1 }),
      face: !S.flip || stop,
      code: S.flip && !stop,
      canFlip: !stop,
      noFlip: stop,
      flip: () => this.setState({ flip: !S.flip }),
      flipT: S.flip ? 'Show poster' : 'Show QR code',
      note: o.status === 'hostoff' || o.kind === 'claimed' || o.kind === 'table',
      noteT:
        o.status === 'hostoff'
          ? rs(o.total) + ' came back to you.'
          : o.kind === 'table'
            ? rs(o.table.rest) + ' more at the club.'
            : 'Kabir sent you this pass.',
      noteP:
        o.status === 'hostoff'
          ? 'When a host cancels, you get everything back, booking fee included.'
          : o.kind === 'table'
            ? 'It is spent on your drinks and food. Everyone at the table comes in on this pass, up to ' +
              o.table.seats +
              ' people.'
            : 'It is yours now, and the old code has stopped working.',
      active: !o.dead && !o.past && !later,
      sendable: o.kind === 'tickets' && o.live.some((k) => !o.sent[k]),
      sendT: 'Send a pass',
      send: () => to('send'),
      wallet: () => tell('Saved to your Wallet'),
      links,
      dirs:
        'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(o.e.area + ' Pune'),
      gcal:
        'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
        encodeURIComponent(o.e.name) +
        '&dates=' +
        ymd(o.when) +
        'T' +
        d2(hr) +
        '0000/' +
        ymd(end) +
        'T030000&ctz=Asia/Kolkata&location=' +
        encodeURIComponent(o.e.venue + ', ' + o.e.area + ', Pune'),
      toEvent: () =>
        go('event', {
          ev: o.ev,
          status: o.kind === 'wait' && o.type !== 'Early bird' ? 'soldout' : undefined,
        }),
      leave: () => {
        drop(o.id);
        this.setState({ id: '', wide: true });
        tell(o.kind === 'wait' ? 'You left the waitlist' : 'Request withdrawn');
      },
    });
  }

  render() {
    const {
      active,
      any,
      art,
      browse,
      canFlip,
      cls,
      code,
      cur,
      desk,
      dirs,
      edit,
      face,
      first,
      firstO,
      flip,
      flipT,
      gcal,
      ghosts,
      go,
      hasPass,
      holder,
      isList,
      isWait,
      isOffer,
      seeOffer,
      news,
      fine,
      askBack,
      extrasT,
      askMode,
      help,
      last,
      lastO,
      leave,
      links,
      many,
      mode,
      next,
      noFlip,
      noScan,
      none,
      noneP,
      noneT,
      note,
      noteP,
      noteT,
      nth,
      nthL,
      o,
      paneBg,
      paneL,
      prev,
      qr,
      qrL,
      rows,
      scan,
      send,
      sendT,
      sendable,
      show,
      shut,
      stub,
      stubC,
      stubCut,
      tabs,
      tell,
      to,
      toEvent,
      type,
      wallet,
      when,
      why,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          className={cls}
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ container: 'ev / inline-size', position: 'relative', overflowX: 'clip' }}>
            <div
              className="tw-bar"
              style={{
                position: 'sticky',
                top: '0',
                zIndex: '30',
                height: '0',
                pointerEvents: 'none',
              }}
            >
              <SiteHeader active="tickets" go={go} tell={tell} bare={true} />
            </div>
            <main className="tw-a">
              <section
                className="tw-l"
                aria-label="Your tickets"
                style={{
                  background:
                    'radial-gradient(ellipse 80% 620px at 42% 0,#5C2617,#2C120B 48%,rgba(0,0,0,0) 80%)',
                }}
              >
                <div className="m" style={{ height: '62px' }} />
                <h1
                  style={{
                    margin: '0',
                    fontSize: 'clamp(40px,5.2cqw,76px)',
                    lineHeight: '.92',
                    ...ui.live,
                  }}
                >
                  Your tickets
                </h1>
                <div
                  role="group"
                  aria-label="Show"
                  style={{
                    display: 'inline-flex',
                    marginTop: '26px',
                    padding: '4px',
                    borderRadius: '28px',
                    background: 'rgba(255,255,255,.1)',
                    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14)',
                  }}
                >
                  {tabs.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={t.on}
                      onClick={t.go}
                      style={{
                        ...ui.pill,
                        minWidth: '118px',
                        justifyContent: 'center',
                        background: t.bg,
                        color: t.c,
                      }}
                    >
                      {t.n}
                    </button>
                  ))}
                </div>
                {any ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      marginTop: '26px',
                    }}
                  >
                    {rows.map((o, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={o.go}
                        aria-label={o.label}
                        aria-current={o.cur}
                        style={{ ...ui.bare, width: '100%', borderRadius: '22px' }}
                      >
                        <span className="tw-t">
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'relative',
                              width: '118px',
                              flexShrink: '0',
                              overflow: 'hidden',
                              filter: o.art,
                            }}
                          >
                            <Poster ev={o.ev} />
                          </span>
                          <span
                            className="tw-b"
                            style={{
                              flex: '1',
                              minWidth: '0',
                              boxSizing: 'border-box',
                              padding: '17px 18px 16px 22px',
                              borderLeft: `2px dashed ${o.cut}`,
                              background: o.bg,
                              color: o.c,
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span style={{ display: 'block' }}>
                              <span
                                style={{
                                  display: 'block',
                                  fontSize: '24px',
                                  lineHeight: '1.1',
                                  fontWeight: '700',
                                  letterSpacing: '-.028em',
                                }}
                              >
                                {o.name}
                              </span>
                              <span
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '7px',
                                  marginTop: '7px',
                                  fontSize: '15px',
                                  fontWeight: '600',
                                }}
                              >
                                <span
                                  style={{
                                    width: '9px',
                                    height: '9px',
                                    borderRadius: '50%',
                                    background: o.dot,
                                    boxShadow: '0 0 0 1px rgba(0,0,0,.25)',
                                    flexShrink: '0',
                                  }}
                                />
                                {o.chip}
                              </span>
                            </span>
                            <span
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-end',
                                gap: '10px',
                                fontSize: '15px',
                                lineHeight: '1.35',
                                fontWeight: '500',
                              }}
                            >
                              <span style={{ minWidth: '0' }}>
                                <span
                                  style={{
                                    display: 'block',
                                    whiteSpace: 'nowrap',
                                    marginRight: '-90px',
                                  }}
                                >
                                  {o.date}
                                </span>
                                {o.venue}
                              </span>
                              <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                {o.count}
                              </span>
                            </span>
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {none ? (
                  <div style={{ position: 'relative', marginTop: '26px', minHeight: '430px' }}>
                    <div
                      aria-hidden="true"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        WebkitMaskImage: 'linear-gradient(180deg,rgba(0,0,0,.75),transparent 78%)',
                        maskImage: 'linear-gradient(180deg,rgba(0,0,0,.75),transparent 78%)',
                      }}
                    >
                      {ghosts.map((g, i) => (
                        <span
                          key={i}
                          style={{
                            display: 'block',
                            height: '128px',
                            borderRadius: '22px',
                            boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.2)',
                          }}
                        />
                      ))}
                    </div>
                    <div
                      className="m"
                      role="status"
                      style={{
                        position: 'absolute',
                        left: '0',
                        right: '0',
                        top: '196px',
                        textAlign: 'center',
                      }}
                    >
                      <p
                        style={{
                          margin: '0',
                          fontSize: '24px',
                          fontWeight: '600',
                          letterSpacing: '-.02em',
                        }}
                      >
                        {noneT}
                      </p>
                      <p
                        style={{
                          margin: '8px auto 22px',
                          maxWidth: '290px',
                          fontSize: '16px',
                          lineHeight: '1.45',
                          color: '#C8C8C8',
                        }}
                      >
                        {noneP}
                      </p>
                      <button
                        type="button"
                        onClick={browse}
                        style={{
                          ...ui.pill,
                          height: '56px',
                          borderRadius: '28px',
                          padding: '0 30px',
                          background: '#FF6B3F',
                          color: '#fff',
                          fontSize: '17px',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                        }}
                      >
                        Browse events
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
              <section className="tw-r" aria-label={paneL} style={{ background: paneBg }}>
                {none ? (
                  <div
                    className="tw-in d"
                    role="status"
                    style={{ textAlign: 'center', alignItems: 'center' }}
                  >
                    <p
                      style={{
                        margin: '0',
                        fontSize: '34px',
                        lineHeight: '1.1',
                        fontWeight: '600',
                        letterSpacing: '-.025em',
                      }}
                    >
                      {noneT}
                    </p>
                    <p
                      style={{
                        margin: '12px 0 28px',
                        maxWidth: '360px',
                        fontSize: '18px',
                        lineHeight: '1.45',
                        color: '#C8C8C8',
                      }}
                    >
                      {noneP}
                    </p>
                    <button
                      type="button"
                      onClick={browse}
                      style={{
                        ...ui.pill,
                        height: '58px',
                        borderRadius: '29px',
                        padding: '0 34px',
                        background: '#FF6B3F',
                        color: '#fff',
                        fontSize: '18px',
                        boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                      }}
                    >
                      Browse events
                    </button>
                  </div>
                ) : null}
                {desk ? (
                  <div className="tw-in top">
                    {askMode ? (
                      <RefundAsk order={cur} mode={mode} edit={edit} to={to} help={help} />
                    ) : (
                      <OrderDesk order={cur} mode={mode} edit={edit} to={to} tell={tell} />
                    )}
                  </div>
                ) : null}
                {show ? (
                  <div className="tw-in">
                    <div
                      className="m"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '18px',
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Back to your tickets"
                        onClick={shut}
                        style={{ ...ui.round, background: 'rgba(0,0,0,.42)' }}
                      >
                        <Icon name="back" />
                      </button>
                      <h1 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>{paneL}</h1>
                      <span style={{ width: '44px' }} />
                    </div>
                    <div className="d" style={{ marginBottom: '24px' }}>
                      <h2
                        style={{
                          margin: '0',
                          fontSize: '40px',
                          lineHeight: '1.05',
                          fontWeight: '600',
                          letterSpacing: '-.03em',
                        }}
                      >
                        {o.e.name}
                      </h2>
                      <p style={{ margin: '8px 0 0', fontSize: '17px', fontWeight: '500' }}>
                        {when}
                      </p>
                    </div>
                    {news ? (
                      <div
                        role="status"
                        style={{
                          marginBottom: '22px',
                          padding: '18px 20px',
                          borderRadius: '22px',
                          background: 'rgba(0,0,0,.42)',
                        }}
                      >
                        <h3
                          style={{
                            margin: '0',
                            fontSize: '20px',
                            lineHeight: '1.2',
                            fontWeight: '600',
                            letterSpacing: '-.012em',
                          }}
                        >
                          {news.t}
                        </h3>
                        <p
                          style={{
                            margin: '6px 0 14px',
                            fontSize: '16px',
                            lineHeight: '1.45',
                            color: '#F0E8E5',
                          }}
                        >
                          {news.p}
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {fine ? (
                            <button
                              type="button"
                              onClick={fine}
                              style={{ ...ui.pill, background: '#fff', color: '#000' }}
                            >
                              That works
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={askBack}
                            style={{
                              ...ui.pill,
                              background: 'rgba(255,255,255,.16)',
                              color: '#fff',
                            }}
                          >
                            Ask for a refund
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {hasPass ? (
                      <div className="tw-one">
                        <div
                          className="th"
                          style={{ filter: 'drop-shadow(0 22px 40px rgba(0,0,0,.45))' }}
                        >
                          <div className="tw-h">
                            <div
                              aria-hidden="true"
                              style={{
                                position: 'relative',
                                width: '268px',
                                flexShrink: '0',
                                overflow: 'hidden',
                                filter: art,
                              }}
                            >
                              <Poster ev={o.ev} />
                            </div>
                            <div
                              style={{
                                flex: '1',
                                minWidth: '0',
                                boxSizing: 'border-box',
                                background: stub,
                                color: stubC,
                                borderLeft: `2px dashed ${stubCut}`,
                                padding: '24px 24px 20px 28px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                              }}
                            >
                              {scan ? (
                                <svg
                                  role="img"
                                  aria-label={qrL}
                                  viewBox="0 0 25 25"
                                  width="208"
                                  height="208"
                                  shapeRendering="crispEdges"
                                  fill="#000"
                                  style={{ display: 'block' }}
                                >
                                  <path d={qr} />
                                </svg>
                              ) : null}
                              {noScan ? (
                                <div
                                  style={{
                                    flex: '1',
                                    display: 'flex',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    fontSize: '19px',
                                    lineHeight: '1.35',
                                    fontWeight: '600',
                                    maxWidth: '240px',
                                    textWrap: 'balance',
                                  }}
                                >
                                  {why}
                                </div>
                              ) : null}
                              <div
                                style={{
                                  alignSelf: 'stretch',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-end',
                                  gap: '12px',
                                }}
                              >
                                <div style={{ minWidth: '0' }}>
                                  <div
                                    style={{
                                      fontSize: '23px',
                                      lineHeight: '1.15',
                                      fontWeight: '700',
                                      letterSpacing: '-.02em',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {holder}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '15px',
                                      fontWeight: '500',
                                      marginTop: '3px',
                                    }}
                                  >
                                    {type}
                                  </div>
                                </div>
                                <div
                                  style={{
                                    fontSize: '15px',
                                    fontWeight: '500',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {nth}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div
                          className="tv"
                          style={{
                            width: '300px',
                            margin: '0 auto',
                            filter: 'drop-shadow(0 18px 30px rgba(0,0,0,.45))',
                          }}
                        >
                          <div
                            style={{
                              position: 'relative',
                              height: '402px',
                              borderRadius: '26px',
                              overflow: 'hidden',
                              background: '#fff',
                              WebkitMask:
                                'radial-gradient(circle 10px at 0 312px,transparent 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 10px at 100% 312px,transparent 96%,#000) right/51% 100% no-repeat',
                              mask: 'radial-gradient(circle 10px at 0 312px,transparent 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 10px at 100% 312px,transparent 96%,#000) right/51% 100% no-repeat',
                            }}
                          >
                            {face ? (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: '0 0 auto',
                                  height: '312px',
                                  overflow: 'hidden',
                                  filter: art,
                                  animation: 'twturn .32s ease-out',
                                }}
                              >
                                <Poster ev={o.ev} />
                              </div>
                            ) : null}
                            {code ? (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: '0 0 auto',
                                  height: '312px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  animation: 'twturn .32s ease-out',
                                }}
                              >
                                <svg
                                  role="img"
                                  aria-label={qrL}
                                  viewBox="0 0 25 25"
                                  width="236"
                                  height="236"
                                  shapeRendering="crispEdges"
                                  fill="#000"
                                  style={{ display: 'block' }}
                                >
                                  <path d={qr} />
                                </svg>
                              </div>
                            ) : null}
                            <div
                              style={{
                                position: 'absolute',
                                inset: 'auto 0 0',
                                height: '90px',
                                boxSizing: 'border-box',
                                background: stub,
                                color: stubC,
                                borderTop: `2px dashed ${stubCut}`,
                                padding: '0 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '10px',
                              }}
                            >
                              <div style={{ minWidth: '0' }}>
                                <div
                                  style={{
                                    fontSize: '22px',
                                    lineHeight: '1.15',
                                    fontWeight: '700',
                                    letterSpacing: '-.02em',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {holder}
                                </div>
                                <div
                                  style={{ fontSize: '15px', fontWeight: '500', marginTop: '3px' }}
                                >
                                  {type}
                                </div>
                              </div>
                              <div
                                style={{
                                  fontSize: '15px',
                                  lineHeight: '1.35',
                                  fontWeight: '500',
                                  textAlign: 'right',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {o.date}
                                {o.later ? null : (
                                  <>
                                    <br />
                                    {o.e.time}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '14px',
                            marginTop: '18px',
                            minHeight: '48px',
                          }}
                        >
                          {many ? (
                            <button
                              type="button"
                              aria-label="Previous pass"
                              aria-disabled={first}
                              onClick={prev}
                              style={{
                                ...ui.round,
                                width: '48px',
                                height: '48px',
                                borderRadius: '24px',
                                background: 'rgba(0,0,0,.42)',
                                opacity: firstO,
                              }}
                            >
                              <Icon name="back" />
                            </button>
                          ) : null}
                          <span
                            className="th"
                            aria-live="polite"
                            style={{
                              minWidth: '128px',
                              textAlign: 'center',
                              fontSize: '16px',
                              fontWeight: '600',
                            }}
                          >
                            {nthL}
                          </span>
                          {canFlip ? (
                            <button
                              type="button"
                              className="tv"
                              onClick={flip}
                              style={{
                                ...ui.pill,
                                height: '52px',
                                borderRadius: '26px',
                                background: '#FF6B3F',
                                color: '#fff',
                                fontSize: '17px',
                                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                              }}
                            >
                              <Icon name="qr" />
                              {flipT}
                            </button>
                          ) : null}
                          {noFlip ? (
                            <span
                              className="tv"
                              style={{
                                maxWidth: '190px',
                                textAlign: 'center',
                                fontSize: '15px',
                                lineHeight: '1.35',
                                fontWeight: '600',
                              }}
                            >
                              {why}
                            </span>
                          ) : null}
                          {many ? (
                            <button
                              type="button"
                              aria-label="Next pass"
                              aria-disabled={last}
                              onClick={next}
                              style={{
                                ...ui.round,
                                width: '48px',
                                height: '48px',
                                borderRadius: '24px',
                                background: 'rgba(0,0,0,.42)',
                                opacity: lastO,
                              }}
                            >
                              <Icon name="next" />
                            </button>
                          ) : null}
                        </div>
                        {note ? (
                          <div
                            role="status"
                            style={{
                              marginTop: '18px',
                              padding: '16px 18px',
                              borderRadius: '20px',
                              background: 'rgba(0,0,0,.4)',
                              fontSize: '16px',
                              lineHeight: '1.45',
                            }}
                          >
                            <strong style={{ fontWeight: '600' }}>{noteT}</strong> {noteP}
                          </div>
                        ) : null}
                        {extrasT ? (
                          <div
                            style={{
                              marginTop: '18px',
                              padding: '16px 18px',
                              borderRadius: '20px',
                              background: 'rgba(0,0,0,.4)',
                              fontSize: '16px',
                              lineHeight: '1.45',
                            }}
                          >
                            <strong style={{ fontWeight: '600' }}>Your extras:</strong> {extrasT}.
                            Show this pass to use them.
                          </div>
                        ) : null}
                        {active ? (
                          <div className="tw-acts" style={{ marginTop: '22px' }}>
                            {sendable ? (
                              <button
                                type="button"
                                className="tw-act"
                                onClick={send}
                                style={{
                                  border: '0',
                                  fontFamily: 'inherit',
                                  cursor: 'pointer',
                                  padding: '0',
                                }}
                              >
                                <Icon name="send" />
                                <span>{sendT}</span>
                              </button>
                            ) : null}
                            <a className="tw-act" href={dirs} target="_blank" rel="noopener">
                              <Icon name="pin" />
                              <span>Directions</span>
                            </a>
                            <a className="tw-act" href={gcal} target="_blank" rel="noopener">
                              <Icon name="cal" />
                              <span>Add to calendar</span>
                            </a>
                            <button
                              type="button"
                              className="tw-act"
                              onClick={wallet}
                              style={{
                                border: '0',
                                fontFamily: 'inherit',
                                cursor: 'pointer',
                                padding: '0',
                              }}
                            >
                              <Icon name="wallet" />
                              <span>Add to Wallet</span>
                            </button>
                          </div>
                        ) : null}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'center',
                            gap: '0 28px',
                            marginTop: '14px',
                            fontSize: '16px',
                            fontWeight: '600',
                          }}
                        >
                          {links.map((l, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={l.go}
                              style={{ ...ui.bare, minHeight: '48px' }}
                            >
                              {l.n}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {isList ? (
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ width: '390px', margin: '8px 0 0 calc(50% - 195px)' }}>
                          <Fan ev={o.ev} people={o.people} />
                        </div>
                        <h3
                          style={{
                            margin: '22px 0 0',
                            fontSize: '30px',
                            lineHeight: '1.12',
                            fontWeight: '600',
                            letterSpacing: '-.022em',
                          }}
                        >
                          Waiting for {o.e.venue}
                        </h3>
                        <p
                          style={{
                            margin: '10px auto 0',
                            maxWidth: '400px',
                            fontSize: '17px',
                            lineHeight: '1.5',
                            color: '#EDE6E3',
                            textWrap: 'pretty',
                          }}
                        >
                          These aren’t tickets yet. {o.e.venue} is reading your request and we’ll
                          message you either way.
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'center',
                            gap: '10px',
                            marginTop: '26px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={toEvent}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 26px',
                              background: '#fff',
                              color: '#000',
                              fontSize: '17px',
                            }}
                          >
                            See the event
                          </button>
                          <button
                            type="button"
                            onClick={leave}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 26px',
                              background: 'rgba(0,0,0,.42)',
                              color: '#fff',
                              fontSize: '17px',
                            }}
                          >
                            Withdraw request
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {isOffer ? (
                      <div style={{ textAlign: 'center' }}>
                        <Stub
                          ev={o.ev}
                          name="1 General"
                          sub={o.date + ', ' + o.e.time}
                          style={{ margin: '12px auto 0', transform: 'rotate(-3deg)' }}
                        />
                        <h3
                          style={{
                            margin: '34px 0 0',
                            fontSize: '30px',
                            lineHeight: '1.12',
                            fontWeight: '600',
                            letterSpacing: '-.022em',
                          }}
                        >
                          A ticket is free for you
                        </h3>
                        <p
                          style={{
                            margin: '10px auto 0',
                            maxWidth: '400px',
                            fontSize: '17px',
                            lineHeight: '1.5',
                            color: '#EDE6E3',
                            textWrap: 'pretty',
                          }}
                        >
                          It’s kept for you until 9 PM today. After that it goes to the next person
                          in line.
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'center',
                            gap: '10px',
                            marginTop: '26px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={seeOffer}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 30px',
                              background: '#FF6B3F',
                              color: '#fff',
                              fontSize: '17px',
                              boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                            }}
                          >
                            Get the ticket
                          </button>
                          <button
                            type="button"
                            onClick={leave}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 26px',
                              background: 'rgba(0,0,0,.42)',
                              color: '#fff',
                              fontSize: '17px',
                            }}
                          >
                            Leave the waitlist
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {isWait ? (
                      <div style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            width: '236px',
                            margin: '12px auto 0',
                            transform: 'rotate(3deg)',
                            background: '#fff',
                            color: '#000',
                            borderRadius: '18px',
                            padding: '22px 26px 24px',
                            boxSizing: 'border-box',
                            boxShadow: '0 22px 40px rgba(0,0,0,.45)',
                          }}
                        >
                          <div style={{ fontSize: '17px', fontWeight: '600' }}>{o.type}</div>
                          <div
                            style={{
                              fontSize: '112px',
                              lineHeight: '1.05',
                              fontWeight: '700',
                              letterSpacing: '-.06em',
                            }}
                          >
                            15
                          </div>
                          <Icon name="barw" />
                        </div>
                        <h3
                          style={{
                            margin: '34px 0 0',
                            fontSize: '30px',
                            lineHeight: '1.12',
                            fontWeight: '600',
                            letterSpacing: '-.022em',
                          }}
                        >
                          You’re 15th in line
                        </h3>
                        <p
                          style={{
                            margin: '10px auto 0',
                            maxWidth: '400px',
                            fontSize: '17px',
                            lineHeight: '1.5',
                            color: '#EDE6E3',
                            textWrap: 'pretty',
                          }}
                        >
                          If a ticket frees up, we’ll tell you by {o.by}. Nothing to pay until then.
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'center',
                            gap: '10px',
                            marginTop: '26px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={toEvent}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 26px',
                              background: '#fff',
                              color: '#000',
                              fontSize: '17px',
                            }}
                          >
                            See the event
                          </button>
                          <button
                            type="button"
                            onClick={leave}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 26px',
                              background: 'rgba(0,0,0,.42)',
                              color: '#fff',
                              fontSize: '17px',
                            }}
                          >
                            Leave the waitlist
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            </main>
            <div className="tw-foot" style={{ position: 'relative', zIndex: '2' }}>
              <SiteFooter go={go} tell={tell} />
            </div>
            <div className="m tw-bar" style={{ position: 'sticky', bottom: '0', zIndex: '20' }}>
              <PhoneTabs active="tickets" go={go} tell={tell} />
            </div>
          </div>
        </div>
      </div>
    );
  }
}
