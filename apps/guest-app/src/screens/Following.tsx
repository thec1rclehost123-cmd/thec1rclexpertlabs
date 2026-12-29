import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Page, Scroll, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 47 Following */
export class Following extends Screen {
  override state = {
    off: {},
    quiet: {
      sub: true,
      aqua: true,
      mid: true,
      subrosa: true,
    },
    rang: null,
  };
  renderVals() {
    const s: Sample = this.state;
    const v: Sample = {};
    [
      'kaveh',
      'ishaan',
      'subrosa',
      'base',
      'kila',
      'bunker',
      'sub',
      'circle',
      'dist',
      'afro',
      'aqua',
      'mid',
    ].forEach((k) => {
      const on = !s.off[k];
      const loud = !s.quiet[k];
      v['f_' + k] = on;
      v['fl_' + k] = on ? 'Following' : 'Follow';
      v['fb_' + k] = on ? '#262626' : '#FF6B3F';
      v['fc_' + k] = on ? '#fff' : '#000';
      v['d_' + k] = on ? 'none' : 'grayscale(1) brightness(.6)';
      v['t_' + k] = () =>
        this.setState({
          off: {
            ...s.off,
            [k]: on,
          },
        });
      v['a_' + k] = loud;
      v['bc_' + k] = loud ? '#FF6A33' : '#6A6A6A';
      v['ba_' + k] = loud && s.rang === k ? 'Following-ring .6s ease-out' : 'none';
      v['bell_' + k] = () =>
        this.setState({
          quiet: {
            ...s.quiet,
            [k]: loud,
          },
          rang: loud ? null : k,
        });
    });
    return v;
  }
  override render() {
    const {
      a_afro,
      a_aqua,
      a_base,
      a_bunker,
      a_circle,
      a_dist,
      a_ishaan,
      a_kaveh,
      a_kila,
      a_mid,
      a_sub,
      a_subrosa,
      ba_afro,
      ba_aqua,
      ba_base,
      ba_bunker,
      ba_circle,
      ba_dist,
      ba_ishaan,
      ba_kaveh,
      ba_kila,
      ba_mid,
      ba_sub,
      ba_subrosa,
      bc_afro,
      bc_aqua,
      bc_base,
      bc_bunker,
      bc_circle,
      bc_dist,
      bc_ishaan,
      bc_kaveh,
      bc_kila,
      bc_mid,
      bc_sub,
      bc_subrosa,
      bell_afro,
      bell_aqua,
      bell_base,
      bell_bunker,
      bell_circle,
      bell_dist,
      bell_ishaan,
      bell_kaveh,
      bell_kila,
      bell_mid,
      bell_sub,
      bell_subrosa,
      d_afro,
      d_aqua,
      d_base,
      d_bunker,
      d_circle,
      d_dist,
      d_ishaan,
      d_kaveh,
      d_kila,
      d_mid,
      d_sub,
      d_subrosa,
      f_afro,
      f_aqua,
      f_base,
      f_bunker,
      f_circle,
      f_dist,
      f_ishaan,
      f_kaveh,
      f_kila,
      f_mid,
      f_sub,
      f_subrosa,
      fb_afro,
      fb_aqua,
      fb_base,
      fb_bunker,
      fb_circle,
      fb_dist,
      fb_ishaan,
      fb_kaveh,
      fb_kila,
      fb_mid,
      fb_sub,
      fb_subrosa,
      fc_afro,
      fc_aqua,
      fc_base,
      fc_bunker,
      fc_circle,
      fc_dist,
      fc_ishaan,
      fc_kaveh,
      fc_kila,
      fc_mid,
      fc_sub,
      fc_subrosa,
      fl_afro,
      fl_aqua,
      fl_base,
      fl_bunker,
      fl_circle,
      fl_dist,
      fl_ishaan,
      fl_kaveh,
      fl_kila,
      fl_mid,
      fl_sub,
      fl_subrosa,
      t_afro,
      t_aqua,
      t_base,
      t_bunker,
      t_circle,
      t_dist,
      t_ishaan,
      t_kaveh,
      t_kila,
      t_mid,
      t_sub,
      t_subrosa,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Scroll
          style={{
            position: 'absolute',
            inset: 0,
          }}
          inside={{
            paddingBottom: 40,
          }}
        >
          <Box
            style={{
              paddingTop: safeTop(54),
              paddingHorizontal: 16,
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            <Tap
              label="Back to my profile"
              to="Profile"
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
              <Icon name="back" size={22} />
            </Tap>
            <T
              heading
              style={{
                flexShrink: 1,
                color: '#fff',
                fontSize: 19,
                fontWeight: '600',
                letterSpacing: -0.19,
              }}
            >
              Following
            </T>
            <Box
              quiet
              style={{
                width: 44,
              }}
            />
          </Box>
          <Box
            style={{
              paddingHorizontal: 16,
            }}
          >
            <T
              style={{
                marginTop: 22,
                color: '#C8C8C8',
                fontSize: 16,
                lineHeight: 23.2,
              }}
            >
              The bell tells you the moment they post a night.
            </T>
            <T
              heading
              style={{
                marginTop: 30,
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Artists
            </T>
            <Box
              style={{
                marginTop: 4,
              }}
            >
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="Artist"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/artist-2.jpg"
                    at="50% 30%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_kaveh,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Kaveh
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Red Lamp, Sat
                    </T>
                  </Box>
                </Tap>
                {f_kaveh ? (
                  <Tap
                    label="Tell me when Kaveh announces a night"
                    onPress={bell_kaveh}
                    on={a_kaveh}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_kaveh,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_kaveh} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_kaveh}
                  on={f_kaveh}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_kaveh,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_kaveh,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_kaveh}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="61A"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/artist-1.jpg"
                    at="50% 30%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_ishaan,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Ishaan V
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Disco Inferno, 31 Dec
                    </T>
                  </Box>
                </Tap>
                {f_ishaan ? (
                  <Tap
                    label="Tell me when Ishaan V announces a night"
                    onPress={bell_ishaan}
                    on={a_ishaan}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_ishaan,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_ishaan} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_ishaan}
                  on={f_ishaan}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_ishaan,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_ishaan,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_ishaan}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="61B"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/artist-3.jpg"
                    at="50% 30%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_subrosa,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Sub Rosa
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Nothing yet
                    </T>
                  </Box>
                </Tap>
                {f_subrosa ? (
                  <Tap
                    label="Tell me when Sub Rosa announces a night"
                    onPress={bell_subrosa}
                    on={a_subrosa}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_subrosa,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_subrosa} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_subrosa}
                  on={f_subrosa}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_subrosa,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_subrosa,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_subrosa}
                  </T>
                </Tap>
              </Box>
            </Box>
            <T
              heading
              style={{
                marginTop: 30,
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Venues
            </T>
            <Box
              style={{
                marginTop: 4,
              }}
            >
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="VenueBasement"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-night-school.jpg"
                    at="50% 40%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_base,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      The Basement
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Red Lamp, Sat
                    </T>
                  </Box>
                </Tap>
                {f_base ? (
                  <Tap
                    label="Tell me when The Basement posts a night"
                    onPress={bell_base}
                    on={a_base}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_base,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_base} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_base}
                  on={f_base}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_base,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_base,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_base}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="VenueKila"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-gold-rush.jpg"
                    at="50% 30%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_kila,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Kila Hall
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Gold Rush, Sun
                    </T>
                  </Box>
                </Tap>
                {f_kila ? (
                  <Tap
                    label="Tell me when Kila Hall posts a night"
                    onPress={bell_kila}
                    on={a_kila}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_kila,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_kila} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_kila}
                  on={f_kila}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_kila,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_kila,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_kila}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-after-hours.jpg"
                    at="50% 40%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_bunker,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Bunker X
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Laser Church, Fri
                    </T>
                  </Box>
                </Box>
                {f_bunker ? (
                  <Tap
                    label="Tell me when Bunker X posts a night"
                    onPress={bell_bunker}
                    on={a_bunker}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_bunker,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_bunker} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_bunker}
                  on={f_bunker}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_bunker,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_bunker,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_bunker}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="VenueSubstation"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    at="50% 40%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_sub,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Substation
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      No Signal, Sun
                    </T>
                  </Box>
                </Tap>
                {f_sub ? (
                  <Tap
                    label="Tell me when Substation posts a night"
                    onPress={bell_sub}
                    on={a_sub}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_sub,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_sub} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_sub}
                  on={f_sub}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_sub,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_sub,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_sub}
                  </T>
                </Tap>
              </Box>
            </Box>
            <T
              heading
              style={{
                marginTop: 30,
                color: '#fff',
                fontSize: 22,
                lineHeight: 25.3,
                fontWeight: '600',
                letterSpacing: -0.26,
              }}
            >
              Hosts
            </T>
            <Box
              style={{
                marginTop: 4,
              }}
            >
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="Host"
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 56,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/crowd.jpg"
                    at="44% 22%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_circle,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      THE C1RCLE
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      No Signal, Sun
                    </T>
                  </Box>
                </Tap>
                {f_circle ? (
                  <Tap
                    label="Tell me when THE C1RCLE posts a night"
                    onPress={bell_circle}
                    on={a_circle}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_circle,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_circle} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_circle}
                  on={f_circle}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_circle,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_circle,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_circle}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-neon-district.jpg"
                    at="50% 0"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_dist,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      District Club
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Neon District, 31 Dec
                    </T>
                  </Box>
                </Box>
                {f_dist ? (
                  <Tap
                    label="Tell me when District Club posts a night"
                    onPress={bell_dist}
                    on={a_dist}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_dist,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_dist} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_dist}
                  on={f_dist}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_dist,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_dist,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_dist}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-house-of-afro-wide.jpg"
                    at="50% 10%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_afro,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      House of Afro
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Next: Fri, 25 Dec
                    </T>
                  </Box>
                </Box>
                {f_afro ? (
                  <Tap
                    label="Tell me when House of Afro posts a night"
                    onPress={bell_afro}
                    on={a_afro}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_afro,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_afro} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_afro}
                  on={f_afro}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_afro,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_afro,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_afro}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,.1)',
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-blue-hour.jpg"
                    at="50% 60%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_aqua,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Aqua Sundays
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Next: Sun, 27 Dec
                    </T>
                  </Box>
                </Box>
                {f_aqua ? (
                  <Tap
                    label="Tell me when Aqua Sundays posts a night"
                    onPress={bell_aqua}
                    on={a_aqua}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_aqua,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_aqua} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_aqua}
                  on={f_aqua}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_aqua,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_aqua,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_aqua}
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 8,
                  minHeight: 80,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Img
                    src="img/poster-midnight-club-wide.jpg"
                    at="50% 10%"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      filter: d_mid,
                      transition: 'filter .25s',
                    }}
                  />
                  <Box
                    style={{
                      flex: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        letterSpacing: -0.1,
                      }}
                    >
                      Midnight Club
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 2,
                        overflow: 'hidden',
                        color: '#B0B0B0',
                        fontSize: 15,
                      }}
                    >
                      Nothing coming up yet
                    </T>
                  </Box>
                </Box>
                {f_mid ? (
                  <Tap
                    label="Tell me when Midnight Club posts a night"
                    onPress={bell_mid}
                    on={a_mid}
                    role="switch"
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        transformOrigin: '50% 10%',
                        animation: ba_mid,
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="bellRing" size={22} color={bc_mid} />
                    </Box>
                  </Tap>
                ) : null}
                <Tap
                  onPress={t_mid}
                  on={f_mid}
                  style={{
                    height: 44,
                    borderRadius: 22,
                    width: 112,
                    background: fb_mid,
                    transition: 'background .2s,color .2s',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: fc_mid,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {fl_mid}
                  </T>
                </Tap>
              </Box>
            </Box>
          </Box>
        </Scroll>
      </Page>
    );
  }
}
