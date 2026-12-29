import { Explore } from '@/screens/Explore';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, Toast, safeBottom, openLink } from '@/ui';

import type { Sample } from '@/data/demo';

/** 56 Update available */
export class UpdateSoft extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => {
      openLink('https://apps.apple.com/');
      this.toast('Opening the App Store');
    };
    return v;
  }
  override state = {
    open: true,
  };
  _rvF() {
    return {
      on: true,
      open: this.state.open,
      shut: () =>
        this.setState({
          open: false,
        }),
    };
  }
  override render() {
    const { fx0, on, open, shut, toastKey, toastOn, toastT }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Explore short={on} />
        {open ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
            }}
          >
            <Tap
              label="Not now"
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0,0,0,.62)',
                animation: 'fade2 .25s ease-out',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Update available"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                paddingTop: 10,
                paddingHorizontal: 20,
                paddingBottom: safeBottom(34),
                animation: 'sheet2 .32s cubic-bezier(.2,.8,.2,1)',
              }}
            >
              <Box
                quiet
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.3)',
                  marginHorizontal: 'auto',
                  marginBottom: 22,
                }}
              />
              <Box
                quiet
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: 'rgba(255,255,255,.08)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="download" size={26} color="#FF4400" />
              </Box>
              <T
                heading
                style={{
                  marginTop: 16,
                  color: '#fff',
                  fontSize: 26,
                  lineHeight: 29.1,
                  fontWeight: '600',
                  letterSpacing: -0.36,
                }}
              >
                A new version is here
              </T>
              <T
                style={{
                  marginTop: 8,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                [What’s new in this version, in one line.]
              </T>
              <Tap
                onPress={fx0}
                style={{
                  width: '100%',
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: '#FF6B3F',
                  boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  marginTop: 24,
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
                  Update
                </T>
              </Tap>
              <Tap
                onPress={shut}
                style={{
                  width: '100%',
                  height: 52,
                  marginTop: 8,
                  borderRadius: 26,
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
                  Not now
                </T>
              </Tap>
            </Box>
          </Box>
        ) : null}
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
