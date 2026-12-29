import { Explore } from '@/screens/Explore';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Page, T, Tap, Toast } from '@/ui';

import type { Sample } from '@/data/demo';

/** 60 Pop-up messages */
export class Toasts extends Screen {
  t: Sample;
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => this.toast('Undone');
    return v;
  }
  override state = {
    i: 0,
  };
  override componentDidMount() {
    this.t = setInterval(
      () =>
        this.setState({
          i: (this.state.i + 1) % 6,
        }),
      2600,
    );
  }
  override componentWillUnmount() {
    clearInterval(this.t);
  }
  _rvF() {
    const v: Sample = {
      on: true,
    };
    for (let k = 0; k < 6; k++) {
      v['o' + k] = k === this.state.i ? 1 : 0;
      v['y' + k] = k === this.state.i ? '0' : '16px';
    }
    return v;
  }
  override render() {
    const {
      fx0,
      o0,
      o1,
      o2,
      o3,
      o4,
      o5,
      on,
      toastKey,
      toastOn,
      toastT,
      y0,
      y1,
      y2,
      y3,
      y4,
      y5,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Explore short={on} />
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o0,
            transform: `translateY(${y0})`,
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
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o1,
            transform: `translateY(${y1})`,
          }}
        >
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
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o2,
            transform: `translateY(${y2})`,
          }}
        >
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
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o3,
            transform: `translateY(${y3})`,
          }}
        >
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
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o4,
            transform: `translateY(${y4})`,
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
                alignItems: 'center',
                backgroundColor: 'rgba(0,0,0,.08)',
                flexDirection: 'row',
                boxSizing: 'content-box',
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
        </Box>
        <Box
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 100,
            zIndex: 20,
            transition: 'opacity .3s ease-out,transform .3s cubic-bezier(.2,.8,.2,1)',
            opacity: o5,
            transform: `translateY(${y5})`,
          }}
        >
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
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
