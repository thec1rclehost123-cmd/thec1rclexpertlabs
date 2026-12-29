import { Screen } from '@/screens/Screen';
import { Box, Dash, Icon, Page, T, Tap, lettering, safeBottom, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 41 Order and invoice */
export class Invoice extends Screen {
  renderVals() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.order?.ev);
    return v;
  }
  override state = {
    pdf: false,
    mail: false,
  };
  _rv() {
    const s = this.state;
    const p: Sample = this.props;
    const o = p.order || {
      passes: ['General entry', 'General entry'],
      lines: [
        {
          n: '2 General entry',
          p: '\u20B91,798',
        },
        {
          n: 'Fees and GST',
          p: '\u20B9106',
        },
      ],
      total: '\u20B91,904',
    };
    const num = (x: Sample) => +String(x).replace(/[^0-9.]/g, '');
    const rs = (x: Sample) =>
      '\u20B9' +
      x.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    const f = o.lines.find((l: Sample) => l.n === 'Fees and GST');
    const all = f ? num(f.p) : 0;
    const fee = Math.round((all / 1.18) * 100) / 100;
    const gst = Math.round((all - fee) * 100) / 100;
    const cg = Math.ceil(gst * 50) / 100;
    const EE = this.evOf(p.order?.ev);
    const a = p.about || {
      title: EE.lamp ? 'RED LAMP' : EE.name.toUpperCase(),
      font: EE.lamp
        ? "font-family:'Six Caps';font-size:74px;line-height:.86"
        : "font-family:'Anton';font-size:46px;line-height:.95",
      when: EE.when,
      venue: EE.venue,
      no: 'C1 4821 07',
      paid: '14 Dec 2026, 9:41 PM',
    };
    return {
      a,
      alone: !p.back,
      inside: !!p.back,
      back: p.back,
      items: o.lines.filter((l: Sample) => l !== f),
      fee: rs(fee),
      cg: rs(cg),
      sg: rs(gst - cg),
      total: o.total,
      pdf: () =>
        this.setState({
          pdf: true,
        }),
      mail: () =>
        this.setState({
          mail: true,
        }),
      pdfT: s.pdf ? 'Saved to your phone' : 'Save as PDF',
      mailT: s.mail ? 'Sent to aayush@example.com' : 'Email it to me',
    };
  }
  override render() {
    const { a, alone, back, cg, fee, inside, items, mail, mailT, pdf, pdfT, sg, total } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page scroll>
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
          }}
        >
          {alone ? (
            <Tap
              label="Back to your order"
              to="Pass"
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
          {inside ? (
            <Tap
              label="Back to your order"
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
              fontSize: 18,
              fontWeight: '600',
              letterSpacing: -0.14,
            }}
          >
            Order and invoice
          </T>
          <Box
            quiet
            style={{
              width: 44,
            }}
          />
        </Box>
        <Box
          style={{
            paddingTop: 22,
            paddingHorizontal: 16,
          }}
        >
          <Box
            zigzag
            style={{
              backgroundColor: '#fff',
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              paddingTop: 26,
              paddingHorizontal: 22,
              paddingBottom: safeBottom(34),
            }}
          >
            <Box
              style={{
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                flexDirection: 'row',
              }}
            >
              <T
                label={a.title}
                style={{
                  maxWidth: 190,
                  flexShrink: 1,
                  color: '#000',
                  fontSize: 16,
                  lineHeight: 21.6,
                  ...lettering(a.font),
                }}
              >
                {a.title}
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#000',
                  fontSize: 15,
                  lineHeight: 20.3,
                  textAlign: 'right',
                }}
              >
                {a.when}
                {'\n'}
                {a.venue}
              </T>
            </Box>
            <Box
              style={{
                marginVertical: 18,
              }}
            >
              <Dash edge="top" width={2} color="rgba(0,0,0,.28)" />
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Order
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {a.no}
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Invoice
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  [INVOICE NUMBER]
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Paid
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {a.paid}
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Paid with
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  UPI
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Name
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  Aayush
                </T>
              </Box>
            </Box>
            <Box
              style={{
                marginVertical: 18,
              }}
            >
              <Dash edge="top" width={2} color="rgba(0,0,0,.28)" />
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              {items.map((l: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    justifyContent: 'space-between',
                    gap: 16,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#000',
                      fontSize: 16,
                      lineHeight: 21.6,
                    }}
                  >
                    {l.n}
                  </T>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#000',
                      fontSize: 16,
                      lineHeight: 21.6,
                      textAlign: 'right',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {l.p}
                  </T>
                </Box>
              ))}
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  Booking fee
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {fee}
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  CGST on the fee, 9%
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {cg}
                </T>
              </Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  gap: 16,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                  }}
                >
                  SGST on the fee, 9%
                </T>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#000',
                    fontSize: 16,
                    lineHeight: 21.6,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {sg}
                </T>
              </Box>
            </Box>
            <Box
              style={{
                marginVertical: 18,
              }}
            >
              <Dash edge="top" width={2} color="rgba(0,0,0,.28)" />
            </Box>
            <Box
              style={{
                justifyContent: 'space-between',
                gap: 16,
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#000',
                  fontSize: 24,
                  lineHeight: 32.4,
                  fontWeight: '700',
                  letterSpacing: -0.34,
                }}
              >
                Total paid
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#000',
                  fontSize: 24,
                  lineHeight: 32.4,
                  fontWeight: '700',
                  letterSpacing: -0.34,
                  textAlign: 'right',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {total}
              </T>
            </Box>
            <T
              style={{
                marginTop: 18,
                color: '#4A4A4A',
                fontSize: 14,
                lineHeight: 20.3,
              }}
            >
              Sold by [HOST'S LEGAL NAME]
              {'\n'}
              GST number [GSTIN]
              {'\n'}
              [How GST on the ticket price is shown]
            </T>
          </Box>
          <Box
            style={{
              gap: 10,
              marginTop: 26,
            }}
          >
            <Tap
              onPress={pdf}
              style={{
                width: '100%',
                height: 60,
                borderRadius: 30,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                backgroundColor: '#fff',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#000',
                  fontSize: 18,
                  fontWeight: '600',
                  letterSpacing: -0.14,
                }}
              >
                {pdfT}
              </T>
            </Tap>
            <Tap
              onPress={mail}
              style={{
                width: '100%',
                height: 60,
                borderRadius: 30,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                backgroundColor: '#262626',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: '600',
                  letterSpacing: -0.14,
                }}
              >
                {mailT}
              </T>
            </Tap>
          </Box>
        </Box>
      </Page>
    );
  }
}
