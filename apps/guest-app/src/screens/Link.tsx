import { default as Svg, Path } from 'react-native-svg';

import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Page, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 55 Opening a shared link */
export class Link extends Screen {
  renderVals() {
    const m = this.props.mode || 'opening';
    const MS: Sample = {
      ended: {
        poster: 1,
        h: 'Night School has ended',
        t: 'It was on Fri, 20 Nov at The Basement.',
        cta: 'See what’s on this week',
        href: '#Explore',
      },
      removed: {
        d: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9.5 13.5l5 5M14.5 13.5l-5 5',
        h: 'This event was taken down',
        t: 'The host removed it. If you booked, your refund shows in Orders and invoices.',
        cta: 'Explore events',
        href: '#Explore',
      },
      broken: {
        d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1M4 4l3 3M20 20l-3-3',
        h: 'This link doesn’t work',
        t: 'It may be cut off or mistyped. Ask whoever sent it to share it again.',
        cta: 'Explore events',
        href: '#Explore',
      },
    };
    const M = MS[m];
    return {
      opening: !M,
      problem: !!M,
      hasPoster: !!M?.poster,
      hasIcon: !!(M && !M.poster),
      icon: M?.d || '',
      head: M ? M.h : '',
      text: M ? M.t : '',
      cta: M ? M.cta : '',
      href: M ? M.href : '#Explore',
      top: M?.poster ? '40px' : '120px',
    };
  }
  override render() {
    const { cta, hasIcon, hasPoster, head, href, icon, opening, problem, text, top } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        {opening ? (
          <Box
            role="status"
            style={{
              position: 'absolute',
              inset: 0,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              paddingHorizontal: 32,
            }}
          >
            <Box
              quiet
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                borderWidth: 3,
                borderColor: 'rgba(255,255,255,.18)',
                borderTopColor: '#FF4400',
                animation: 'spin .8s linear infinite',
              }}
            />
            <Box>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.2,
                }}
              >
                Opening Red Lamp
              </T>
              <T
                style={{
                  marginTop: 6,
                  color: '#B0B0B0',
                  textAlign: 'center',
                  fontSize: 15,
                }}
              >
                From a link Kabir shared
              </T>
            </Box>
          </Box>
        ) : null}
        {problem ? (
          <>
            <Box
              style={{
                paddingTop: safeTop(54),
                paddingHorizontal: 16,
                flexDirection: 'row',
              }}
            >
              <Tap
                label="Close"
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
                <Icon name="close" size={20} weight={2} />
              </Tap>
            </Box>
            <Box
              style={{
                padding: `${top} 28px 0`,
                animation: 'rise2 .45s cubic-bezier(.2,.8,.2,1) backwards',
              }}
            >
              {hasPoster ? (
                <Box
                  style={{
                    width: 200,
                    height: 250,
                    marginHorizontal: 'auto',
                    borderRadius: 22,
                    overflow: 'hidden',
                    filter: 'grayscale(1) brightness(.6)',
                  }}
                >
                  <Img
                    src="img/poster-night-school.jpg"
                    at="40% 40%"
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
                      top: '34%',
                      color: '#E6FF4F',
                      textAlign: 'center',
                      fontFamily: 'RampartOne',
                      fontSize: 41,
                      lineHeight: 41,
                    }}
                  >
                    NIGHT
                    {'\n'}
                    SCHOOL
                  </T>
                </Box>
              ) : null}
              {hasIcon ? (
                <Box
                  quiet
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 38,
                    backgroundColor: 'rgba(255,255,255,.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginHorizontal: 'auto',
                    flexDirection: 'row',
                  }}
                >
                  <Svg
                    width={34}
                    height={34}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FF4400"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    color="#fff"
                  >
                    <Path d={icon} />
                  </Svg>
                </Box>
              ) : null}
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.39,
                }}
              >
                {head}
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                {text}
              </T>
              <Tap
                to={href}
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 56,
                  marginTop: 28,
                  paddingHorizontal: 30,
                  borderRadius: 28,
                  backgroundColor: '#FF6B3F',
                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  flexDirection: 'row',
                  boxSizing: 'content-box',
                  alignSelf: 'center',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    textAlign: 'center',
                    fontSize: 18,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  {cta}
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
      </Page>
    );
  }
}
