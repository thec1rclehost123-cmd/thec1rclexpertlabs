import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Page, T, Tap } from '@/ui';

/** 58 Back soon */
export class Maintenance extends Screen {
  override state = {
    tried: 0,
  };
  renderVals() {
    const n = this.state.tried;
    return {
      note: n ? 'Still working on it. Checked just now.' : '',
      retry: () =>
        this.setState({
          tried: n + 1,
        }),
    };
  }
  override render() {
    const { note, retry } = {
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
              <Icon name="spanner" size={34} color="#FF4400" weight={1.6} />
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
              We’re doing some work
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
              Booking is paused for a short while. Your tickets and passes still work.
            </T>
            <Grid
              cols={['fit', 'fill']}
              rowGap={10}
              gap={16}
              style={{
                marginTop: 26,
                paddingVertical: 16,
                paddingHorizontal: 18,
                borderRadius: 18,
                backgroundColor: '#141414',
              }}
            >
              <T
                style={{
                  color: '#B0B0B0',
                  textAlign: 'left',
                  fontSize: 16,
                }}
              >
                Started
              </T>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'right',
                  fontSize: 16,
                  fontWeight: '500',
                }}
              >
                [2:00 AM]
              </T>
              <T
                style={{
                  color: '#B0B0B0',
                  textAlign: 'left',
                  fontSize: 16,
                }}
              >
                Back around
              </T>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'right',
                  fontSize: 16,
                  fontWeight: '500',
                }}
              >
                [4:00 AM]
              </T>
            </Grid>
            <T
              style={{
                marginTop: 14,
                minHeight: 20,
                color: '#B0B0B0',
                textAlign: 'center',
                fontSize: 15,
              }}
            >
              {note}
            </T>
          </Box>
          <Tap
            onPress={retry}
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
              Try again
            </T>
          </Tap>
          <Tap
            to="Tickets"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: 52,
              borderRadius: 26,
              backgroundColor: 'rgba(255,255,255,.12)',
              marginTop: 10,
              flexDirection: 'row',
            }}
          >
            <T
              style={{
                color: '#fff',
                fontSize: 17,
                fontWeight: '600',
              }}
            >
              Open your tickets
            </T>
          </Tap>
        </Box>
      </Page>
    );
  }
}
