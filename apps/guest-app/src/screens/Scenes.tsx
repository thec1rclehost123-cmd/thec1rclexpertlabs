import { Screen } from '@/screens/Screen';
import { Settings } from '@/screens/Settings';
import { Box, Grid, Icon, Img, Page, Scroll, T, Tap, safeTop, screenWidth } from '@/ui';

import type { Sample } from '@/data/demo';

/** 46 Your scenes */
export class Scenes extends Screen {
  override state = {
    on: {
      techno: true,
      afro: true,
    },
    g: {
      'techno:Melodic techno': true,
    },
    saved: false,
  };
  renderVals() {
    const s: Sample = this.state;
    const N: Sample = {
      bolly: 'Bollywood',
      techno: 'Techno',
      hiphop: 'Hip-hop',
      afro: 'Afrobeats',
      live: 'Live music',
    };
    const picked: Sample = Object.keys(N).filter((k) => s.on[k]);
    const v: Sample = {};
    Object.keys(N).forEach((k) => {
      const on = !!s.on[k];
      v['on_' + k] = on;
      v['f_' + k] = on ? 'none' : 'grayscale(1) brightness(.45)';
      v['b_' + k] = on ? '#fff' : 'rgba(0,0,0,.35)';
      v['r_' + k] = on ? '#fff' : 'rgba(255,255,255,.7)';
      v['go_' + k] = () =>
        this.setState({
          on: {
            ...s.on,
            [k]: !on,
          },
        });
    });
    const n = picked.length;
    v.none = !n;
    v.cbg = n ? '#FF6B3F' : '#262626';
    v.cc = n ? '#000' : '#A8A8A8';
    v.cta = n ? 'Save' : 'Pick at least one';
    v.list =
      n > 2
        ? N[picked[0]] + ', ' + N[picked[1]] + ' and ' + (n - 2) + ' more'
        : picked.map((k: Sample) => N[k]).join(', ');
    v.save = () =>
      n &&
      this.setState({
        saved: true,
      });
    v.saved = s.saved;
    const G: Sample = {
      bolly: ['Bollywood remix', 'Punjabi', 'Retro Bollywood'],
      techno: ['Melodic techno', 'Hard techno', 'Minimal', 'Industrial'],
      hiphop: ['Desi hip-hop', 'Trap', 'R&B', 'Grime'],
      afro: ['Amapiano', 'Afro house', 'Dancehall', 'Reggaeton'],
      live: ['Live band', 'Indie', 'Rock', 'Jazz'],
    };
    const sg: Sample = s.g || {};
    v.groups = picked.map((k: Sample) => {
      const chips = G[k].map((label: Sample) => {
        const id = k + ':' + label;
        const on = !!sg[id];
        return {
          label,
          on,
          bg: on ? '#fff' : '#161616',
          fg: on ? '#000' : '#fff',
          ring: on ? '#fff' : 'rgba(255,255,255,.16)',
          go: () =>
            this.setState({
              g: {
                ...sg,
                [id]: !on,
              },
            }),
        };
      });
      const c = chips.filter((x: Sample) => x.on).length;
      return {
        name: N[k],
        chips,
        note: c ? c + ' picked' : 'All of it',
      };
    });
    v.hasGroups = picked.length > 0;
    return v;
  }
  override render() {
    const {
      b_afro,
      b_bolly,
      b_hiphop,
      b_live,
      b_techno,
      cbg,
      cc,
      cta,
      f_afro,
      f_bolly,
      f_hiphop,
      f_live,
      f_techno,
      go_afro,
      go_bolly,
      go_hiphop,
      go_live,
      go_techno,
      groups,
      hasGroups,
      list,
      none,
      on_afro,
      on_bolly,
      on_hiphop,
      on_live,
      on_techno,
      r_afro,
      r_bolly,
      r_hiphop,
      r_live,
      r_techno,
      save,
      saved,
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
            paddingBottom: 130,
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
              label="Back to settings"
              to="Settings"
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
              Your scenes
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
              paddingTop: 24,
              paddingHorizontal: 16,
            }}
          >
            <T
              heading
              style={{
                color: '#fff',
                fontSize: 28,
                lineHeight: 31.4,
                fontWeight: '600',
                letterSpacing: -0.34,
              }}
            >
              What do you go out for?
            </T>
            <T
              style={{
                marginTop: 8,
                color: '#C8C8C8',
                fontSize: 16,
                lineHeight: 23.2,
              }}
            >
              Pick as many as you like. For you on Explore follows these.
            </T>
            <Grid
              cols={2}
              gap={10}
              style={{
                marginTop: 22,
              }}
            >
              <Tap
                label="Bollywood"
                span={99}
                onPress={go_bolly}
                on={on_bolly}
                role="checkbox"
                style={{
                  width: screenWidth() - 32,
                  height: 148,
                  borderRadius: 24,
                  overflow: 'hidden',
                  backgroundColor: '#C4005F',
                  justifyContent: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    filter: f_bolly,
                    transition: 'filter .35s ease-out',
                  }}
                >
                  <Img
                    src="img/poster-disco-inferno.jpg"
                    at="50% 12%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#C4005F',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 10,
                      borderRadius: 16,
                      borderWidth: 5,
                      borderColor: '#FFE08A',
                      borderStyle: 'dotted',
                      filter: 'drop-shadow(0 0 5px #FFB300)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#FFE9B0',
                        textAlign: 'left',
                        lineHeight: 62.7,
                        fontFamily: 'YatraOne',
                        fontSize: 66,
                        textShadow: '0 4px 0 #6B0034',
                        flexShrink: 1,
                      }}
                    >
                      Bollywood
                    </T>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: b_bolly,
                    transition: 'background .2s',
                    flexDirection: 'row',
                    borderWidth: 2,
                    borderColor: r_bolly,
                  }}
                >
                  {on_bolly ? (
                    <Box
                      style={{
                        animation: 'pop2 .3s ease-out both',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="check" size={18} color="#000" weight={3} />
                    </Box>
                  ) : null}
                </Box>
              </Tap>
              <Tap
                label="Techno"
                onPress={go_techno}
                on={on_techno}
                role="checkbox"
                style={{
                  width: (screenWidth() - 42) / 2,
                  height: 174,
                  borderRadius: 24,
                  overflow: 'hidden',
                  backgroundColor: '#00A63F',
                  justifyContent: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    filter: f_techno,
                    transition: 'filter .35s ease-out',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#00A63F',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'left',
                        lineHeight: 25.7,
                        fontFamily: 'Syncopate',
                        fontSize: 27,
                        fontWeight: '700',
                        letterSpacing: -1.62,
                        flexShrink: 1,
                      }}
                    >
                      TECHNO
                    </T>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: b_techno,
                    transition: 'background .2s',
                    flexDirection: 'row',
                    borderWidth: 2,
                    borderColor: r_techno,
                  }}
                >
                  {on_techno ? (
                    <Box
                      style={{
                        animation: 'pop2 .3s ease-out both',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="check" size={18} color="#000" weight={3} />
                    </Box>
                  ) : null}
                </Box>
              </Tap>
              <Tap
                label="Hip-hop"
                onPress={go_hiphop}
                on={on_hiphop}
                role="checkbox"
                style={{
                  width: (screenWidth() - 42) / 2,
                  height: 174,
                  borderRadius: 24,
                  overflow: 'hidden',
                  backgroundColor: '#7B2BFF',
                  justifyContent: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    filter: f_hiphop,
                    transition: 'filter .35s ease-out',
                  }}
                >
                  <Img
                    src="img/crowd.jpg"
                    at="50% 30%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#7B2BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-7deg)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'left',
                        lineHeight: 49.4,
                        fontFamily: 'SedgwickAveDisplay',
                        fontSize: 52,
                        flexShrink: 1,
                      }}
                    >
                      Hip-hop
                    </T>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: b_hiphop,
                    transition: 'background .2s',
                    flexDirection: 'row',
                    borderWidth: 2,
                    borderColor: r_hiphop,
                  }}
                >
                  {on_hiphop ? (
                    <Box
                      style={{
                        animation: 'pop2 .3s ease-out both',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="check" size={18} color="#000" weight={3} />
                    </Box>
                  ) : null}
                </Box>
              </Tap>
              <Tap
                label="Afrobeats"
                onPress={go_afro}
                on={on_afro}
                role="checkbox"
                style={{
                  width: (screenWidth() - 42) / 2,
                  height: 174,
                  borderRadius: 24,
                  overflow: 'hidden',
                  backgroundColor: '#FF7A00',
                  justifyContent: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    filter: f_afro,
                    transition: 'filter .35s ease-out',
                  }}
                >
                  <Img
                    src="img/poster-gold-rush.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#FF7A00',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                    }}
                  >
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 48,
                        lineHeight: 40.8,
                        flexShrink: 1,
                      }}
                    >
                      Afro
                    </T>
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 48,
                        lineHeight: 40.8,
                        flexShrink: 1,
                      }}
                    >
                      beats
                    </T>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: b_afro,
                    transition: 'background .2s',
                    flexDirection: 'row',
                    borderWidth: 2,
                    borderColor: r_afro,
                  }}
                >
                  {on_afro ? (
                    <Box
                      style={{
                        animation: 'pop2 .3s ease-out both',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="check" size={18} color="#000" weight={3} />
                    </Box>
                  ) : null}
                </Box>
              </Tap>
              <Tap
                label="Live music"
                onPress={go_live}
                on={on_live}
                role="checkbox"
                style={{
                  width: (screenWidth() - 42) / 2,
                  height: 174,
                  borderRadius: 24,
                  overflow: 'hidden',
                  backgroundColor: '#006BFF',
                  justifyContent: 'center',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    filter: f_live,
                    transition: 'filter .35s ease-out',
                  }}
                >
                  <Img
                    src="img/poster-blue-hour.jpg"
                    at="50% 60%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#006BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'scaleY(1.25)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#D9F2FF',
                        textAlign: 'left',
                        lineHeight: 87.4,
                        fontFamily: 'Anton',
                        fontSize: 92,
                        flexShrink: 1,
                      }}
                    >
                      LIVE
                    </T>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 12,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: b_live,
                    transition: 'background .2s',
                    flexDirection: 'row',
                    borderWidth: 2,
                    borderColor: r_live,
                  }}
                >
                  {on_live ? (
                    <Box
                      style={{
                        animation: 'pop2 .3s ease-out both',
                        flexDirection: 'row',
                      }}
                    >
                      <Icon name="check" size={18} color="#000" weight={3} />
                    </Box>
                  ) : null}
                </Box>
              </Tap>
            </Grid>
            {hasGroups ? (
              <Box
                style={{
                  marginTop: 34,
                }}
              >
                <T
                  heading
                  style={{
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  Narrow it down
                </T>
                <T
                  style={{
                    marginTop: 8,
                    color: '#C8C8C8',
                    fontSize: 16,
                    lineHeight: 23.2,
                  }}
                >
                  Optional. Leave a scene with nothing picked and you get all of it.
                </T>
                {groups.map((g: Sample, i: Sample) => (
                  <Box
                    key={i}
                    label={`${g.name} genres`}
                    style={{
                      marginTop: 22,
                    }}
                  >
                    <Box
                      style={{
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        heading
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 17,
                          fontWeight: '600',
                          letterSpacing: -0.1,
                        }}
                      >
                        {g.name}
                      </T>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#A8A8A8',
                          fontSize: 14,
                        }}
                      >
                        {g.note}
                      </T>
                    </Box>
                    <Box
                      style={{
                        flexWrap: 'wrap',
                        gap: 8,
                        marginTop: 12,
                        flexDirection: 'row',
                      }}
                    >
                      {g.chips.map((c: Sample, i: Sample) => (
                        <Tap
                          key={i}
                          onPress={c.go}
                          on={c.on}
                          role="checkbox"
                          style={{
                            height: 44,
                            paddingHorizontal: 16,
                            borderRadius: 22,
                            background: c.bg,
                            boxShadow: `inset 0 0 0 1px ${c.ring}`,
                            alignItems: 'center',
                            gap: 6,
                            transition: 'background .2s,color .2s',
                            flexDirection: 'row',
                          }}
                        >
                          {c.on ? (
                            <Icon
                              name="check"
                              size={16}
                              color={c.fg}
                              weight={3}
                              style={{
                                animation: 'pop2 .3s ease-out both',
                              }}
                            />
                          ) : null}
                          <T
                            style={{
                              color: c.fg,
                              fontSize: 15,
                              fontWeight: '600',
                              flexShrink: 1,
                            }}
                          >
                            {c.label}
                          </T>
                        </Tap>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Box>
            ) : null}
          </Box>
        </Scroll>
        <Box
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingVertical: 34,
            paddingHorizontal: 16,
            background: 'linear-gradient(180deg,rgba(0,0,0,0),#000 36%)',
            pointerEvents: 'box-none',
          }}
        >
          <Tap
            onPress={save}
            disabled={none === 'true'}
            style={{
              pointerEvents: 'auto',
              width: '100%',
              height: 64,
              borderRadius: 32,
              background: cbg,
              transition: 'background .2s,color .2s',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <T
              style={{
                color: cc,
                fontSize: 19,
                fontWeight: '600',
              }}
            >
              {cta}
            </T>
          </Tap>
        </Box>
        {saved ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 60,
              backgroundColor: '#000',
              animation: 'fade2 .2s ease-out both',
            }}
          >
            <Settings scenes={list} />
          </Scroll>
        ) : null}
      </Page>
    );
  }
}
