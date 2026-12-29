import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Page, T, Tap, Toast, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 30 Settings */
export class Settings extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => this.toast('THE C1RCLE is only in Pune for now');
    return v;
  }
  _rvF() {
    const p: Sample = this.props;
    const g = (k: Sample, d: Sample) => {
      if (p[k] && demo.get(k) !== p[k]) demo.set(k, p[k]);
      return demo.get(k) || d;
    };
    return {
      name: p.name || demo.me()?.name || 'Aayush',
      phone: g('phone', 'Ends in 210'),
      email: g('email', 'aayush@example.com'),
      scenes: g('scenes', 'Techno, Afrobeats'),
      signin: g('signin', 'Google'),
    };
  }
  override render() {
    const { email, fx0, name, phone, scenes, signin, toastKey, toastOn, toastT }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page scroll pinned={toastOn ? <Toast key={toastKey} text={toastT} /> : null}>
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
              backgroundColor: 'rgba(255,255,255,.1)',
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
            Settings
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
            paddingBottom: 40,
            gap: 30,
          }}
        >
          <Tap
            to="EditProfile"
            style={{
              overflow: 'hidden',
              alignItems: 'center',
              gap: 16,
              paddingVertical: 18,
              paddingHorizontal: 16,
              borderRadius: 24,
              backgroundColor: '#121212',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.06)',
              flexDirection: 'row',
            }}
          >
            <Img
              src="img/person-aayush.jpg"
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                boxShadow: '0 0 0 2px #FF4400',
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
                  fontSize: 22,
                  fontWeight: '600',
                  letterSpacing: -0.26,
                }}
              >
                {name}
              </T>
              <T
                style={{
                  marginTop: 3,
                  color: '#A8A8A8',
                  fontSize: 15,
                  fontWeight: '500',
                }}
              >
                Edit profile and photo
              </T>
            </Box>
            <Box>
              <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
            </Box>
          </Tap>
          <Box>
            <T
              heading
              style={{
                marginHorizontal: 6,
                marginBottom: 10,
                color: '#8C8C8C',
                fontSize: 15,
                fontWeight: '600',
              }}
            >
              Account
            </T>
            <Box
              style={{
                borderRadius: 22,
                backgroundColor: '#121212',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.06)',
                overflow: 'hidden',
              }}
            >
              <Tap
                to="ChangePhone"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#2FC6B6,#149E90)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="phone" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Phone
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  {phone}
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="49A"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#4C8DFF,#2F6BE0)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="envelope" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Email
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  {email}
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="SignInWith"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#FF5C93,#D93A72)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="key" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Sign in with
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  {signin}
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="Orders"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#FFB938,#E8930C)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="receipt" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Orders and invoices
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
              </Tap>
            </Box>
          </Box>
          <Box>
            <T
              heading
              style={{
                marginHorizontal: 6,
                marginBottom: 10,
                color: '#8C8C8C',
                fontSize: 15,
                fontWeight: '600',
              }}
            >
              Preferences
            </T>
            <Box
              style={{
                borderRadius: 22,
                backgroundColor: '#121212',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.06)',
                overflow: 'hidden',
              }}
            >
              <Tap
                to="NotificationChoices"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#FF6A33,#E03A00)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="bell" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Notifications
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="Privacy"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#34C77B,#1E9E5A)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="shield" size={20} weight={1.9} />
                </Box>
                <T
                  style={{
                    flex: 1,
                    paddingRight: 8,
                    boxSizing: 'content-box',
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Privacy and safety
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  Friends see you
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                onPress={fx0}
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#4C8DFF,#2F6BE0)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="pin" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  City
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  Pune
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="Scenes"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#B07CFF,#8052E0)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="music" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flexGrow: 1,
                    flexShrink: 0,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Your scenes
                </T>
                <T
                  lines={1}
                  style={{
                    overflow: 'hidden',
                    maxWidth: 156,
                    flexShrink: 1,
                    color: '#8C8C8C',
                    textAlign: 'left',
                    fontSize: 15,
                  }}
                >
                  {scenes}
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
              </Tap>
            </Box>
          </Box>
          <Box>
            <T
              heading
              style={{
                marginHorizontal: 6,
                marginBottom: 10,
                color: '#8C8C8C',
                fontSize: 15,
                fontWeight: '600',
              }}
            >
              Help
            </T>
            <Box
              style={{
                borderRadius: 22,
                backgroundColor: '#121212',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.06)',
                overflow: 'hidden',
              }}
            >
              <Tap
                to="Help"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#FFB938,#E8930C)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="help" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Help centre
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 66,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,.07)',
                  }}
                />
              </Tap>
              <Tap
                to="Policies"
                style={{
                  width: '100%',
                  minHeight: 60,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'linear-gradient(160deg,#7A7A7A,#555)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22)',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="page" size={20} weight={1.9} />
                </Box>
                <T
                  lines={1}
                  style={{
                    flex: 1,
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 17,
                    fontWeight: '500',
                    letterSpacing: -0.07,
                  }}
                >
                  Policies
                </T>
                <Icon name="forward" size={16} color="#6E6E6E" weight={2.2} />
              </Tap>
            </Box>
          </Box>
          <Box
            style={{
              alignItems: 'center',
            }}
          >
            <Tap
              to="LogOut"
              style={{
                width: '100%',
                height: 56,
                borderRadius: 28,
                backgroundColor: '#1A1A1A',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.08)',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                flexDirection: 'row',
              }}
            >
              <Icon name="signOut" size={20} weight={1.9} />
              <T
                style={{
                  color: '#fff',
                  fontSize: 17,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                Log out
              </T>
            </Tap>
            <Tap
              to="DeleteAccount"
              style={{
                marginTop: 8,
                minHeight: 44,
                paddingHorizontal: 16,
                alignItems: 'center',
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <T
                style={{
                  color: '#FF8A66',
                  fontSize: 15,
                  fontWeight: '500',
                  flexShrink: 1,
                }}
              >
                Delete account
              </T>
            </Tap>
            <T
              style={{
                marginTop: 10,
                color: '#6E6E6E',
                fontSize: 14,
              }}
            >
              THE C1RCLE, version 1.0
            </T>
          </Box>
        </Box>
      </Page>
    );
  }
}
