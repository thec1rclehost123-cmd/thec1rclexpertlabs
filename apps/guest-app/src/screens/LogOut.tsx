import { Screen } from '@/screens/Screen';
import { Settings } from '@/screens/Settings';
import { Box, Page, T, Tap } from '@/ui';

/** 51 Log out */
export class LogOut extends Screen {
  override state = {
    gone: false,
  };
  renderVals() {
    return {
      asking: !this.state.gone,
      gone: this.state.gone,
      bye: () =>
        this.setState({
          gone: true,
        }),
    };
  }
  override render() {
    const { asking, bye, gone } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          quiet
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <Settings />
        </Box>
        {asking ? (
          <>
            <Box
              quiet
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
              }}
            />
            <Box
              label="Log out"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: 32,
                boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
                animation: 'up .45s cubic-bezier(.2,.8,.2,1) both',
              }}
            >
              <Box
                quiet
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.35)',
                  marginHorizontal: 'auto',
                }}
              />
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                Log out?
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                Your tickets stay in your account. Log back in to see them.
              </T>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={bye}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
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
                    Log out
                  </T>
                </Tap>
                <Tap
                  to="Settings"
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
                    Stay logged in
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
        {gone ? (
          <>
            <Box
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: '#000',
                animation: 'fade2 .4s ease-out both',
                justifyContent: 'center',
                paddingHorizontal: 24,
              }}
            >
              <T
                heading
                style={{
                  color: '#fff',
                  lineHeight: 44.8,
                  fontWeight: '600',
                  letterSpacing: -0.48,
                  fontSize: 40,
                }}
              >
                You’re logged out
              </T>
              <T
                style={{
                  marginTop: 12,
                  color: '#C8C8C8',
                  fontSize: 18,
                  lineHeight: 26.1,
                }}
              >
                See you out there.
              </T>
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 32,
              }}
            >
              <Tap
                to="Login"
                style={{
                  width: '100%',
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: '#FF6B3F',
                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                    flexShrink: 1,
                  }}
                >
                  Log back in
                </T>
              </Tap>
            </Box>
          </>
        ) : null}
      </Page>
    );
  }
}
