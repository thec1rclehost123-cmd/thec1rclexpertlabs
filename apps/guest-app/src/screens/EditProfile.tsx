import { demo } from '@/data/demo';
import { Profile } from '@/screens/Profile';
import { Screen } from '@/screens/Screen';
import { Box, Field, Icon, Img, Page, Scroll, Shade, T, Tap, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 45 Edit profile */
export class EditProfile extends Screen {
  ME = demo.me() || {
    name: 'Aayush',
    bio: 'Front left, next to the speaker.',
  };
  override state = {
    name: this.ME.name,
    bio: this.ME.bio,
    insta: 'aayush.out',
    pics: false,
    leaving: false,
    saved: false,
  };
  renderVals() {
    const s = this.state;
    const set =
      (k: Sample, f = (x: Sample) => x) =>
      (text: Sample) =>
        this.setState({
          [k]: f(text),
        });
    const changed = s.name !== this.ME.name || s.bio !== this.ME.bio || s.insta !== 'aayush.out';
    const ok = !!s.name.trim();
    const go = () => {
      if (changed && ok) {
        demo.setMe({
          name: s.name.trim(),
          bio: s.bio,
        });
        this.setState({
          saved: true,
          leaving: false,
        });
      }
    };
    return {
      name: s.name,
      bio: s.bio,
      insta: s.insta,
      left: 80 - s.bio.length + ' left',
      setName: set('name'),
      setBio: set('bio', (x) => x.slice(0, 80)),
      setInsta: set('insta', (x) =>
        x
          .replace(/[^a-zA-Z0-9._]/g, '')
          .slice(0, 30)
          .toLowerCase(),
      ),
      cant: !(changed && ok),
      sbg: changed && ok ? '#FF6B3F' : '#262626',
      sc: changed && ok ? '#000' : '#A8A8A8',
      save: go,
      photo: () =>
        this.setState({
          pics: true,
        }),
      pics: s.pics,
      dim: s.pics ? 'brightness(.7)' : 'none',
      shut: () =>
        this.setState({
          pics: false,
          leaving: false,
        }),
      leave: () =>
        changed
          ? this.setState({
              leaving: true,
            })
          : this.props.back
            ? this.props.back()
            : null,
      leaving: s.leaving,
      clean: !changed,
      dirty: changed,
      saved: s.saved,
      me: {
        name: s.name.trim(),
        bio: s.bio,
      },
    };
  }
  override render() {
    const {
      bio,
      cant,
      clean,
      dim,
      dirty,
      insta,
      leave,
      leaving,
      left,
      me,
      name,
      photo,
      pics,
      save,
      saved,
      sbg,
      sc,
      setBio,
      setInsta,
      setName,
      shut,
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
            {clean ? (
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
            ) : null}
            {dirty ? (
              <Tap
                label="Back to my profile"
                onPress={leave}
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
            ) : null}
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
              Edit profile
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
            <Box
              style={{
                alignItems: 'center',
                marginTop: 24,
              }}
            >
              <Tap
                label="Change your photo"
                onPress={photo}
                style={{
                  width: 124,
                  height: 124,
                  borderRadius: '50%',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Img
                  src="img/person-aayush.jpg"
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: '50%',
                    position: 'absolute',
                    left: 6,
                    top: 6,
                    filter: dim,
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    borderWidth: 3,
                    borderColor: '#FF4400',
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 2,
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    backgroundColor: '#fff',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 0 4px #000',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="camera" size={20} color="#000" />
                </Box>
              </Tap>
            </Box>
            <Box
              style={{
                marginTop: 22,
              }}
            >
              <T
                style={{
                  marginBottom: 8,
                  color: '#C8C8C8',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Name
              </T>
              <Box
                style={{
                  alignItems: 'center',
                  minHeight: 56,
                  borderRadius: 18,
                  backgroundColor: '#1A1A1A',
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <Field
                  label="Name"
                  placeholderColor="#8C8C8C"
                  maxLength={30}
                  value={name}
                  onChange={setName}
                  style={{
                    flex: 1,
                    height: 56,
                    color: '#fff',
                    fontSize: 17,
                  }}
                />
              </Box>
            </Box>
            <Box
              style={{
                marginTop: 22,
              }}
            >
              <T
                style={{
                  marginBottom: 8,
                  color: '#C8C8C8',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Bio
              </T>
              <Box
                style={{
                  minHeight: 56,
                  borderRadius: 18,
                  backgroundColor: '#1A1A1A',
                  alignItems: 'flex-start',
                  paddingVertical: 14,
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <Field
                  label="Bio"
                  placeholderColor="#8C8C8C"
                  maxLength={80}
                  value={bio}
                  onChange={setBio}
                  multiline
                  style={{
                    flex: 1,
                    color: '#fff',
                    fontSize: 17,
                    lineHeight: 23.8,
                  }}
                />
              </Box>
              <T
                style={{
                  marginTop: 8,
                  marginRight: 4,
                  color: '#A0A0A0',
                  textAlign: 'right',
                  fontSize: 14,
                }}
              >
                {left}
              </T>
            </Box>
            <Box
              style={{
                marginTop: 22,
              }}
            >
              <T
                style={{
                  marginBottom: 8,
                  color: '#C8C8C8',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Instagram
              </T>
              <Box
                style={{
                  alignItems: 'center',
                  minHeight: 56,
                  borderRadius: 18,
                  backgroundColor: '#1A1A1A',
                  paddingHorizontal: 18,
                  gap: 10,
                  flexDirection: 'row',
                }}
              >
                <Box quiet>
                  <Icon name="instagram" size={20} color="#B0B0B0" />
                </Box>
                <Field
                  label="Instagram username"
                  placeholderColor="#8C8C8C"
                  autoCapitalize="none"
                  placeholder="Add your Instagram"
                  value={insta}
                  onChange={setInsta}
                  style={{
                    flex: 1,
                    height: 56,
                    color: '#fff',
                    fontSize: 17,
                  }}
                />
              </Box>
              <T
                style={{
                  marginTop: 8,
                  marginLeft: 4,
                  color: '#A0A0A0',
                  fontSize: 15,
                }}
              >
                Only friends see this. Change it in Privacy and safety.
              </T>
            </Box>
            <Box
              style={{
                marginTop: 22,
              }}
            >
              <T
                style={{
                  marginBottom: 8,
                  color: '#C8C8C8',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Birthday
              </T>
              <Box
                style={{
                  alignItems: 'center',
                  minHeight: 56,
                  borderRadius: 18,
                  backgroundColor: '#1A1A1A',
                  paddingHorizontal: 18,
                  justifyContent: 'space-between',
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    flexShrink: 1,
                    color: '#C8C8C8',
                    fontSize: 17,
                  }}
                >
                  12 March 2004
                </T>
                <Box quiet>
                  <Icon name="lock" size={20} color="#C8C8C8" />
                </Box>
              </Box>
              <T
                style={{
                  marginTop: 8,
                  marginLeft: 4,
                  color: '#A0A0A0',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                Used for event age limits. Door staff check your ID. Ask us in the Help centre if
                it’s wrong.
              </T>
            </Box>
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
            disabled={cant === 'true'}
            style={{
              pointerEvents: 'auto',
              width: '100%',
              height: 64,
              borderRadius: 32,
              background: sbg,
              transition: 'background .2s,color .2s',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <T
              style={{
                color: sc,
                fontSize: 19,
                fontWeight: '600',
              }}
            >
              Save
            </T>
          </Tap>
        </Box>
        {pics ? (
          <>
            <Shade
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
                zIndex: 30,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Your photo"
              role="dialog"
              style={{
                position: 'absolute',
                zIndex: 31,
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
                  marginTop: 14,
                }}
              >
                <Tap
                  onPress={shut}
                  style={{
                    width: '100%',
                    minHeight: 60,
                    paddingVertical: 8,
                    alignItems: 'center',
                    gap: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="camera" size={22} />
                  <T
                    style={{
                      flex: 1,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    Take a photo
                  </T>
                </Tap>
                <Tap
                  onPress={shut}
                  style={{
                    width: '100%',
                    minHeight: 60,
                    paddingVertical: 8,
                    alignItems: 'center',
                    gap: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(255,255,255,.12)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="photo" size={22} />
                  <T
                    style={{
                      flex: 1,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    Choose from your photos
                  </T>
                </Tap>
                <Tap
                  onPress={shut}
                  style={{
                    width: '100%',
                    minHeight: 60,
                    paddingVertical: 8,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="bin" size={22} />
                  <T
                    style={{
                      flex: 1,
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                      letterSpacing: -0.07,
                    }}
                  >
                    Remove photo
                  </T>
                </Tap>
              </Box>
              <Tap
                onPress={shut}
                style={{
                  width: '100%',
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: '#262626',
                  marginTop: 16,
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
            </Box>
          </>
        ) : null}
        {leaving ? (
          <>
            <Shade
              onPress={shut}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
                zIndex: 30,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Unsaved changes"
              role="dialog"
              style={{
                position: 'absolute',
                zIndex: 31,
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
                Keep your changes?
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                You haven’t saved them yet.
              </T>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={save}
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
                    Save
                  </T>
                </Tap>
                <Tap
                  to="Profile"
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
                    Throw them away
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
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
            <Profile me={me} />
          </Scroll>
        ) : null}
      </Page>
    );
  }
}
