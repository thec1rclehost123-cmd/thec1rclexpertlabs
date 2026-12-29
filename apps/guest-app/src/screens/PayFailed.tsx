import { Screen } from '@/screens/Screen';
import { Barcode, Box, Dash, Icon, Img, Page, T, Tap, safeBottom, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 25 Payment failed */
export class PayFailed extends Screen {
  renderVals() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.ev);
    return v;
  }
  override state = {
    open: false,
  };
  _rv() {
    const o: Sample = this.props;
    const on = this.state.open;
    return {
      inside: !!o.other,
      alone: !o.other,
      other: o.other,
      retry: () => o.retry(),
      what: o.what || '2 General',
      total: o.total || '\u20B91,904',
      open: on,
      helpA: on ? 'true' : 'false',
      help: () =>
        this.setState({
          open: !on,
        }),
    };
  }
  override render() {
    const { E, alone, help, helpA, inside, open, other, retry, total, what }: Sample = {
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
            background: 'linear-gradient(180deg,#3B3B3B 0,#242424 34%,#0E0E0E 70%,#000)',
          }}
        />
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
            {alone ? (
              <Tap
                label="Back"
                to="Checkout"
                back
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(0,0,0,.45)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="back" size={22} />
              </Tap>
            ) : null}
            {inside ? (
              <Tap
                label="Back"
                onPress={other}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(0,0,0,.45)',
                  alignItems: 'center',
                  justifyContent: 'center',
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
              }}
            >
              Payment
            </T>
            <Box
              style={{
                width: 44,
              }}
            />
          </Box>
        </Box>
        <Box
          label="Red Lamp ticket torn in half"
          role="img"
          style={{
            position: 'absolute',
            left: '50%',
            top: safeTop(54) + 72,
            width: 232,
            height: 316,
            marginLeft: -116,
          }}
        >
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              transform: 'translate(-15px,4px) rotate(-5deg)',
              animation: 'tearL .5s cubic-bezier(.2,.9,.25,1) .25s backwards',
              filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.6))',
            }}
          >
            <Box
              clip="polygon(0 0,46.0% 0.0%,46.9% 6.2%,49.7% 12.5%,47.5% 18.8%,48.3% 25.0%,49.3% 31.2%,47.5% 37.5%,50.0% 43.8%,51.3% 50.0%,52.8% 56.2%,49.2% 62.5%,51.0% 68.8%,50.3% 75.0%,55.2% 81.2%,55.0% 87.5%,51.7% 93.8%,55.0% 100.0%,0 100%)"
              notch={[8, 222]}
              style={{
                position: 'absolute',
                inset: 0,
                filter: 'grayscale(1) contrast(1.05) brightness(.8)',
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 16,
                  overflow: 'hidden',
                  backgroundColor: '#1A0206',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    left: 0,
                    height: 222,
                    overflow: 'hidden',
                    backgroundColor: '#1A0206',
                  }}
                >
                  <Img
                    src={E.img}
                    style={{
                      position: 'absolute',
                      left: '-5%',
                      top: -27,
                      width: '110%',
                    }}
                  />
                  {E.lamp ? (
                    <T
                      label={E.name}
                      oneLine
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 58,
                        color: '#FFE3DB',
                        fontFamily: 'SixCaps',
                        fontSize: 136,
                        lineHeight: 136,
                        textAlign: 'center',
                        textShadow: '0 0 14px rgba(255,60,60,.8)',
                      }}
                    >
                      RED LAMP
                    </T>
                  ) : null}
                </Box>
                <Box
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    left: 0,
                    height: 94,
                    backgroundColor: '#fff',
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        fontSize: 20,
                        lineHeight: 22,
                        fontWeight: '700',
                        letterSpacing: -0.16,
                      }}
                    >
                      {what}
                    </T>
                    <T
                      style={{
                        marginTop: 4,
                        color: '#000',
                        fontSize: 14,
                        lineHeight: 18.2,
                        fontWeight: '500',
                      }}
                    >
                      {E.date}
                    </T>
                  </Box>
                  <Barcode code={1} box={[58, 46]} width={58} height={46} color="#000" />
                  <Dash edge="top" width={2} color="rgba(0,0,0,.45)" />
                </Box>
              </Box>
            </Box>
          </Box>
          <Box
            quiet
            style={{
              position: 'absolute',
              inset: 0,
              transform: 'translate(16px,-2px) rotate(6deg)',
              animation: 'tearL .5s cubic-bezier(.2,.9,.25,1) .25s backwards',
              filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.6))',
            }}
          >
            <Box
              clip="polygon(100% 0,46.0% 0.0%,46.9% 6.2%,49.7% 12.5%,47.5% 18.8%,48.3% 25.0%,49.3% 31.2%,47.5% 37.5%,50.0% 43.8%,51.3% 50.0%,52.8% 56.2%,49.2% 62.5%,51.0% 68.8%,50.3% 75.0%,55.2% 81.2%,55.0% 87.5%,51.7% 93.8%,55.0% 100.0%,100% 100%)"
              notch={[8, 222]}
              style={{
                position: 'absolute',
                inset: 0,
                filter: 'grayscale(1) contrast(1.05) brightness(.8)',
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 16,
                  overflow: 'hidden',
                  backgroundColor: '#1A0206',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    left: 0,
                    height: 222,
                    overflow: 'hidden',
                    backgroundColor: '#1A0206',
                  }}
                >
                  <Img
                    src={E.img}
                    style={{
                      position: 'absolute',
                      left: '-5%',
                      top: -27,
                      width: '110%',
                    }}
                  />
                  {E.lamp ? (
                    <T
                      label={E.name}
                      oneLine
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 58,
                        color: '#FFE3DB',
                        fontFamily: 'SixCaps',
                        fontSize: 136,
                        lineHeight: 136,
                        textAlign: 'center',
                        textShadow: '0 0 14px rgba(255,60,60,.8)',
                      }}
                    >
                      RED LAMP
                    </T>
                  ) : null}
                </Box>
                <Box
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    left: 0,
                    height: 94,
                    backgroundColor: '#fff',
                    paddingHorizontal: 16,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        fontSize: 20,
                        lineHeight: 22,
                        fontWeight: '700',
                        letterSpacing: -0.16,
                      }}
                    >
                      {what}
                    </T>
                    <T
                      style={{
                        marginTop: 4,
                        color: '#000',
                        fontSize: 14,
                        lineHeight: 18.2,
                        fontWeight: '500',
                      }}
                    >
                      {E.date}
                    </T>
                  </Box>
                  <Barcode code={1} box={[58, 46]} width={58} height={46} color="#000" />
                  <Dash edge="top" width={2} color="rgba(0,0,0,.45)" />
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            top: 484,
          }}
        >
          <T
            heading
            style={{
              color: '#fff',
              textAlign: 'center',
              fontSize: 32,
              lineHeight: 35.2,
              fontWeight: '600',
              letterSpacing: -0.45,
            }}
          >
            Payment didn't go through
          </T>
          <T
            style={{
              marginTop: 12,
              color: '#D0D0D0',
              textAlign: 'center',
              fontSize: 17,
              lineHeight: 24.7,
            }}
          >
            Nothing is booked yet. If money left your account, your bank will send it back.
          </T>
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 112,
            gap: 8,
            flexDirection: 'row',
          }}
        >
          {alone ? (
            <Tap
              to="Checkout"
              style={{
                flex: 1,
                height: 52,
                borderRadius: 26,
                backgroundColor: 'rgba(255,255,255,.12)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                Pay another way
              </T>
            </Tap>
          ) : null}
          {inside ? (
            <Tap
              onPress={other}
              style={{
                flex: 1,
                height: 52,
                borderRadius: 26,
                backgroundColor: 'rgba(255,255,255,.12)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                Pay another way
              </T>
            </Tap>
          ) : null}
          <Tap
            onPress={help}
            expanded={helpA}
            style={{
              flex: 1,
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
                fontSize: 16,
                fontWeight: '600',
              }}
            >
              Get help
            </T>
          </Tap>
        </Box>
        {alone ? (
          <Tap
            to="Checkout"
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
              boxSizing: 'content-box',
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
              Try again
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
              {total}
            </T>
          </Tap>
        ) : null}
        {inside ? (
          <Tap
            onPress={retry}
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
              Try again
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
              {total}
            </T>
          </Tap>
        ) : null}
        {open ? (
          <Box
            label="Why payments fail"
            role="dialog"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: '#1A1A1A',
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              paddingTop: 24,
              paddingHorizontal: 20,
              paddingBottom: safeBottom(34),
              animation: 'sheet2 .4s cubic-bezier(.2,.8,.2,1)',
            }}
          >
            <Box
              style={{
                justifyContent: 'space-between',
                alignItems: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 24,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                What usually helps
              </T>
              <Tap
                label="Close"
                onPress={help}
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
            </Box>
            <Box
              style={{
                marginTop: 14,
                paddingLeft: 20,
                gap: 8,
              }}
            >
              <T
                style={{
                  color: '#E6E6E6',
                  fontSize: 17,
                  lineHeight: 25.5,
                }}
              >
                Check the balance and your daily limit.
              </T>
              <T
                style={{
                  color: '#E6E6E6',
                  fontSize: 17,
                  lineHeight: 25.5,
                }}
              >
                Open your UPI app once, then try again.
              </T>
              <T
                style={{
                  color: '#E6E6E6',
                  fontSize: 17,
                  lineHeight: 25.5,
                }}
              >
                Switch to a card if UPI is slow tonight.
              </T>
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
