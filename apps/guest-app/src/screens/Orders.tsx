import { demo } from '@/data/demo';
import { Invoice } from '@/screens/Invoice';
import { RefundStatus } from '@/screens/RefundStatus';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Layer, Page, Scroll, T, Tap, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 48 Orders and invoices */
export class Orders extends Screen {
  override state = {
    f: 'all',
    open: null,
  };
  renderVals() {
    const s = this.state;
    const rs = (x: Sample) => '\u20B9' + x.toLocaleString('en-IN');
    const o = (
      k: Sample,
      n: Sample,
      date: Sample,
      venue: Sample,
      kind: Sample,
      qty: Sample,
      each: Sample,
      st: Sample,
      month: Sample,
      soon: Sample,
      font: Sample,
    ) => {
      const sub = qty * each;
      const fee = Math.round(sub * 0.059);
      const tot = sub + fee;
      const word = kind === 'VIP' ? 'VIP' : kind;
      return {
        k,
        n,
        when: date + ' \u00B7 ' + venue,
        what: qty + ' ' + (qty > 1 && kind !== 'VIP' ? word.replace('entry', 'entry') : word),
        st,
        month,
        soon,
        total: each ? rs(tot) : 'Free',
        order: {
          passes: Array(qty).fill(kind),
          lines: [
            {
              n: qty + ' ' + kind,
              p: rs(sub),
            },
            {
              n: 'Fees and GST',
              p: rs(fee),
            },
          ],
          total: rs(tot),
        },
        about: {
          title: n.toUpperCase(),
          font,
          when: date + ', 10 PM',
          venue,
          no: 'C1 ' + (4000 + n.length * 113) + ' ' + (10 + qty),
          paid: date.replace(/^\w+, /, '') + ' 2026',
        },
      };
    };
    const MN: Sample = {
      Jan: 'January',
      Feb: 'February',
      Mar: 'March',
      Apr: 'April',
      May: 'May',
      Jun: 'June',
      Jul: 'July',
      Aug: 'August',
      Sep: 'September',
      Oct: 'October',
      Nov: 'November',
      Dec: 'December',
    };
    const SIX = "font-family:'Six Caps';font-size:74px;line-height:.86";
    const L: Sample = [
      {
        ...o(
          'lamp',
          'Red Lamp',
          'Sat, 19 Dec',
          'The Basement',
          'General entry',
          2,
          899,
          'Paid',
          'December',
          true,
          SIX,
        ),
        paidOn: '14 Dec 2026, 9:41 PM',
        no: 'C1 4821 07',
      },
      {
        ...o(
          'lamp',
          'Red Lamp',
          'Sat, 19 Dec',
          'The Basement',
          'General entry',
          2,
          899,
          'Payment failed',
          'December',
          false,
          SIX,
        ),
        what: 'Nothing was taken',
        fail: true,
      },
      {
        ...o(
          'gold',
          'Gold Rush',
          'Sun, 20 Dec',
          'Kila Hall',
          'Guestlist',
          2,
          0,
          'Waiting for Kila Hall',
          'December',
          true,
          '',
        ),
        what: 'Guestlist for 2',
        wait: true,
      },
      {
        ...o(
          'disco',
          'Disco Inferno',
          'Thu, 31 Dec',
          'Glasshouse',
          'General entry',
          4,
          899,
          'Paid',
          'December',
          true,
          'font-family:Monoton;font-size:34px;line-height:1.05',
        ),
        paidOn: '10 Dec 2026, 11:02 PM',
      },
      {
        ...o(
          'mid',
          'Midnight Club',
          'Sat, 5 Dec',
          'District Club',
          'General entry',
          1,
          660,
          'Refunded on 9 Dec',
          'December',
          false,
          'font-size:34px;font-weight:700',
        ),
        refund: true,
      },
      {
        ...o(
          'blue',
          'Blue Hour',
          'Sat, 28 Nov',
          'Riverside Deck',
          'General entry',
          2,
          599,
          'Went',
          'November',
          false,
          "font-family:'Instrument Serif';font-style:italic;font-size:60px;line-height:.9;text-transform:none",
        ),
        paidOn: '21 Nov 2026, 8:15 PM',
      },
      {
        ...o(
          'after',
          'After Hours',
          'Sat, 14 Nov',
          'The Basement',
          'VIP',
          1,
          2499,
          'Went',
          'November',
          false,
          "font-family:'Rubik Glitch';font-size:40px;line-height:.95",
        ),
        paidOn: '9 Nov 2026, 6:40 PM',
      },
      {
        ...o(
          'neon',
          'Neon District',
          'Sat, 31 Oct',
          'District Club',
          'General entry',
          1,
          1999,
          'Went',
          'October',
          false,
          'font-size:34px;font-weight:700',
        ),
        paidOn: '24 Oct 2026, 10:12 PM',
      },
    ];
    L.forEach((r: Sample) => {
      const q: Sample = /\d+ \w{3}/.exec(r.when);
      r.month = MN[q[0].split(' ')[1]];
      if (r.paidOn)
        r.about = {
          ...r.about,
          paid: r.paidOn,
          no: r.no || r.about.no,
        };
    });
    L[4].total = '\u20B9699';
    L[4].order = {
      passes: ['General entry'],
      lines: [
        {
          n: '1 General entry',
          p: '\u20B9660',
        },
        {
          n: 'Fees and GST',
          p: '\u20B939',
        },
      ],
      total: '\u20B9699',
    };
    L[4].about = {
      ...L[4].about,
      paid: '2 Dec 2026, 7:30 PM',
      title: 'MIDNIGHT CLUB',
      d: ['Sat, 5 Dec', 'Sat, 5 Dec', 'Sun, 6 Dec', 'Wed, 9 Dec'],
      host: 'District Club',
    };
    const keep: Sample = {
      all: () => true,
      soon: (r: Sample) => r.soon,
      past: (r: Sample) => !r.soon && !r.fail,
      refunds: (r: Sample) => r.refund,
    }[s.f];
    const rows = L.map((r: Sample, i: Sample) => ({
      ...r,
      i,
    })).filter(keep);
    const col = (r: Sample) =>
      r.fail
        ? '#FF8A66'
        : r.wait
          ? '#FFC266'
          : r.refund
            ? '#7CE29A'
            : r.st === 'Paid'
              ? '#fff'
              : '#A8A8A8';
    const months = [...new Set(L.map((r: Sample) => r.month))]
      .sort((a, b) => Number(b === 'January') - Number(a === 'January'))
      .map((m) => ({
        n: m,
        rows: rows
          .filter((r: Sample) => r.month === m)
          .map((r: Sample) => ({
            ...r,
            ['is_' + r.k]: true,
            sc: col(r),
            dim: r.fail ? 'grayscale(1) brightness(.6)' : 'none',
            strike: r.fail || r.refund ? 'line-through' : 'none',
            lab: r.n + ', ' + r.when + ', ' + r.st + ', ' + r.total,
            go: () =>
              r.fail
                ? demo.go('PayFailed')
                : r.wait
                  ? (demo.curEv({
                      id: 'gold',
                      name: 'Gold Rush',
                      img: 'img/poster-gold-rush.jpg',
                      alt: 'A gold-lit club with a DJ on stage',
                      col: '#4A3304',
                      date: 'Sun, 20 Dec',
                      long: 'Sunday, 20 December',
                      time: '9 PM',
                      venue: 'Kila Hall',
                      area: 'Camp',
                      km: '4.1',
                      vh: '#VenueKila',
                      price: 0,
                      host: 'THE C1RCLE',
                      ttl: 'Gold\nRush',
                      tf: "font-family:'Gravitas One';font-size:96px;color:#FFE39A;line-height:.92",
                      dress: 'Gold, black or white.',
                      refund: 'Guestlist only, nothing to refund.',
                      about:
                        'Guestlist only, free before eleven.\n\nKila Hall goes gold for a night of hip-hop and R&B, with the big chandelier rings lit up over the floor.',
                    }),
                    demo.go('GuestlistSent'))
                  : this.setState({
                      open: r.i,
                    }),
          })),
      }))
      .filter((m) => m.rows.length);
    const pick: Sample = s.open === null ? L[0] : L[s.open];
    return {
      months,
      empty: !rows.length,
      chips: [
        ['all', 'All'],
        ['soon', 'Coming up'],
        ['past', 'Past'],
        ['refunds', 'Refunds'],
      ].map(([k, n]) => ({
        n,
        on: s.f === k,
        bg: s.f === k ? '#FF6B3F' : '#262626',
        c: s.f === k ? '#000' : '#fff',
        go: () =>
          this.setState({
            f: k,
          }),
      })),
      pick,
      inv: s.open !== null && !pick.refund,
      ref: s.open !== null && !!pick.refund,
      shut: () =>
        this.setState({
          open: null,
        }),
    };
  }
  override render() {
    const { chips, empty, inv, months, pick, ref, shut }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Scroll
          style={{
            position: 'absolute',
            inset: 0,
          }}
          inside={{
            paddingBottom: 40,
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
              Orders and invoices
            </T>
            <Box
              quiet
              style={{
                width: 44,
              }}
            />
          </Box>
          <Scroll
            across
            style={{
              marginBottom: -26,
            }}
            inside={{
              gap: 8,
              paddingTop: 20,
              paddingHorizontal: 16,
              paddingBottom: 26,
              flexDirection: 'row',
            }}
          >
            {chips.map((c: Sample, i: Sample) => (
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
          </Scroll>
          <Box
            style={{
              paddingHorizontal: 16,
            }}
          >
            {months.map((m: Sample, i: Sample) => (
              <Box key={i}>
                <T
                  heading
                  style={{
                    marginTop: 28,
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  {m.n}
                </T>
                <Box
                  style={{
                    marginTop: 6,
                  }}
                >
                  {m.rows.map((o: Sample, i: Sample) => (
                    <Box key={i}>
                      <Tap
                        label={o.lab}
                        onPress={o.go}
                        style={{
                          width: '100%',
                          paddingVertical: 12,
                          alignItems: 'center',
                          gap: 14,
                          borderBottomWidth: 1,
                          borderBottomColor: 'rgba(255,255,255,.1)',
                          flexDirection: 'row',
                        }}
                      >
                        {o.is_lamp ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
                            }}
                          >
                            <Img
                              src="img/poster-red-lamp.jpg"
                              at="50% 0"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 12.32,
                                transform: 'scaleY(1.12)',
                                color: '#FFE3DB',
                                textAlign: 'center',
                                fontFamily: 'SixCaps',
                                fontSize: 24.64,
                                lineHeight: 24.6,
                                textShadow: '0 0 6px rgba(255,60,60,.8)',
                              }}
                            >
                              RED LAMP
                            </T>
                          </Box>
                        ) : null}
                        {o.is_gold ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
                            }}
                          >
                            <Img
                              src="img/poster-gold-rush.jpg"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 22.4,
                                color: '#FFE39A',
                                textAlign: 'center',
                                fontFamily: 'GravitasOne',
                                fontSize: 14,
                                lineHeight: 12.9,
                              }}
                            >
                              Gold
                              {'\n'}
                              Rush
                            </T>
                          </Box>
                        ) : null}
                        {o.is_disco ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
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
                              }}
                            />
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 25.76,
                                color: '#FFC2EC',
                                textAlign: 'center',
                                fontFamily: 'Monoton',
                                fontSize: 8.4,
                                lineHeight: 8.8,
                              }}
                            >
                              DISCO
                              {'\n'}
                              INFERNO
                            </T>
                          </Box>
                        ) : null}
                        {o.is_mid ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
                            }}
                          >
                            <Img
                              src="img/poster-midnight-club-wide.jpg"
                              at="50% 0"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                          </Box>
                        ) : null}
                        {o.is_blue ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
                            }}
                          >
                            <Img
                              src="img/poster-blue-hour.jpg"
                              at="50% 70%"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 8.96,
                                color: '#E4F6FF',
                                textAlign: 'center',
                                fontFamily: 'InstrumentSerif',
                                fontStyle: 'italic',
                                fontSize: 22.4,
                                lineHeight: 17,
                              }}
                            >
                              Blue
                              {'\n'}
                              Hour
                            </T>
                          </Box>
                        ) : null}
                        {o.is_after ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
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
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 23.52,
                                color: '#FFD0A6',
                                textAlign: 'center',
                                fontFamily: 'RubikGlitch',
                                fontSize: 11.2,
                                lineHeight: 10.6,
                              }}
                            >
                              AFTER
                              {'\n'}
                              HOURS
                            </T>
                          </Box>
                        ) : null}
                        {o.is_neon ? (
                          <Box
                            measure
                            style={{
                              width: 56,
                              height: 74,
                              borderRadius: 11,
                              overflow: 'hidden',
                              backgroundColor: '#111',
                              filter: o.dim,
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
                          </Box>
                        ) : null}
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
                              fontWeight: '600',
                              letterSpacing: -0.1,
                            }}
                          >
                            {o.n}
                          </T>
                          <T
                            style={{
                              marginTop: 2,
                              color: '#B0B0B0',
                              textAlign: 'left',
                              fontSize: 15,
                            }}
                          >
                            {o.when}
                          </T>
                          <Box
                            style={{
                              alignItems: 'center',
                              gap: 7,
                              marginTop: 6,
                              flexDirection: 'row',
                            }}
                          >
                            <Box
                              quiet
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                background: o.sc,
                              }}
                            />
                            <T
                              style={{
                                color: o.sc,
                                textAlign: 'left',
                                fontSize: 15,
                                fontWeight: '600',
                                flexShrink: 1,
                              }}
                            >
                              {o.st}
                            </T>
                          </Box>
                        </Box>
                        <Box>
                          <T
                            style={{
                              color: '#fff',
                              textAlign: 'right',
                              fontSize: 17,
                              fontWeight: '600',
                              fontVariant: ['tabular-nums'],
                              textDecorationLine: o.strike,
                            }}
                          >
                            {o.total}
                          </T>
                          <T
                            style={{
                              marginTop: 2,
                              color: '#A8A8A8',
                              textAlign: 'right',
                              fontSize: 14,
                            }}
                          >
                            {o.what}
                          </T>
                        </Box>
                      </Tap>
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
            {empty ? (
              <Box>
                <EmptyState
                  kind="slip"
                  head="No refunds"
                  text="Refunds you request will appear here with their status."
                  pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
                />
              </Box>
            ) : null}
          </Box>
        </Scroll>
        {inv ? (
          <Layer onBack={shut}>
            <Invoice order={pick.order} about={pick.about} back={shut} />
          </Layer>
        ) : null}
        {ref ? (
          <Layer onBack={shut}>
            <RefundStatus
              order={pick.order}
              paid={{ amount: pick.total, on: 'On 9 Dec, to how you paid' }}
              done={shut}
            />
          </Layer>
        ) : null}
      </Page>
    );
  }
}
