import { Screen } from '@/screens/Screen';
import { Barcode, Box, Icon, Img, Page, T, Tap, safeBottom, vh } from '@/ui';

import type { Sample } from '@/data/demo';

/** 29 Waitlist */
export class Waitlist extends Screen {
  renderVals() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.ev);
    return v;
  }
  override state = {
    in: !!this.props.joined,
    n: 1,
    app: true,
    wa: false,
    sms: false,
  };
  _rv() {
    const s: Sample = this.state;
    const any = s.app || s.wa || s.sms;
    const by = [s.app && 'an app alert', s.wa && 'WhatsApp', s.sms && 'SMS']
      .filter(Boolean)
      .join(' and ');
    const H = vh(100);
    const ex = H - 844;
    const v: Sample = {
      rootH: H,
      imgH: 640 + ex,
      tagTop: 66 + Math.round(ex * 0.6),
      inside: !!this.props.done,
      alone: !this.props.done,
      close: () => this.props.done(s.in),
      n: String(s.n),
      joined: s.in,
      asking: !s.in,
      canJoin: !s.in && any,
      pick: !s.in && !any,
      top: (s.in ? 508 : 306) + ex,
      drop: s.in ? 'translateY(112px) rotate(-5deg) scale(1.42)' : 'rotate(4deg)',
      head: s.in ? 'You\u2019re 15th in line' : 'Early bird waitlist',
      text: s.in
        ? 'If a ticket frees up, we\u2019ll tell you by ' + by + '.'
        : 'You\u2019d be 15th in line. When someone gives up a ticket, it goes to the next person.',
      less: () =>
        this.setState({
          n: Math.max(1, s.n - 1),
        }),
      moreN: () =>
        this.setState({
          n: Math.min(4, s.n + 1),
        }),
      join: () => {
        this.setState({
          in: true,
        });
      },
      leave: () => {
        this.setState({
          in: false,
        });
      },
    };
    ['app', 'wa', 'sms'].forEach((k) => {
      v['a_' + k] = s[k] ? 'true' : 'false';
      v['b_' + k] = s[k] ? '#8A1024' : 'rgba(255,255,255,.08)';
      v['t_' + k] = () =>
        this.setState({
          [k]: !s[k],
        });
    });
    return v;
  }
  override render() {
    const {
      E,
      a_app,
      a_sms,
      a_wa,
      alone,
      asking,
      b_app,
      b_sms,
      b_wa,
      canJoin,
      close,
      drop,
      head,
      imgH,
      inside,
      join,
      joined,
      leave,
      less,
      moreN,
      n,
      pick,
      t_app,
      t_sms,
      t_wa,
      tagTop,
      text,
      top,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page background={E.col}>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: imgH,
            overflow: 'hidden',
          }}
        >
          <Img
            src={E.img}
            at="50% 0"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
        </Box>
        <Box
          quiet
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(14,0,3,.62)',
          }}
        />
        <Box
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: tagTop,
            justifyContent: 'center',
            flexDirection: 'row',
          }}
        >
          <Box
            style={{
              transform: drop,
              transition: 'transform .6s cubic-bezier(.3,1.3,.5,1)',
              flexShrink: 1,
            }}
          >
            <Box
              style={{
                width: 176,
                height: 212,
                filter: 'drop-shadow(0 14px 22px rgba(0,0,0,.6))',
              }}
            >
              <Box
                hole={11}
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#fff',
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  borderBottomRightRadius: 4,
                  borderBottomLeftRadius: 4,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 24,
                  paddingBottom: 16,
                }}
              >
                <T
                  style={{
                    color: '#000',
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Early bird
                </T>
                <T
                  style={{
                    marginLeft: -8,
                    color: '#000',
                    fontSize: 104,
                    lineHeight: 83.2,
                    fontWeight: '700',
                    letterSpacing: -2.91,
                  }}
                >
                  15
                </T>
                <Barcode code={3} box={[120, 26]} width={120} height={26} color="#000" />
              </Box>
            </Box>
          </Box>
        </Box>
        <Box
          label="Early bird waitlist"
          role="dialog"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top,
            bottom: 0,
            backgroundColor: '#1C0308',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingTop: 22,
            paddingHorizontal: 16,
            transition: 'top .5s cubic-bezier(.2,.8,.2,1)',
            animation: 'sheet2 .5s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          <Box
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: 4,
              flexDirection: 'row',
            }}
          >
            <T
              heading
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 28,
                lineHeight: 30.8,
                fontWeight: '600',
                letterSpacing: -0.34,
              }}
            >
              {head}
            </T>
            {alone ? (
              <Tap
                label="Close"
                to="Tiers"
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
            ) : null}
            {inside ? (
              <Tap
                label="Close"
                onPress={close}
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
            ) : null}
          </Box>
          <T
            style={{
              marginTop: 8,
              marginHorizontal: 4,
              color: '#E6DCD9',
              fontSize: 17,
              lineHeight: 24.7,
            }}
          >
            {text}
          </T>
          {asking ? (
            <>
              <Box
                style={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: 72,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255,255,255,.08)',
                  paddingRight: 14,
                  paddingLeft: 18,
                  marginTop: 18,
                  flexDirection: 'row',
                  boxSizing: 'content-box',
                }}
              >
                <Box
                  style={{
                    flexShrink: 1,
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
                    Early bird
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#E6DCD9',
                      fontSize: 15,
                      fontWeight: '400',
                      letterSpacing: -0.14,
                    }}
                  >
                    {E.peb} each
                  </T>
                </Box>
                <Box
                  style={{
                    alignItems: 'center',
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Tap
                    label="One fewer"
                    onPress={less}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: 'rgba(255,255,255,.14)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="minus" size={20} />
                  </Tap>
                  <T
                    style={{
                      width: 36,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 19,
                      fontWeight: '600',
                    }}
                  >
                    {n}
                  </T>
                  <Tap
                    label="One more"
                    onPress={moreN}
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
                    <Icon name="plus" size={20} />
                  </Tap>
                </Box>
              </Box>
              <T
                heading
                style={{
                  marginTop: 22,
                  marginHorizontal: 4,
                  marginBottom: 12,
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.24,
                }}
              >
                Tell me by
              </T>
              <Box
                style={{
                  gap: 8,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  onPress={t_app}
                  on={a_app}
                  role="checkbox"
                  style={{
                    flex: 1,
                    height: 84,
                    borderRadius: 20,
                    background: b_app,
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                  }}
                >
                  <Icon name="bell" size={22} />
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    App alert
                  </T>
                </Tap>
                <Tap
                  onPress={t_wa}
                  on={a_wa}
                  role="checkbox"
                  style={{
                    flex: 1,
                    height: 84,
                    borderRadius: 20,
                    background: b_wa,
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                  }}
                >
                  <Icon name="chat" size={22} />
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    WhatsApp
                  </T>
                </Tap>
                <Tap
                  onPress={t_sms}
                  on={a_sms}
                  role="checkbox"
                  style={{
                    flex: 1,
                    height: 84,
                    borderRadius: 20,
                    background: b_sms,
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                  }}
                >
                  <Icon name="envelope" size={22} />
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    SMS
                  </T>
                </Tap>
              </Box>
            </>
          ) : null}
        </Box>
        {canJoin ? (
          <Tap
            onPress={join}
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
              Join the waitlist
            </T>
            <T
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 19,
                fontWeight: '600',
                letterSpacing: -0.15,
              }}
            >
              Nothing to pay
            </T>
          </Tap>
        ) : null}
        {pick ? (
          <Box
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: safeBottom(34),
              height: 64,
              borderRadius: 32,
              backgroundColor: '#3A1219',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <T
              style={{
                color: '#E6DCD9',
                fontSize: 17,
                fontWeight: '500',
                flexShrink: 1,
              }}
            >
              Pick a way to hear from us
            </T>
          </Box>
        ) : null}
        {joined ? (
          <>
            <Tap
              onPress={leave}
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 108,
                height: 52,
                borderRadius: 26,
                backgroundColor: 'rgba(255,255,255,.12)',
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
                Leave the waitlist
              </T>
            </Tap>
            {alone ? (
              <Tap
                to="Tiers"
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
                  paddingHorizontal: 26,
                  justifyContent: 'center',
                  flexDirection: 'row',
                  boxSizing: 'content-box',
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
                  Done
                </T>
              </Tap>
            ) : null}
            {inside ? (
              <Tap
                onPress={close}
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
                  paddingHorizontal: 26,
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
                  Done
                </T>
              </Tap>
            ) : null}
          </>
        ) : null}
      </Page>
    );
  }
}
