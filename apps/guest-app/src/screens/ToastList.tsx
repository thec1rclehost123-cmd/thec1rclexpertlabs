import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, Toast } from '@/ui';

import type { Sample } from '@/data/demo';

/** 60A Pop-up messages, all */
export class ToastList extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => this.toast('Undone');
    return v;
  }
  _rvF() {
    return {};
  }
  override render() {
    const { fx0, toastKey, toastOn, toastT }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          style={{
            position: 'absolute',
            inset: 0,
            paddingTop: 70,
            paddingHorizontal: 16,
          }}
        >
          <T
            heading
            style={{
              color: '#fff',
              fontSize: 30,
              lineHeight: 33,
              fontWeight: '600',
              letterSpacing: -0.42,
            }}
          >
            Pop-up messages
          </T>
          <T
            style={{
              marginTop: 10,
              marginBottom: 28,
              color: '#C8C8C8',
              fontSize: 16,
              lineHeight: 23.2,
            }}
          >
            Shown above the tab bar for 3 seconds, one at a time. Ones with a button stay 5 seconds.
          </T>
          <Box
            style={{
              gap: 14,
            }}
          >
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 6,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#fff',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="heart" size={20} color="#FF4400" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                Saved to your list
              </T>
              <Tap
                onPress={fx0}
                style={{
                  height: 40,
                  paddingHorizontal: 16,
                  borderRadius: 20,
                  backgroundColor: 'rgba(0,0,0,.08)',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#000',
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Undo
                </T>
              </Tap>
            </Box>
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 18,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#fff',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="link" size={20} color="#FF4400" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                Link copied
              </T>
            </Box>
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 18,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#fff',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="check" size={20} color="#FF4400" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                Following THE C1RCLE
              </T>
            </Box>
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 18,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#fff',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="tag" size={20} color="#FF4400" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                ₹100 off applied
              </T>
            </Box>
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 6,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#fff',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="send" size={20} color="#FF4400" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#000',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                Pass sent to Kabir
              </T>
              <Tap
                to="Tickets"
                style={{
                  height: 40,
                  paddingHorizontal: 16,
                  borderRadius: 20,
                  backgroundColor: 'rgba(0,0,0,.08)',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#000',
                    fontSize: 15,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  View
                </T>
              </Tap>
            </Box>
            <Box
              role="status"
              style={{
                minHeight: 52,
                paddingTop: 6,
                paddingRight: 18,
                paddingLeft: 16,
                paddingBottom: 6,
                borderRadius: 26,
                backgroundColor: '#2A2A2A',
                alignItems: 'center',
                gap: 12,
                boxShadow: '0 10px 30px rgba(0,0,0,.45)',
                flexDirection: 'row',
              }}
            >
              <Icon name="offline" size={20} color="#FF8A66" weight={2} />
              <T
                style={{
                  flex: 1,
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '500',
                  lineHeight: 20.8,
                }}
              >
                No internet. Your tickets still work.
              </T>
            </Box>
          </Box>
        </Box>
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
