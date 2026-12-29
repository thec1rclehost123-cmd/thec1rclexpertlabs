import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, Toast, openLink } from '@/ui';

import type { Sample } from '@/data/demo';

/** 57 Update needed */
export class ForceUpdate extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => {
      openLink('https://apps.apple.com/');
      this.toast('Opening the App Store');
    };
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
            paddingHorizontal: 24,
            paddingBottom: 40,
          }}
        >
          <Box
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingHorizontal: 4,
              animation: 'rise2 .45s cubic-bezier(.2,.8,.2,1) backwards',
            }}
          >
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
              <Icon name="download" size={34} color="#FF4400" weight={1.6} />
            </Box>
            <T
              heading
              style={{
                marginTop: 22,
                color: '#fff',
                textAlign: 'center',
                fontSize: 30,
                lineHeight: 33,
                fontWeight: '600',
                letterSpacing: -0.42,
              }}
            >
              Time to update
            </T>
            <T
              style={{
                marginTop: 12,
                color: '#C8C8C8',
                textAlign: 'center',
                fontSize: 17,
                lineHeight: 24.7,
              }}
            >
              This version of THE C1RCLE can’t book anymore. Update to keep exploring and buying
              tickets.
            </T>
          </Box>
          <Tap
            onPress={fx0}
            style={{
              width: '100%',
              height: 58,
              borderRadius: 29,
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
              Update now
            </T>
          </Tap>
          <T
            style={{
              marginTop: 10,
              marginBottom: 18,
              color: '#B0B0B0',
              textAlign: 'center',
              fontSize: 14,
            }}
          >
            Opens the App Store
          </T>
          <Box
            style={{
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderRadius: 18,
              backgroundColor: '#141414',
              alignItems: 'center',
              gap: 14,
              flexDirection: 'row',
            }}
          >
            <Icon name="ticket" size={22} color="#FF6A33" />
            <T
              style={{
                flex: 1,
                color: '#D8D8D8',
                fontSize: 15,
                lineHeight: 20.3,
              }}
            >
              At the door right now? Your passes still open.
            </T>
            <Tap
              to="Tickets"
              tab
              style={{
                height: 44,
                paddingHorizontal: 16,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,.14)',
                alignItems: 'center',
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                Tickets
              </T>
            </Tap>
          </Box>
        </Box>
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
