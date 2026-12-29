import { Circle, default as Svg } from 'react-native-svg';

import { Pass } from '@/screens/Pass';
import { Screen } from '@/screens/Screen';
import {
  Box,
  Icon,
  Img,
  Layer,
  Page,
  ShareSheet,
  T,
  Tap,
  Toast,
  lettering,
  safeTop,
  screenWidth,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 3 You're going */
export class Going extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    Object.assign(
      v,
      this.shareVals('thec1rcle.app/e/' + v.E.name.toLowerCase().replace(/ /g, '-')),
    );
    v.fx0 = v.openShare;
    return v;
  }
  _rvF() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.order?.ev);
    return v;
  }
  override state = {
    again: false,
    open: false,
  };
  _rv() {
    const k = this.state.again ? 'B' : 'A';
    return {
      alone: !this.props.order,
      inside: !!this.props.order,
      order: this.props.order,
      open: this.state.open,
      view: () =>
        this.setState({
          open: true,
        }),
      shut: () =>
        this.setState({
          open: false,
        }),
      out: 'out' + k,
      tip: 'tip' + k,
      replay: () =>
        this.setState({
          again: !this.state.again,
        }),
    };
  }
  override render() {
    const v = this.renderVals();
    const {
      E,
      alone,
      fx0,
      inside,
      open,
      order,
      out,
      replay,
      sharing,
      shut,
      tip,
      toastKey,
      toastOn,
      toastT,
      view,
    }: Sample = {
      ...this.props,
      ...v,
    };
    return (
      <Page background={E.col}>
        <Box
          style={{
            position: 'absolute',
            inset: 0,
          }}
        >
          <Box
            quiet
            style={{
              position: 'absolute',
              top: safeTop(60),
              left: 0,
              width: 12 * 143,
              flexDirection: 'row',
              animation: 'mq 14s linear infinite',
            }}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <Box key={i} style={{ width: 143 }}>
                <T lines={1} style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>
                  YOU'RE GOING
                </T>
              </Box>
            ))}
          </Box>
          {E.lamp ? (
            <T
              heading
              oneLine
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 92,
                transform: 'scaleY(1.12)',
                transformOrigin: '50% 0',
                color: '#fff',
                fontFamily: 'SixCaps',
                fontWeight: '400',
                fontSize: 206,
                lineHeight: 206,
                textAlign: 'center',
              }}
            >
              RED LAMP
            </T>
          ) : null}
          {E.ttl ? (
            <T
              heading
              style={{
                position: 'absolute',
                left: (screenWidth() - 390) / 2,
                top: 108,
                width: 390,
                transform: 'scale(1.000)',
                transformOrigin: '0 0',
                color: '#fff',
                fontWeight: '400',
                textAlign: 'center',
                ...lettering(E.tf),
              }}
            >
              {E.ttl}
            </T>
          ) : null}
          {E.plain ? (
            <T
              heading
              style={{
                position: 'absolute',
                left: (screenWidth() - 390) / 2,
                width: 390,
                transform: 'scale(1.000)',
                transformOrigin: '0 0',
                paddingHorizontal: 18,
                top: 120,
                color: '#fff',
                textAlign: 'center',
                fontSize: 72,
                lineHeight: 72,
                fontWeight: '800',
                letterSpacing: -2.52,
              }}
            >
              {E.name}
            </T>
          ) : null}
          <Box
            style={{
              position: 'absolute',
              right: -30,
              top: 352,
              width: 256,
              height: 256,
              animation: `${out} 1.2s cubic-bezier(.22,.8,.24,1) .45s both`,
            }}
          >
            <Box
              style={{
                width: 256,
                height: 256,
                borderRadius: '50%',
                backgroundColor: '#0A0A0A',
                animation: 'spin 6s linear infinite',
              }}
            >
              <Svg width={256} height={256} style={{ position: 'absolute' }}>
                {Array.from({ length: 31 }, (_, n) => (
                  <Circle
                    key={n}
                    cx={128}
                    cy={128}
                    r={n * 4 + 3}
                    fill="none"
                    stroke="#1F1F1F"
                    strokeWidth={2}
                  />
                ))}
              </Svg>
              <Img
                src="img/vinyl.png"
                style={{
                  position: 'absolute',
                  left: 78,
                  top: 78,
                  width: 100,
                  height: 100,
                  borderRadius: '50%',
                }}
              />
            </Box>
          </Box>
          <Tap
            label="Play the record again"
            onPress={replay}
            style={{
              position: 'absolute',
              left: 18,
              top: 336,
              width: 240,
              height: 288,
              borderRadius: 12,
              overflow: 'hidden',
              transform: 'rotate(-3deg)',
              animation: `${tip} .9s cubic-bezier(.22,.8,.24,1) .45s both`,
              boxShadow: '10px 4px 26px rgba(60,0,8,.5)',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Img
              src={E.img}
              at="50% 0%"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
              }}
            />
            {E.lamp ? (
              <T
                quiet
                oneLine
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 86,
                  transform: 'scaleY(1.12)',
                  transformOrigin: '50% 0',
                  color: '#FFE3DB',
                  textAlign: 'center',
                  fontFamily: 'SixCaps',
                  fontSize: 126,
                  lineHeight: 126,
                  textShadow: '0 0 24px rgba(255,60,60,.8)',
                }}
              >
                RED LAMP
              </T>
            ) : null}
            {E.ttl ? (
              <T
                style={{
                  position: 'absolute',
                  left: (screenWidth() - 390) / 2,
                  top: 86,
                  width: 390,
                  transform: 'scale(0.615)',
                  transformOrigin: '0 0',
                  color: '#fff',
                  textAlign: 'center',
                  fontWeight: '400',
                  ...lettering(E.tf),
                }}
              >
                {E.ttl}
              </T>
            ) : null}
          </Tap>
          <Box
            style={{
              position: 'absolute',
              left: 18,
              right: 18,
              top: 648,
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            <T
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 16,
                lineHeight: 21.6,
                fontWeight: '600',
              }}
            >
              {E.when}
              {'\n'}
              {E.venue}
            </T>
            {E.lamp ? (
              <Box
                label="Playing: Kaveh, Sub Rosa and Ishaan V"
                role="img"
                style={{
                  flexDirection: 'row',
                }}
              >
                <Img
                  src="img/artist-2.jpg"
                  at="50% 30%"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    boxShadow: `0 0 0 2px ${E.col}`,
                    marginLeft: 0,
                    zIndex: 3,
                  }}
                />
                <Img
                  src="img/artist-3.jpg"
                  at="50% 30%"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    boxShadow: `0 0 0 2px ${E.col}`,
                    marginLeft: -10,
                    zIndex: 2,
                  }}
                />
                <Img
                  src="img/artist-1.jpg"
                  at="50% 30%"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    boxShadow: `0 0 0 2px ${E.col}`,
                    marginLeft: -10,
                    zIndex: 1,
                  }}
                />
              </Box>
            ) : null}
          </Box>
          <Box
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 40,
              gap: 8,
              flexDirection: 'row',
            }}
          >
            <Tap
              label="Share to story"
              onPress={fx0}
              style={{
                backgroundColor: 'rgba(255,255,255,.14)',
                alignItems: 'center',
                justifyContent: 'center',
                width: 58,
                height: 58,
                borderRadius: 29,
                flexDirection: 'row',
              }}
            >
              <Icon name="share" size={21} />
            </Tap>
            {alone ? (
              <Tap
                to="Pass"
                style={{
                  flex: 1,
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: '#000',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  View ticket
                </T>
              </Tap>
            ) : null}
            {inside ? (
              <Tap
                onPress={view}
                style={{
                  flex: 1,
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: '#000',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  View ticket
                </T>
              </Tap>
            ) : null}
            <Tap
              label="Close"
              to="Explore"
              back
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                backgroundColor: 'rgba(255,255,255,.14)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="close" size={22} />
            </Tap>
          </Box>
        </Box>
        {open ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 40,
              overflow: 'hidden',
              backgroundColor: '#000',
              animation: 'page .32s cubic-bezier(.2,.8,.2,1)',
            }}
          >
            <Layer onBack={shut} style={{ background: '#5A0715' }}>
              <Pass order={order} going={shut} />
            </Layer>
          </Box>
        ) : null}
        {sharing ? (
          <ShareSheet
            share={v}
            title="Share your night"
            name={E.name}
            about={`${E.date} · ${E.venue}`}
            img={E.img}
          />
        ) : null}
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
