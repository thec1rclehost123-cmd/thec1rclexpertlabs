import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Page, T, Tap } from '@/ui';

/** 34 Block someone */
export class Block extends Screen {
  override state = {
    done: false,
  };
  renderVals() {
    const d = this.state.done;
    return {
      ask: !d,
      done: d,
      ring: d ? '#4A4A4A' : '#FF4400',
      tone: d ? 'grayscale(1) brightness(.7)' : 'grayscale(0) brightness(1)',
      block: () =>
        this.setState({
          done: true,
        }),
      undo: () =>
        this.setState({
          done: false,
        }),
    };
  }
  override render() {
    const { ask, block, done, ring, tone, undo } = {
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
          }}
        >
          <Img
            src="img/person-arya-large.jpg"
            at="60% 30%"
            style={{
              position: 'absolute',
              inset: -24,
              width: 438,
              height: 892,
              filter: 'blur(9px) brightness(.4)',
            }}
          />
        </Box>
        <Box
          label="Block Arya"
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
          <Box
            style={{
              alignItems: 'center',
              paddingTop: 26,
            }}
          >
            <Box
              style={{
                width: 104,
                height: 104,
                borderRadius: '50%',
                padding: 5,
                transition: 'border-color .4s',
                borderWidth: 3,
                borderColor: ring,
              }}
            >
              <Img
                src="img/person-arya.jpg"
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: '50%',
                  filter: tone,
                  transition: 'filter .4s',
                }}
              />
            </Box>
          </Box>
          {ask ? (
            <>
              <T
                heading
                style={{
                  marginTop: 18,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                  textAlign: 'center',
                }}
              >
                Block Arya?
              </T>
              <Box
                style={{
                  marginTop: 24,
                  paddingHorizontal: 4,
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="hide" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    You won't see each other in Who's going, search or friends.
                  </T>
                </Box>
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="mute" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    We won't tell Arya.
                  </T>
                </Box>
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="ticket" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    If you both have tickets, you can both still get in. Talk to the host if that
                    worries you.
                  </T>
                </Box>
              </Box>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={block}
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
                    Block Arya
                  </T>
                </Tap>
                <Tap
                  to="UserProfile"
                  back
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
                    Cancel
                  </T>
                </Tap>
                <Tap
                  to="Report"
                  style={{
                    height: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#FF6A33',
                      fontSize: 16,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    Report Arya instead
                  </T>
                </Tap>
              </Box>
            </>
          ) : null}
          {done ? (
            <>
              <Box role="status">
                <T
                  heading
                  style={{
                    marginTop: 18,
                    color: '#fff',
                    fontSize: 28,
                    lineHeight: 31.4,
                    fontWeight: '600',
                    letterSpacing: -0.34,
                    textAlign: 'center',
                  }}
                >
                  Arya is blocked
                </T>
                <T
                  style={{
                    marginTop: 10,
                    marginHorizontal: 20,
                    color: '#C8C8C8',
                    fontSize: 16,
                    lineHeight: 23.2,
                    textAlign: 'center',
                  }}
                >
                  You can undo this any time in Settings, under Privacy and safety.
                </T>
              </Box>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  to="Guests"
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
                    Done
                  </T>
                </Tap>
                <Tap
                  onPress={undo}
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
                    Undo
                  </T>
                </Tap>
              </Box>
            </>
          ) : null}
        </Box>
      </Page>
    );
  }
}
