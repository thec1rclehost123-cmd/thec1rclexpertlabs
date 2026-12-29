import { default as Svg, Path } from 'react-native-svg';

import { Screen } from '@/screens/Screen';
import {
  Box,
  Field,
  Grid,
  Icon,
  Img,
  Page,
  Scroll,
  Shade,
  T,
  Tap,
  safeBottom,
  safeTop,
} from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 52 Help centre */
export class Help extends Screen {
  override state = {
    stack: null,
    q: '',
    helpful: '',
    tab: 'open',
    draft: '',
    extra: {},
    sheet: null,
    rated: {},
  };
  cur() {
    const p: Sample = this.props;
    return (
      this.state.stack ||
      (p.view
        ? [
            {
              v: 'home',
            },
            {
              v: p.view,
              a: p.art || '',
              r: p.req || '',
            },
          ]
        : [
            {
              v: 'home',
            },
          ])
    );
  }
  go(x: Sample) {
    this.setState({
      stack: this.cur().concat(x),
      helpful: '',
      sheet: false,
      draft: '',
    });
  }
  add(r: Sample, m: Sample) {
    const e: Sample = this.state.extra;
    this.setState({
      extra: {
        ...e,
        [r]: (e[r] || []).concat(m),
      },
      sheet: false,
    });
  }
  renderVals() {
    const s: Sample = this.state;
    const p: Sample = this.props;
    const st = this.cur();
    const top: Sample = st[st.length - 1];
    const CATS = [
      {
        k: 'entry',
        n: 'Tickets and entry',
        d: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2m0 2v2m0 2v2',
      },
      {
        k: 'guest',
        n: 'Guestlists',
        d: 'M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 11l2 2 4-4',
      },
      {
        k: 'pay',
        n: 'Payments',
        d: 'M3 6h18v12H3zM3 10h18M7 15h4',
      },
      {
        k: 'send',
        n: 'Sending passes',
        d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 12h8M13 9l3 3-3 3',
      },
      {
        k: 'refund',
        n: 'Refunds',
        d: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3',
      },
      {
        k: 'acct',
        n: 'Your account',
        d: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-4.5 4-6 8-6s7 1.5 8 6',
      },
    ];
    const ARTS = [
      {
        k: 'qr',
        c: 'entry',
        t: 'Getting in with your QR code',
        s: [
          'Open Tickets and tap your event.',
          'Tap Show QR code. If you have more than one pass, use the arrows on either side to switch between them.',
          'Turn your screen brightness up and hold the code flat for the scanner.',
        ],
        n: [
          'Your QR code works without signal, so it opens even in a basement with no network.',
          'Add your pass to Wallet before you leave home and it opens in one tap at the door.',
        ],
      },
      {
        k: 'noscan',
        c: 'entry',
        t: 'My QR code won’t scan',
        s: [
          'Turn your screen brightness all the way up and wipe the screen.',
          'Check you’re showing the pass for the right night and the right person.',
          'Still not working? Show the door team your order number. It’s under Order and invoice on your order.',
        ],
        n: [],
      },
      {
        k: 'where',
        c: 'entry',
        t: 'Where are my tickets?',
        s: [
          'All your passes are in the Tickets tab, under Upcoming.',
          'Once a night is over, it moves to Past.',
          'Your receipt also goes to your email when you pay.',
        ],
        n: [],
      },
      {
        k: 'guest',
        c: 'guest',
        t: 'How guestlist approval works',
        s: [
          'When you ask for a guestlist spot, the host checks every name and Instagram on your request.',
          'Until they decide, your request shows as Pending approval in Tickets.',
          'We let you know as soon as you’re approved or turned down.',
        ],
        n: [],
      },
      {
        k: 'paid',
        c: 'pay',
        t: 'Money left my account but I have no ticket',
        s: [
          'Check Orders and invoices in Settings. If the order says Payment failed, nothing was charged on our side.',
          'Sometimes a bank holds the money for a while. It goes back to your account within [X working days].',
          'Still missing after that? Chat with us and attach the order.',
        ],
        n: [],
      },
      {
        k: 'send',
        c: 'send',
        t: 'Send a pass to a friend',
        s: [
          'Open your order and tap Send a pass to a friend.',
          'Pick a friend on THE C1RCLE, or send them a link.',
          'Once they claim it, the pass and its QR code move to their phone.',
        ],
        n: [],
      },
      {
        k: 'takeback',
        c: 'send',
        t: 'Take back a pass you sent',
        s: [
          'You can take a pass back until your friend claims it.',
          'Open your order and tap Take back, just under Send a pass to a friend.',
          'Once it’s claimed, ask your friend to send it back to you.',
        ],
        n: [],
      },
      {
        k: 'refund',
        c: 'refund',
        t: 'How refunds work',
        s: [
          'Open your order and tap Ask for a refund. Our team checks it against that night’s refund rule and replies here.',
          'If it’s approved, you get the ticket price back. The booking fee and its GST aren’t refunded.',
          'If the host cancels the event, you get everything back, fee included.',
          'Your pass keeps working until a refund is approved.',
        ],
        n: [],
      },
      {
        k: 'phone',
        c: 'acct',
        t: 'Change your phone number',
        s: [
          'Go to Settings, then Phone.',
          'We send a code to your old number first, then to your new one.',
          'Lost your old phone? You can confirm with your email instead.',
        ],
        n: [],
      },
    ];
    const cn = (k: Sample) => CATS.find((c) => c.k === k)?.n || '';
    const art = (a: Sample) => ({
      t: a.t,
      cn: cn(a.c),
      go: () =>
        this.go({
          v: 'article',
          a: a.k,
        }),
    });
    const ORD = [
      {
        k: 'lamp',
        img: 'img/poster-red-lamp.jpg',
        pos: '50% 0%',
        n: 'Red Lamp',
        s: 'Sat, 19 Dec · 2 General entry · Paid',
      },
      {
        k: 'lampf',
        img: 'img/poster-red-lamp.jpg',
        pos: '50% 0%',
        n: 'Red Lamp',
        s: 'Sat, 19 Dec · Payment failed',
      },
      {
        k: 'gold',
        img: 'img/poster-gold-rush.jpg',
        pos: '50% 40%',
        n: 'Gold Rush',
        s: 'Sun, 20 Dec · Guestlist for 2',
      },
      {
        k: 'disco',
        img: 'img/poster-disco-inferno.jpg',
        pos: '50% 12%',
        n: 'Disco Inferno',
        s: 'Thu, 31 Dec · 4 General entry · Paid',
      },
    ];
    const od = (k: Sample) => ORD.find((o) => o.k === k);
    const TH: Sample = {
      pay: {
        t: 'Money left my account for Red Lamp',
        open: true,
        when: 'We replied · 2h ago',
        m: [
          {
            me: 1,
            x: 'I paid ₹1,904 for Red Lamp but there are no tickets in my app.',
            time: '9:52 PM',
          },
          {
            me: 1,
            order: 'lampf',
            time: '9:52 PM',
          },
          {
            x: 'Hi Aayush, I’ve checked this order. The payment didn’t go through on our side, so nothing was charged.',
            time: '10:04 PM',
          },
          {
            x: 'If your bank still shows ₹1,904, it goes back within [X working days]. Could you send a screenshot of the bank entry so I can check?',
            time: '10:04 PM',
          },
        ],
      },
      refund: {
        t: 'Refund for Midnight Club',
        open: false,
        when: 'Closed · 9 Dec',
        m: [
          {
            me: 1,
            x: 'Midnight Club got cancelled. When do I get my money back?',
            time: '6 Dec, 1:15 PM',
          },
          {
            x: 'Sorry about the night, Aayush. Your refund of ₹699 is on its way and reaches your account by Wed, 9 Dec.',
            time: '6 Dec, 1:40 PM',
          },
          {
            me: 1,
            x: 'Got it, thank you!',
            time: '6 Dec, 1:42 PM',
          },
        ],
      },
      phone: {
        t: 'The code isn’t reaching my new number',
        open: false,
        when: 'Closed · 2 Dec',
        m: [
          {
            me: 1,
            x: 'I’m changing my phone number but the code never arrives.',
            time: '2 Dec, 7:05 PM',
          },
          {
            x: 'I’ve sent it again. On some networks it can take a minute to arrive.',
            time: '2 Dec, 7:11 PM',
          },
          {
            me: 1,
            x: 'It came through now, thanks.',
            time: '2 Dec, 7:12 PM',
          },
        ],
      },
      new: {
        t: 'New request',
        open: true,
        m: [
          {
            x: 'Hi Aayush, what can we help with? If it’s about a booking, tap + to attach the order.',
            time: 'Now',
          },
        ],
      },
    };
    const v = top.v;
    const q = s.q.trim().toLowerCase();
    const home = v === 'home';
    const res = q ? ARTS.filter((a) => (a.t + ' ' + cn(a.c)).toLowerCase().includes(q)) : [];
    const a: Sample = ARTS.find((x) => x.k === top.a) || ARTS[0];
    const rk = TH[top.r] ? top.r : 'new';
    const th = TH[rk];
    const all = th.m.concat(s.extra[rk] || []);
    const sheetOn = v === 'chat' && th.open && (s.sheet === null ? !!p.sheet : s.sheet);
    const r = s.rated[rk] || 0;
    const msgs = all.map((m: Sample) => {
      const o = m.order ? od(m.order) : null;
      return {
        hasText: !!m.x,
        x: m.x || '',
        side: m.me ? 'flex-end' : 'flex-start',
        bg: m.me ? '#FFFFFF' : '#1F1F1F',
        fg: m.me ? '#000' : '#fff',
        rad: m.me ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
        meta: m.me ? m.time : 'THE C1RCLE support · ' + m.time,
        isOrder: !!o,
        oImg: o ? o.img : '',
        oPos: o ? o.pos : '',
        oN: o ? o.n : '',
        oS: o ? o.s : '',
        isShot: !!m.shot,
      };
    });
    const reqKeys = Object.keys(TH).filter((k) => k !== 'new' && TH[k].open === (s.tab === 'open'));
    return {
      vPage: v !== 'chat',
      vHome: home,
      vTopic: v === 'topic',
      vArticle: v === 'article',
      vReqs: v === 'reqs',
      vChat: v === 'chat',
      atRoot: home && st.length === 1,
      notRoot: !(home && st.length === 1),
      back: () =>
        this.setState({
          stack:
            st.length > 1
              ? st.slice(0, -1)
              : [
                  {
                    v: 'home',
                  },
                ],
          helpful: '',
          sheet: false,
          draft: '',
        }),
      head: v === 'reqs' ? 'Your requests' : 'Help centre',
      padB: v === 'reqs' ? '130px' : '44px',
      q: s.q,
      type: (text: Sample) =>
        this.setState({
          q: text,
        }),
      noQ: !q,
      hasQ: !!q,
      found: res.length > 0,
      none: !!q && !res.length,
      results: res.map(art),
      cats: CATS.map((c) => ({
        n: c.n,
        d: c.d,
        go: () =>
          this.go({
            v: 'topic',
            a: c.k,
          }),
      })),
      popular: ['qr', 'paid', 'refund', 'send'].map((k) => art(ARTS.find((x) => x.k === k))),
      catN: cn(top.a),
      inCat: ARTS.filter((x) => x.c === top.a).map(art),
      artC: cn(a.c),
      artT: a.t,
      steps: a.s.map((x: Sample, i: Sample) => ({
        n: i + 1,
        x,
      })),
      notes: a.n.map((x: Sample) => ({
        x,
      })),
      askHelp: !s.helpful,
      saidHelp: !!s.helpful,
      thanks:
        s.helpful === 'yes'
          ? 'Thanks for telling us.'
          : 'Thanks. Chat with us below and we’ll help.',
      yes: () =>
        this.setState({
          helpful: 'yes',
        }),
      no: () =>
        this.setState({
          helpful: 'no',
        }),
      toReqs: () =>
        this.go({
          v: 'reqs',
        }),
      toNew: () =>
        this.go({
          v: 'chat',
          r: 'new',
        }),
      openN: '1 open',
      tabs: [
        ['open', 'Open'],
        ['done', 'Resolved'],
      ].map(([k, n]) => ({
        n,
        on: s.tab === k ? 'true' : 'false',
        bg: s.tab === k ? '#fff' : 'rgba(255,255,255,.12)',
        c: s.tab === k ? '#000' : '#fff',
        go: () =>
          this.setState({
            tab: k,
          }),
      })),
      reqs: reqKeys.map((k) => ({
        t: TH[k].t,
        s: TH[k].when,
        c: TH[k].open ? '#FF6A33' : '#B0B0B0',
        go: () =>
          this.go({
            v: 'chat',
            r: k,
          }),
      })),
      chatT: th.t,
      msgs,
      isOpen: th.open,
      isClosed: !th.open,
      chatB: th.open ? '86px' : r ? '140px' : '160px',
      draft: s.draft,
      typeMsg: (text: Sample) =>
        this.setState({
          draft: text,
        }),
      send: (e: Sample) => {
        if (e?.preventDefault) e.preventDefault();
        const t = s.draft.trim();
        if (!t) return;
        const ex: Sample = s.extra;
        this.setState({
          draft: '',
          extra: {
            ...ex,
            [rk]: (ex[rk] || []).concat({
              me: 1,
              x: t,
              time: 'Now',
            }),
          },
        });
      },
      sheetOn,
      openSheet: () =>
        this.setState({
          sheet: true,
        }),
      shutSheet: () =>
        this.setState({
          sheet: false,
        }),
      addShot: () =>
        this.add(rk, {
          me: 1,
          shot: 1,
          time: 'Now',
        }),
      orders: ORD.map((o) => ({
        ...o,
        go: () =>
          this.add(rk, {
            me: 1,
            order: o.k,
            time: 'Now',
          }),
      })),
      toRate: !r,
      didRate: !!r,
      rateNote: 'Thanks for rating us.',
      stars: [1, 2, 3, 4, 5].map((n) => ({
        l: 'Rate ' + n + ' out of 5',
        fill: n <= r ? '#FF4400' : 'none',
        stroke: n <= r ? '#FF4400' : '#fff',
        go: () =>
          this.setState({
            rated: {
              ...s.rated,
              [rk]: n,
            },
          }),
      })),
    };
  }
  override render() {
    const {
      addShot,
      artC,
      artT,
      askHelp,
      atRoot,
      back,
      catN,
      cats,
      chatB,
      chatT,
      didRate,
      draft,
      found,
      hasQ,
      head,
      inCat,
      isClosed,
      isOpen,
      msgs,
      no,
      noQ,
      none,
      notRoot,
      notes,
      openN,
      openSheet,
      orders,
      padB,
      popular,
      q,
      rateNote,
      reqs,
      results,
      saidHelp,
      send,
      sheetOn,
      shutSheet,
      stars,
      steps,
      tabs,
      thanks,
      toNew,
      toRate,
      toReqs,
      type,
      typeMsg,
      vArticle,
      vChat,
      vHome,
      vPage,
      vReqs,
      vTopic,
      yes,
    } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        {vPage ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
            }}
            inside={{
              paddingBottom: padB,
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
              {atRoot ? (
                <Tap
                  label="Back to settings"
                  to="Settings"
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
              {notRoot ? (
                <Tap
                  label="Back"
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
                {head}
              </T>
              <Box
                quiet
                style={{
                  width: 44,
                }}
              />
            </Box>
            {vHome ? (
              <Box
                style={{
                  paddingTop: 20,
                  paddingHorizontal: 16,
                }}
              >
                <Box
                  style={{
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: 'rgba(255,255,255,.14)',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    gap: 10,
                    flexDirection: 'row',
                    boxSizing: 'content-box',
                  }}
                >
                  <Icon name="search" size={20} color="#C8C8C8" weight={2} />
                  <Field
                    label="Search help"
                    placeholderColor="#A8A8A8"
                    inputMode="search"
                    placeholder="Search help"
                    value={q}
                    onChange={type}
                    style={{
                      flex: 1,
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                    }}
                  />
                </Box>
                {noQ ? (
                  <>
                    <T
                      heading
                      style={{
                        marginTop: 28,
                        marginBottom: 12,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      Topics
                    </T>
                    <Grid cols={2} gap={10}>
                      {cats.map((c: Sample, i: Sample) => (
                        <Tap
                          key={i}
                          onPress={c.go}
                          style={{
                            minHeight: 64,
                            borderRadius: 18,
                            backgroundColor: '#1A1A1A',
                            alignItems: 'center',
                            gap: 12,
                            paddingVertical: 10,
                            paddingHorizontal: 14,
                            flexDirection: 'row',
                          }}
                        >
                          <Svg
                            width={22}
                            height={22}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            color="#FF6A33"
                          >
                            <Path d={c.d} />
                          </Svg>
                          <T
                            style={{
                              color: '#fff',
                              textAlign: 'left',
                              fontSize: 16,
                              fontWeight: '500',
                              lineHeight: 19.2,
                              flexShrink: 1,
                            }}
                          >
                            {c.n}
                          </T>
                        </Tap>
                      ))}
                    </Grid>
                    <T
                      heading
                      style={{
                        marginTop: 32,
                        marginBottom: 2,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      Popular
                    </T>
                    <Box>
                      {popular.map((a: Sample, i: Sample) => (
                        <Box key={i}>
                          <Tap
                            onPress={a.go}
                            style={{
                              width: '100%',
                              minHeight: 60,
                              paddingVertical: 8,
                              alignItems: 'center',
                              gap: 14,
                              borderBottomWidth: 1,
                              borderBottomColor: 'rgba(255,255,255,.12)',
                              flexDirection: 'row',
                            }}
                          >
                            <T
                              style={{
                                flex: 1,
                                color: '#fff',
                                textAlign: 'left',
                                fontSize: 17,
                                fontWeight: '500',
                                lineHeight: 22.1,
                              }}
                            >
                              {a.t}
                            </T>
                            <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                          </Tap>
                        </Box>
                      ))}
                    </Box>
                    <T
                      heading
                      style={{
                        marginTop: 32,
                        marginBottom: 2,
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 25.3,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      Still stuck?
                    </T>
                    <Tap
                      onPress={toReqs}
                      style={{
                        width: '100%',
                        minHeight: 60,
                        paddingVertical: 8,
                        alignItems: 'center',
                        gap: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: 'rgba(255,255,255,.12)',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="message" size={22} />
                      <T
                        style={{
                          flex: 1,
                          color: '#fff',
                          textAlign: 'left',
                          fontSize: 17,
                          fontWeight: '500',
                        }}
                      >
                        Your requests
                      </T>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#B0B0B0',
                          textAlign: 'left',
                          fontSize: 15,
                        }}
                      >
                        {openN}
                      </T>
                      <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                    </Tap>
                    <Tap
                      onPress={toNew}
                      style={{
                        width: '100%',
                        minHeight: 60,
                        paddingVertical: 8,
                        alignItems: 'center',
                        gap: 14,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="chat" size={22} />
                      <T
                        style={{
                          flex: 1,
                          color: '#fff',
                          textAlign: 'left',
                          fontSize: 17,
                          fontWeight: '500',
                        }}
                      >
                        Chat with us
                      </T>
                      <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                    </Tap>
                  </>
                ) : null}
                {hasQ ? (
                  <Box live>
                    {found ? (
                      <Box
                        style={{
                          marginTop: 14,
                        }}
                      >
                        {results.map((a: Sample, i: Sample) => (
                          <Box key={i}>
                            <Tap
                              onPress={a.go}
                              style={{
                                width: '100%',
                                minHeight: 68,
                                paddingVertical: 10,
                                alignItems: 'center',
                                gap: 14,
                                borderBottomWidth: 1,
                                borderBottomColor: 'rgba(255,255,255,.12)',
                                flexDirection: 'row',
                              }}
                            >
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
                                    fontWeight: '500',
                                    lineHeight: 22.1,
                                  }}
                                >
                                  {a.t}
                                </T>
                                <T
                                  style={{
                                    marginTop: 3,
                                    color: '#B0B0B0',
                                    textAlign: 'left',
                                    fontSize: 14,
                                  }}
                                >
                                  {a.cn}
                                </T>
                              </Box>
                              <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                            </Tap>
                          </Box>
                        ))}
                      </Box>
                    ) : null}
                    {none ? (
                      <Box>
                        <EmptyState
                          kind="slip"
                          head={`No articles for “${q}”`}
                          text="Try a different word, or chat with us."
                          pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
                          cta="Chat with us"
                          go={toNew}
                        />
                      </Box>
                    ) : null}
                  </Box>
                ) : null}
              </Box>
            ) : null}
            {vTopic ? (
              <Box
                style={{
                  paddingTop: 22,
                  paddingHorizontal: 16,
                }}
              >
                <T
                  heading
                  style={{
                    marginBottom: 6,
                    color: '#fff',
                    fontSize: 30,
                    lineHeight: 33,
                    fontWeight: '600',
                    letterSpacing: -0.42,
                  }}
                >
                  {catN}
                </T>
                <Box>
                  {inCat.map((a: Sample, i: Sample) => (
                    <Box key={i}>
                      <Tap
                        onPress={a.go}
                        style={{
                          width: '100%',
                          minHeight: 60,
                          paddingVertical: 8,
                          alignItems: 'center',
                          gap: 14,
                          borderBottomWidth: 1,
                          borderBottomColor: 'rgba(255,255,255,.12)',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            flex: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 17,
                            fontWeight: '500',
                            lineHeight: 22.1,
                          }}
                        >
                          {a.t}
                        </T>
                        <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                      </Tap>
                    </Box>
                  ))}
                </Box>
              </Box>
            ) : null}
            {vArticle ? (
              <Box
                style={{
                  paddingTop: 22,
                  paddingHorizontal: 16,
                }}
              >
                <T
                  style={{
                    color: '#FF6A33',
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  {artC}
                </T>
                <T
                  heading
                  style={{
                    marginTop: 6,
                    color: '#fff',
                    fontSize: 30,
                    lineHeight: 33,
                    fontWeight: '600',
                    letterSpacing: -0.42,
                  }}
                >
                  {artT}
                </T>
                <Box
                  style={{
                    marginTop: 22,
                    gap: 16,
                  }}
                >
                  {steps.map((s: Sample, i: Sample) => (
                    <Box
                      key={i}
                      style={{
                        gap: 14,
                        alignItems: 'flex-start',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        quiet
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: '#1F1F1F',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 15,
                            fontWeight: '600',
                          }}
                        >
                          {s.n}
                        </T>
                      </Box>
                      <T
                        style={{
                          flex: 1,
                          paddingTop: 3,
                          boxSizing: 'content-box',
                          color: '#fff',
                          fontSize: 17,
                          lineHeight: 24.7,
                        }}
                      >
                        {s.x}
                      </T>
                    </Box>
                  ))}
                </Box>
                {notes.map((x: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      marginTop: 18,
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                      borderRadius: 16,
                      backgroundColor: '#141414',
                    }}
                  >
                    <T
                      style={{
                        color: '#D8D8D8',
                        fontSize: 16,
                        lineHeight: 23.2,
                      }}
                    >
                      {x.x}
                    </T>
                  </Box>
                ))}
                <Box
                  live
                  style={{
                    marginTop: 30,
                    paddingTop: 22,
                    borderTopWidth: 1,
                    borderTopColor: 'rgba(255,255,255,.12)',
                  }}
                >
                  {askHelp ? (
                    <Box
                      style={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 17,
                          fontWeight: '500',
                        }}
                      >
                        Was this helpful?
                      </T>
                      <Box
                        style={{
                          gap: 8,
                          flexDirection: 'row',
                          flexShrink: 1,
                        }}
                      >
                        <Tap
                          onPress={yes}
                          style={{
                            height: 44,
                            paddingHorizontal: 20,
                            borderRadius: 22,
                            backgroundColor: 'rgba(255,255,255,.14)',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            Yes
                          </T>
                        </Tap>
                        <Tap
                          onPress={no}
                          style={{
                            height: 44,
                            paddingHorizontal: 20,
                            borderRadius: 22,
                            backgroundColor: 'rgba(255,255,255,.14)',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            No
                          </T>
                        </Tap>
                      </Box>
                    </Box>
                  ) : null}
                  {saidHelp ? (
                    <Box
                      style={{
                        minHeight: 44,
                        alignItems: 'center',
                        animation: 'fade2 .3s ease-out',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 17,
                          fontWeight: '500',
                          flexShrink: 1,
                        }}
                      >
                        {thanks}
                      </T>
                    </Box>
                  ) : null}
                </Box>
                <Box
                  style={{
                    marginTop: 22,
                    padding: 20,
                    borderRadius: 22,
                    backgroundColor: '#1A1A1A',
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
                    Still need help?
                  </T>
                  <T
                    style={{
                      marginTop: 6,
                      marginBottom: 16,
                      color: '#C8C8C8',
                      fontSize: 16,
                      lineHeight: 23.2,
                    }}
                  >
                    Chat with us. Attach your order so we can see what happened.
                  </T>
                  <Tap
                    onPress={toNew}
                    style={{
                      width: '100%',
                      height: 52,
                      borderRadius: 26,
                      backgroundColor: '#fff',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        fontSize: 17,
                        fontWeight: '600',
                      }}
                    >
                      Chat with us
                    </T>
                  </Tap>
                </Box>
              </Box>
            ) : null}
            {vReqs ? (
              <>
                <Box
                  role="tablist"
                  style={{
                    gap: 8,
                    paddingTop: 20,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                  }}
                >
                  {tabs.map((c: Sample, i: Sample) => (
                    <Tap
                      key={i}
                      onPress={c.go}
                      on={c.on}
                      role="tab"
                      style={{
                        height: 44,
                        paddingHorizontal: 18,
                        borderRadius: 22,
                        background: c.bg,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <T
                        style={{
                          color: c.c,
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        {c.n}
                      </T>
                    </Tap>
                  ))}
                </Box>
                <Box
                  style={{
                    marginTop: 10,
                    paddingHorizontal: 16,
                  }}
                >
                  {reqs.map((r: Sample, i: Sample) => (
                    <Box key={i}>
                      <Tap
                        onPress={r.go}
                        style={{
                          width: '100%',
                          minHeight: 76,
                          paddingVertical: 12,
                          alignItems: 'center',
                          gap: 14,
                          borderBottomWidth: 1,
                          borderBottomColor: 'rgba(255,255,255,.12)',
                          flexDirection: 'row',
                        }}
                      >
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
                              fontWeight: '500',
                              lineHeight: 22.1,
                            }}
                          >
                            {r.t}
                          </T>
                          <T
                            style={{
                              marginTop: 4,
                              color: r.c,
                              textAlign: 'left',
                              fontSize: 14,
                            }}
                          >
                            {r.s}
                          </T>
                        </Box>
                        <Icon name="forward" size={18} color="#8C8C8C" weight={2} />
                      </Tap>
                    </Box>
                  ))}
                </Box>
              </>
            ) : null}
          </Scroll>
        ) : null}
        {vReqs ? (
          <Box
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingTop: 30,
              paddingHorizontal: 16,
              paddingBottom: safeBottom(34),
              background: 'linear-gradient(180deg,rgba(0,0,0,0),#000 40%)',
              pointerEvents: 'box-none',
            }}
          >
            <Tap
              onPress={toNew}
              style={{
                pointerEvents: 'auto',
                width: '100%',
                height: 60,
                borderRadius: 30,
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: '600',
                }}
              >
                New request
              </T>
            </Tap>
          </Box>
        ) : null}
        {vChat ? (
          <>
            <Box
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                zIndex: 2,
                paddingTop: safeTop(54),
                paddingHorizontal: 16,
                paddingBottom: 12,
                alignItems: 'center',
                gap: 12,
                backgroundColor: '#000',
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,.1)',
                flexDirection: 'row',
              }}
            >
              <Tap
                label="Back"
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
              <Box
                style={{
                  flex: 1,
                }}
              >
                <T
                  heading
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    color: '#fff',
                    textAlign: 'center',
                    fontSize: 17,
                    fontWeight: '600',
                  }}
                >
                  {chatT}
                </T>
                <T
                  style={{
                    marginTop: 2,
                    color: '#B0B0B0',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  THE C1RCLE support
                </T>
              </Box>
              <Box
                quiet
                style={{
                  width: 44,
                }}
              />
            </Box>
            <Scroll
              startAtEnd
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 111,
                bottom: chatB,
              }}
              inside={{ flexGrow: 1, justifyContent: 'flex-end' }}
            >
              <Box
                label="Messages"
                role="log"
                style={{
                  paddingTop: 18,
                  paddingHorizontal: 16,
                  paddingBottom: 14,
                  gap: 12,
                  flexShrink: 1,
                }}
              >
                {msgs.map((m: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      alignItems: m.side,
                      gap: 4,
                      animation: 'rise3 .25s ease-out',
                    }}
                  >
                    {m.hasText ? (
                      <Box
                        style={{
                          maxWidth: 276,
                          paddingVertical: 11,
                          paddingHorizontal: 15,
                          borderRadius: m.rad,
                          background: m.bg,
                          boxSizing: 'content-box',
                        }}
                      >
                        <T
                          style={{
                            color: m.fg,
                            fontSize: 16,
                            lineHeight: 22.4,
                          }}
                        >
                          {m.x}
                        </T>
                      </Box>
                    ) : null}
                    {m.isOrder ? (
                      <Box
                        style={{
                          width: 250,
                          padding: 10,
                          borderRadius: 18,
                          backgroundColor: '#1A1A1A',
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,.12)',
                          alignItems: 'center',
                          gap: 12,
                          flexDirection: 'row',
                        }}
                      >
                        <Img
                          src={m.oImg}
                          at={m.oPos}
                          style={{
                            width: 44,
                            height: 58,
                            borderRadius: 9,
                          }}
                        />
                        <Box
                          style={{
                            flexShrink: 1,
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {m.oN}
                          </T>
                          <T
                            style={{
                              marginTop: 2,
                              color: '#B8B8B8',
                              fontSize: 13,
                              lineHeight: 17.6,
                            }}
                          >
                            {m.oS}
                          </T>
                        </Box>
                      </Box>
                    ) : null}
                    {m.isShot ? (
                      <Box
                        label="Payment screenshot"
                        role="img"
                        style={{
                          width: 150,
                          height: 200,
                          borderRadius: 18,
                          backgroundColor: '#262626',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                        }}
                      >
                        <Icon name="photo" size={28} color="#C8C8C8" weight={1.6} />
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 14,
                          }}
                        >
                          Screenshot
                        </T>
                      </Box>
                    ) : null}
                    <T
                      style={{
                        paddingHorizontal: 6,
                        color: '#A0A0A0',
                        fontSize: 12,
                      }}
                    >
                      {m.meta}
                    </T>
                  </Box>
                ))}
              </Box>
            </Scroll>
            {isOpen ? (
              <Box
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  paddingTop: 10,
                  paddingHorizontal: 12,
                  paddingBottom: 30,
                  backgroundColor: '#000',
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,.1)',
                  alignItems: 'center',
                  gap: 8,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  label="Attach an order or screenshot"
                  onPress={openSheet}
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
                  <Icon name="plus" size={22} weight={2} />
                </Tap>
                <Box
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,.12)',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    boxSizing: 'content-box',
                  }}
                >
                  <Field
                    label="Message"
                    placeholderColor="#A8A8A8"
                    placeholder="Message"
                    value={draft}
                    onChange={typeMsg}
                    style={{
                      flex: 1,
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: '400',
                    }}
                  />
                </Box>
                <Tap
                  label="Send"
                  onPress={send}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="up" size={22} weight={2.2} />
                </Tap>
              </Box>
            ) : null}
            {isClosed ? (
              <Box
                live
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  paddingTop: 16,
                  paddingHorizontal: 16,
                  paddingBottom: 32,
                  backgroundColor: '#000',
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,.1)',
                }}
              >
                <T
                  style={{
                    color: '#B0B0B0',
                    textAlign: 'center',
                    fontSize: 15,
                  }}
                >
                  This request is closed.
                </T>
                {toRate ? (
                  <>
                    <T
                      style={{
                        marginTop: 10,
                        marginBottom: 6,
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 18,
                        fontWeight: '600',
                      }}
                    >
                      How did we do?
                    </T>
                    <Box
                      label="Rate this chat"
                      style={{
                        justifyContent: 'center',
                        gap: 6,
                        flexDirection: 'row',
                      }}
                    >
                      {stars.map((s: Sample, i: Sample) => (
                        <Tap
                          key={i}
                          label={s.l}
                          onPress={s.go}
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="star" size={30} weight={1.6} />
                        </Tap>
                      ))}
                    </Box>
                  </>
                ) : null}
                {didRate ? (
                  <>
                    <Box
                      style={{
                        marginTop: 10,
                        animation: 'fade2 .3s ease-out',
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          textAlign: 'center',
                          fontSize: 18,
                          fontWeight: '600',
                        }}
                      >
                        {rateNote}
                      </T>
                    </Box>
                    <Box
                      quiet
                      style={{
                        justifyContent: 'center',
                        gap: 6,
                        marginTop: 8,
                        flexDirection: 'row',
                      }}
                    >
                      {stars.map((s: Sample, i: Sample) => (
                        <Icon
                          key={i}
                          name="star"
                          size={26}
                          color={s.stroke}
                          weight={1.6}
                          fill={s.fill}
                        />
                      ))}
                    </Box>
                  </>
                ) : null}
              </Box>
            ) : null}
          </>
        ) : null}
        {sheetOn ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
            }}
          >
            <Shade
              onPress={shutSheet}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0,0,0,.62)',
                animation: 'fade2 .25s ease-out',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Attach"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: safeBottom(34),
                animation: 'sheet2 .32s cubic-bezier(.2,.8,.2,1)',
              }}
            >
              <Box
                quiet
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.3)',
                  marginHorizontal: 'auto',
                  marginBottom: 16,
                }}
              />
              <T
                heading
                style={{
                  marginHorizontal: 4,
                  marginBottom: 8,
                  color: '#fff',
                  fontSize: 24,
                  lineHeight: 26.4,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                Attach
              </T>
              <Tap
                onPress={addShot}
                style={{
                  width: '100%',
                  minHeight: 64,
                  alignItems: 'center',
                  gap: 14,
                  paddingVertical: 8,
                  paddingHorizontal: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.12)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: '#262626',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="photo" size={22} />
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
                      fontSize: 17,
                      fontWeight: '500',
                    }}
                  >
                    Payment screenshot
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#B0B0B0',
                      textAlign: 'left',
                      fontSize: 14,
                    }}
                  >
                    From your photos, like a UPI or bank entry
                  </T>
                </Box>
              </Tap>
              <T
                heading
                style={{
                  marginTop: 18,
                  marginHorizontal: 4,
                  marginBottom: 4,
                  color: '#B0B0B0',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Your orders
              </T>
              {orders.map((o: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={o.go}
                  style={{
                    width: '100%',
                    minHeight: 72,
                    alignItems: 'center',
                    gap: 14,
                    paddingVertical: 7,
                    paddingHorizontal: 4,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src={o.img}
                    at={o.pos}
                    style={{
                      width: 44,
                      height: 58,
                      borderRadius: 9,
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
                        fontWeight: '500',
                      }}
                    >
                      {o.n}
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#B0B0B0',
                        textAlign: 'left',
                        fontSize: 14,
                      }}
                    >
                      {o.s}
                    </T>
                  </Box>
                </Tap>
              ))}
              <Tap
                onPress={shutSheet}
                style={{
                  width: '100%',
                  height: 52,
                  marginTop: 10,
                  borderRadius: 26,
                  backgroundColor: '#262626',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '600',
                  }}
                >
                  Close
                </T>
              </Tap>
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
