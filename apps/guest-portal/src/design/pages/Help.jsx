import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { orderOf, SEED, MINE } from '../data/orders.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Help.css';

// Help
const HELP = [
  [
    'Tickets and the door',
    [
      [
        'qr',
        'Getting in with your QR code',
        [
          'Open Tickets and pick your night.',
          'Show the QR code. The arrows move between passes if you have more than one.',
          'Turn your screen brightness up and hold it flat for the scanner.',
        ],
        'Open Tickets',
        'tickets',
      ],
      [
        'noscan',
        'My QR code won’t scan',
        [
          'Turn the brightness all the way up and wipe the screen.',
          'Check it’s the pass for tonight and for the right person.',
          'Still stuck? Show the door your order number, under Order and invoice.',
        ],
      ],
      [
        'id',
        'What ID do I need?',
        [
          'A photo ID with your date of birth.',
          'The name on the pass has to match it, so send each friend their own pass.',
          'Each host sets the age limit. It’s on the event page.',
        ],
      ],
    ],
  ],
  [
    'Payments and refunds',
    [
      [
        'paid',
        'Money left my account but I have no ticket',
        [
          'Look in Tickets first. A ticket can take a minute to arrive.',
          'If the payment failed, the bank returns the money within [X working days].',
          'Still missing? Write to us and pick the night.',
        ],
        'Open Tickets',
        'tickets',
      ],
      [
        'refund',
        'How refunds work',
        [
          'Open your ticket and choose Ask for a refund. Our team checks it and replies here.',
          'If it’s approved, you get the ticket price back. The booking fee is kept.',
          'If the host cancels, you get everything back, booking fee included.',
          'The money returns to the way you paid.',
        ],
        'Read the refund policy',
        'refunds',
      ],
    ],
  ],
  [
    'Sending passes',
    [
      [
        'send',
        'Send a pass to a friend',
        [
          'Open the night in Tickets and choose Send a pass.',
          'Pick a friend, or share the link.',
          'Once they claim it, the pass and its QR code are theirs.',
        ],
        'Open Tickets',
        'tickets',
      ],
      [
        'back',
        'Take back a pass you sent',
        [
          'You can take it back until your friend claims it.',
          'After that, ask them to send it back to you.',
        ],
      ],
    ],
  ],
  [
    'Guestlists',
    [
      [
        'list',
        'How guestlist approval works',
        [
          'The host reads every name and Instagram on your request.',
          'Until they decide, it shows as Pending approval in Tickets.',
          'We message you either way.',
        ],
      ],
    ],
  ],
  [
    'Your account',
    [
      [
        'phone',
        'Change your phone number or email',
        [
          'Go to Settings, then Account and security.',
          'We send a code to the new number or address.',
          'Enter it and you’re done.',
        ],
        'Open Settings',
        'settings',
      ],
    ],
  ],
];
export default class Help extends Base {
  state = {
    q: '',
    on: this.props.open === undefined ? 'qr' : this.props.open,
    cat: this.props.ask || 'Tickets and the door',
    ord: '',
    text: this.props.note || '',
    msg: '',
    th: this.props.thread || '',
    draft: '',
    reqs: this.props.fresh
      ? []
      : [
          {
            id: 'pay',
            t: 'Money left my account for Red Lamp',
            open: true,
            s: 'We replied 2 hours ago',
            m: [
              [1, 'I paid ₹1,904 for Red Lamp but there are no tickets.', '9:52 PM'],
              [
                0,
                'Hi Aayush, that payment didn’t go through on our side, so nothing was charged.',
                '10:04 PM',
              ],
              [
                0,
                'If your bank still shows it, the money returns within [X working days]. Could you tell us the bank’s reference number?',
                '10:04 PM',
              ],
            ],
          },
          {
            id: 'ref',
            t: 'Refund for No Signal',
            open: false,
            s: 'Closed',
            m: [
              [1, 'No Signal got cancelled. When do I get my money back?', '1:15 PM'],
              [
                0,
                'Sorry about the night, Aayush. The full amount is on its way back to Google Pay.',
                '1:40 PM',
              ],
              [1, 'Got it, thank you!', '1:42 PM'],
            ],
          },
        ],
  };
  componentDidMount() {
    if (!this.props.ask) return;
    this.t = setTimeout(() => {
      const el = document.querySelector('[data-ask]');
      if (el && typeof innerWidth === 'number' && innerWidth < 860)
        el.scrollIntoView({ block: 'start' });
    }, 80);
  }
  componentWillUnmount() {
    clearTimeout(this.t);
  }
  renderVals() {
    const S = this.state;
    const p = this.props;
    const go = p.go || (() => {});
    const k = S.q.trim().toLowerCase();
    const put = (x) => this.setState(x);
    const groups = HELP.map((g) => ({
      n: g[0],
      list: g[1]
        .filter((a) => !k || (g[0] + ' ' + a[1] + ' ' + a[2].join(' ')).toLowerCase().includes(k))
        .map((a) => {
          const on = S.on === a[0];
          return {
            t: a[1],
            s: a[2].map((x) => ({ x })),
            on,
            r: on ? '180deg' : '0deg',
            go: () => put({ on: on ? '' : a[0] }),
            link: a[3] || '',
            open: () => (a[4] === 'settings' ? go('settings', { sec: 'account' }) : go(a[4])),
          };
        }),
    })).filter((g) => g.list.length);
    const th = S.reqs.find((r) => r.id === S.th);
    const mine = (p.orders || SEED.concat(MINE))
      .map(orderOf)
      .filter((o) => o.kind !== 'claim')
      .sort((a, b) => b.t - a.t);
    return {
      go: p.go,
      tell: p.tell,
      q: S.q,
      type: (e) => put({ q: e.target.value }),
      clear: () => put({ q: '' }),
      groups,
      none: !groups.length,
      writing: !th,
      reading: !!th,
      listing: !th && S.reqs.length > 0,
      leave: () => put({ th: '', draft: '' }),
      cat: S.cat,
      setCat: (e) => put({ cat: e.target.value }),
      cats: HELP.map((g) => ({ n: g[0] })).concat(
        { n: 'Report an event' },
        { n: 'Something else' },
      ),
      hasOrders: mine.length > 0,
      ord: S.ord,
      setOrd: (e) => put({ ord: e.target.value }),
      ords: [{ v: '', n: 'Not about a booking' }].concat(
        mine.map((o) => ({ v: o.id, n: o.e.name + ', ' + o.date })),
      ),
      text: S.text,
      setText: (e) => put({ text: e.target.value, msg: '' }),
      msg: S.msg,
      send: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const x = S.text.trim();
        if (!x) return put({ msg: 'Tell us what happened first.' });
        const o = mine.find((y) => y.id === S.ord);
        const id = 'r' + S.reqs.length;
        const t = o ? S.cat + ', ' + o.e.name : S.cat;
        put({
          reqs: [{ id, t, open: true, s: 'Sent just now', m: [[1, x, 'Now']] }].concat(S.reqs),
          text: '',
          th: id,
          ord: '',
        });
        if (p.tell) p.tell('Sent. We’ll reply here and by email');
      },
      th: th
        ? {
            t: th.t,
            open: th.open,
            m: th.m.map((m) => ({
              x: m[1],
              side: m[0] ? 'flex-end' : 'flex-start',
              bg: m[0] ? '#fff' : '#2A2A2A',
              c: m[0] ? '#000' : '#fff',
              by: (m[0] ? 'You, ' : 'THE C1RCLE, ') + m[2],
            })),
          }
        : null,
      draft: S.draft,
      setDraft: (e) => put({ draft: e.target.value }),
      reply: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const x = S.draft.trim();
        if (x)
          put({
            draft: '',
            reqs: S.reqs.map((r) =>
              r.id === S.th
                ? Object.assign({}, r, {
                    s: 'You replied just now',
                    m: r.m.concat([[1, x, 'Now']]),
                  })
                : r,
            ),
          });
      },
      reqs: S.reqs.map((r) => ({
        t: r.t,
        s: r.s,
        c: r.open ? '#FF6B3F' : '#B8B8B8',
        go: () => put({ th: r.id }),
      })),
    };
  }

  render() {
    const {
      cat,
      cats,
      clear,
      draft,
      go,
      groups,
      hasOrders,
      leave,
      listing,
      msg,
      none,
      ord,
      ords,
      q,
      reading,
      reply,
      reqs,
      send,
      setCat,
      setDraft,
      setOrd,
      setText,
      tell,
      text,
      th,
      type,
      writing,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            background:
              'radial-gradient(ellipse 60% 560px at 22% 0,#5C2617,#2C120B 46%,rgba(0,0,0,0) 78%),#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="" go={go} tell={tell} />
          </div>
          <main className="wrap" style={{ paddingTop: '52px' }}>
            <h1
              style={{
                margin: '0',
                fontSize: 'clamp(40px,5.6cqw,82px)',
                lineHeight: '.92',
                ...ui.live,
              }}
            >
              How can we help?
            </h1>
            <div className="hp-b">
              <Icon name="search" />
              <label htmlFor="hpq" style={ui.sr}>
                Search help
              </label>
              <input
                id="hpq"
                type="text"
                value={q ?? ''}
                onChange={type}
                placeholder="Refund, QR code, guestlist…"
                autoComplete="off"
              />
              {q ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={clear}
                  style={{ ...ui.round, background: '#141414' }}
                >
                  <Icon name="x" />
                </button>
              ) : null}
            </div>
            <div className="hp">
              <div>
                {groups.map((g, i) => (
                  <section key={i} className="hp-g">
                    <h2 style={{ ...ui.h2x, marginBottom: '16px', fontSize: '22px' }}>
                      <Bar />
                      <span>{g.n}</span>
                    </h2>
                    {g.list.map((a, i) => (
                      <div key={i} className="hp-i">
                        <button type="button" className="hp-q" onClick={a.go} aria-expanded={a.on}>
                          <span>{a.t}</span>
                          <span
                            style={{
                              display: 'block',
                              transform: `rotate(${a.r})`,
                              transition: 'transform .2s ease-out',
                            }}
                          >
                            <Icon name="down" />
                          </span>
                        </button>
                        {a.on ? (
                          <div className="hp-a">
                            <ol>
                              {a.s.map((s, i) => (
                                <li key={i}>
                                  <span>{s.x}</span>
                                </li>
                              ))}
                            </ol>
                            {a.link ? (
                              <button
                                type="button"
                                onClick={a.open}
                                style={{
                                  ...ui.pill,
                                  marginTop: '20px',
                                  background: '#fff',
                                  color: '#000',
                                }}
                              >
                                {a.link}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </section>
                ))}
                {none ? (
                  <div role="status">
                    <p
                      style={{
                        margin: '0',
                        fontSize: '28px',
                        fontWeight: '600',
                        letterSpacing: '-.022em',
                      }}
                    >
                      Nothing on “{q}”
                    </p>
                    <p
                      style={{
                        margin: '10px 0 0',
                        fontSize: '18px',
                        lineHeight: '1.5',
                        color: '#D0D0D0',
                      }}
                    >
                      Try another word, or write to us and a person will answer.
                    </p>
                  </div>
                ) : null}
              </div>
              <div className="hp-f" data-ask="1">
                {writing ? (
                  <form
                    onSubmit={send}
                    noValidate
                    style={{
                      borderRadius: '28px',
                      background: '#151515',
                      padding: '26px 24px 24px',
                    }}
                  >
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '26px',
                        lineHeight: '1.15',
                        fontWeight: '600',
                        letterSpacing: '-.022em',
                      }}
                    >
                      Write to us
                    </h2>
                    <label
                      htmlFor="hpc"
                      style={{
                        display: 'block',
                        marginTop: '20px',
                        fontSize: '15px',
                        fontWeight: '600',
                      }}
                    >
                      What it’s about
                    </label>
                    <select id="hpc" className="hp-n" value={cat ?? ''} onChange={setCat}>
                      {cats.map((c, i) => (
                        <option key={i} value={c.n}>
                          {c.n}
                        </option>
                      ))}
                    </select>
                    {hasOrders ? (
                      <div>
                        <label
                          htmlFor="hpo"
                          style={{
                            display: 'block',
                            marginTop: '16px',
                            fontSize: '15px',
                            fontWeight: '600',
                          }}
                        >
                          Which night
                        </label>
                        <select id="hpo" className="hp-n" value={ord ?? ''} onChange={setOrd}>
                          {ords.map((o, i) => (
                            <option key={i} value={o.v}>
                              {o.n}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}
                    <label
                      htmlFor="hpt"
                      style={{
                        display: 'block',
                        marginTop: '16px',
                        fontSize: '15px',
                        fontWeight: '600',
                      }}
                    >
                      What happened
                    </label>
                    <textarea
                      id="hpt"
                      className="hp-n"
                      value={text ?? ''}
                      onChange={setText}
                      placeholder="Tell us in a line or two"
                    />
                    <p
                      role="alert"
                      style={{ margin: '8px 0 0', fontSize: '15px', color: '#FF6B3F' }}
                    >
                      {msg}
                    </p>
                    <button
                      type="submit"
                      style={{
                        ...ui.cta,
                        height: '58px',
                        justifyContent: 'center',
                        marginTop: '10px',
                        fontSize: '18px',
                        fontWeight: '600',
                      }}
                    >
                      Send
                    </button>
                  </form>
                ) : null}
                {reading ? (
                  <section
                    style={{
                      borderRadius: '28px',
                      background: '#151515',
                      padding: '16px 20px 20px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginLeft: '-8px',
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Back to your requests"
                        onClick={leave}
                        style={{ ...ui.round, background: 'transparent' }}
                      >
                        <Icon name="back" />
                      </button>
                      <h2
                        style={{
                          margin: '0',
                          fontSize: '18px',
                          lineHeight: '1.25',
                          fontWeight: '600',
                        }}
                      >
                        {th.t}
                      </h2>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px',
                        marginTop: '16px',
                      }}
                    >
                      {th.m.map((m, i) => (
                        <div
                          key={i}
                          style={{ display: 'flex', flexDirection: 'column', alignItems: m.side }}
                        >
                          <div
                            style={{
                              maxWidth: '88%',
                              boxSizing: 'border-box',
                              padding: '12px 16px',
                              borderRadius: '20px',
                              background: m.bg,
                              color: m.c,
                              fontSize: '16px',
                              lineHeight: '1.45',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {m.x}
                          </div>
                          <div style={{ margin: '5px 8px 0', fontSize: '13px', color: '#B8B8B8' }}>
                            {m.by}
                          </div>
                        </div>
                      ))}
                    </div>
                    {th.open ? (
                      <form
                        onSubmit={reply}
                        style={{ display: 'flex', gap: '8px', marginTop: '18px' }}
                      >
                        <label htmlFor="hpr" style={ui.sr}>
                          Reply
                        </label>
                        <input
                          id="hpr"
                          className="hp-n"
                          type="text"
                          autoComplete="off"
                          value={draft ?? ''}
                          onChange={setDraft}
                          placeholder="Reply"
                          style={{ margin: '0', borderRadius: '27px' }}
                        />
                        <button
                          type="submit"
                          aria-label="Send reply"
                          style={{
                            ...ui.round,
                            width: '54px',
                            height: '54px',
                            borderRadius: '27px',
                            background: '#FF6B3F',
                            color: '#fff',
                            boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          }}
                        >
                          <Icon name="send" />
                        </button>
                      </form>
                    ) : null}
                  </section>
                ) : null}
                {listing ? (
                  <section style={{ marginTop: '32px' }}>
                    <h2
                      style={{
                        margin: '0 0 8px',
                        fontSize: '21px',
                        fontWeight: '600',
                        letterSpacing: '-.015em',
                      }}
                    >
                      Your requests
                    </h2>
                    {reqs.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={r.go}
                        style={{
                          ...ui.bare,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          width: '100%',
                          minHeight: '70px',
                          borderTop: '1px solid rgba(255,255,255,.2)',
                        }}
                      >
                        <span style={{ flex: '1', minWidth: '0' }}>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '17px',
                              lineHeight: '1.3',
                              fontWeight: '600',
                            }}
                          >
                            {r.t}
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '15px',
                              color: r.c,
                              marginTop: '3px',
                            }}
                          >
                            {r.s}
                          </span>
                        </span>
                        <Icon name="next" />
                      </button>
                    ))}
                  </section>
                ) : null}
              </div>
            </div>
          </main>
          <div style={{ marginTop: '96px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
