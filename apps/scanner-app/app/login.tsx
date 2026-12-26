import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import {
  changePassword as changePasswordRequest,
  fetchMyOrganizations,
  login as loginRequest,
} from '@/api/scannerApiClient';
import { notifyAuthStateChanged } from '@/auth/authState';
import { setStaffSession } from '@/auth/staffAuth';
import {
  bindOrganizationId,
  chooseOrganization,
  getBoundOrganizationId,
  getConfiguredOrganizationId,
  type OrganizationChoice,
} from '@/auth/venueBinding';
import { GalaTextInput } from '@/components/GalaTextInput';
import { SplitButton } from '@/components/SplitButton';
import { LoginHero } from '@/features/auth/LoginHero';
import { SetPasswordPanel } from '@/features/auth/SetPasswordPanel';
import { colors, typography } from '@/theme/tokens';

/**
 * Login, transcribed from the `isLogin` block in
 * ui_example/claude_design_ui/Circle Scanner.html (lines 220-281). The form's
 * measurements have a line in that markup; none are estimated.
 *
 * The reference only draws a phone. Wider screens keep the same pieces but
 * stop them stretching: the form is capped at FORM_MAX_WIDTH, and from
 * SPLIT_MIN_WIDTH up the hero moves beside the form instead of above it.
 */

const FORM_MAX_WIDTH = 480;
const SPLIT_MIN_WIDTH = 900;

export default function LoginScreen(): React.JSX.Element {
  const { width: windowWidth } = useWindowDimensions();
  const isSplit = windowWidth >= SPLIT_MIN_WIDTH;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Null while still reading; the field below only appears if this handset
  // has never been bound to a venue. See src/auth/venueBinding.ts.
  const [boundOrganizationId, setBoundOrganizationId] = useState<string | null>(null);
  const [organizationIdDraft, setOrganizationIdDraft] = useState('');
  // Set when the account is a member of more than one venue, so the staffer
  // picks instead of the app guessing (see chooseOrganization).
  const [choices, setChoices] = useState<OrganizationChoice | null>(null);
  // Credentials held only between the "pick a venue" prompt and the tap.
  const [pendingSession, setPendingSession] = useState<Awaited<
    ReturnType<typeof loginRequest>
  > | null>(null);
  // Set when the account signed in on its emailed temporary password. The
  // gateway refuses everything else until a new password is saved, so the
  // screen holds here (in memory only) and asks for one.
  const [rotation, setRotation] = useState<{
    readonly response: Awaited<ReturnType<typeof loginRequest>>;
    readonly temporaryPassword: string;
  } | null>(null);

  useEffect(() => {
    void getBoundOrganizationId()
      .then(setBoundOrganizationId)
      .catch(() => {
        // Unreadable storage is a valid state, not a crash: fall through to
        // asking for the venue id.
        setBoundOrganizationId(null);
      });
  }, []);

  const needsVenueSetup = boundOrganizationId === null;

  /** Bind the venue and open the staff session, then let the layout route on. */
  const completeSignIn = async (
    response: Awaited<ReturnType<typeof loginRequest>>,
    organizationId: string,
    shouldBind: boolean,
  ): Promise<void> => {
    if (shouldBind) {
      await bindOrganizationId(organizationId);
    }
    setStaffSession({
      accessToken: response.accessToken,
      organizationId,
      user: response.user,
      expiresAt: response.expiresAt,
    });
    // Not router.replace: the root layout owns navigation post-login,
    // driven by the auth state this notifies it to re-check. A direct
    // replace() here raced the root layout's own stale-state redirect —
    // pathname would change to the target before the async pairing/
    // session check caught up, so the OLD 'logged_out' state's redirect
    // fired first and bounced straight back to /login despite a 200.
    notifyAuthStateChanged();
  };

  /**
   * Everything after a fully valid sign-in: discover the venue, bind it, open
   * the staff session. Shared by the normal login and by "password saved".
   */
  const continueSignIn = async (
    response: Awaited<ReturnType<typeof loginRequest>>,
  ): Promise<void> => {
    // Always ask the backend which venues this account belongs to, even
    // when a venue is already known. It is one cheap GET, and it is the
    // only way to tell a valid binding from a stale one: a handset bound
    // for a previous account would otherwise pin every call to a venue
    // this user cannot see, and the backend answers that with an empty
    // list rather than an error — the exact silent failure this
    // discovery exists to remove.
    const memberships = await fetchMyOrganizations(response.accessToken);
    const memberIds = new Set(memberships.map((organization) => organization.id));
    const configured = getConfiguredOrganizationId();

    // An operator pin is never silently overridden. A build pointed at a
    // venue the signed-in account cannot access is a deployment mistake,
    // and quietly pointing the scanner somewhere else would hide it.
    if (configured !== null && !memberIds.has(configured)) {
      setError(
        'This build is pinned to a venue your account cannot access. Check EXPO_PUBLIC_ORGANIZATION_ID.',
      );
      return;
    }

    const known = configured ?? boundOrganizationId ?? organizationIdDraft.trim();
    // Config, binding and a typed id are all only honoured when this
    // account is genuinely a member; anything else falls through to
    // discovery below.
    if (known.length > 0 && memberIds.has(known)) {
      await completeSignIn(response, known, needsVenueSetup);
      return;
    }

    const choice = chooseOrganization(memberships);
    if (choice.kind === 'ambiguous') {
      // Hold the credentials so tapping a venue finishes the sign-in
      // without a second round trip. Not persisted: a dead app must
      // not leave a usable access token lying in memory.
      setPendingSession(response);
      setChoices(choice);
      setError('This account works for more than one venue. Pick the one this handset is at.');
      return;
    }
    if (choice.kind === 'none') {
      setError('This account is not a member of any venue yet. Ask a venue owner to invite you.');
      return;
    }
    await completeSignIn(response, choice.organizationId, true);
  };

  const handleLogin = (): void => {
    if (email.length === 0 || password.length === 0) {
      setError('Enter your email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    void loginRequest(email.trim(), password)
      .then(async (response) => {
        if (response.user.mustChangePassword === true) {
          // Hold at the password step; nothing is stored or bound yet.
          setRotation({ response, temporaryPassword: password });
          setPassword('');
          return;
        }
        await continueSignIn(response);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Sign-in failed.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  /** Saves the new password, then carries on exactly as a normal sign-in would. */
  const handleSetPassword = async (newPassword: string): Promise<void> => {
    const current = rotation;
    if (current === null) return;
    const fresh = await changePasswordRequest(
      current.response.accessToken,
      current.temporaryPassword,
      newPassword,
    );
    setRotation(null);
    setError(null);
    setLoading(true);
    void continueSignIn(fresh)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Sign-in failed.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleCancelSetPassword = (): void => {
    setRotation(null);
    setPassword('');
    setError(null);
  };

  const handleSelectOrganization = (organizationId: string): void => {
    const pending = pendingSession;
    setChoices(null);
    setPendingSession(null);
    if (pending === null) {
      // Credentials expired between the prompt and the tap — start over
      // rather than opening a session we can no longer prove.
      setError('Your sign-in expired. Please log in again.');
      return;
    }
    setError(null);
    setLoading(true);
    void completeSignIn(pending, organizationId, true)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Sign-in failed.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <View style={[styles.screen, isSplit && styles.screenSplit]}>
      {/* The ScrollView and form keep the same position in the tree in both
          layouts, so resizing the window never clears a half-typed password. */}
      {isSplit ? <LoginHero split columnMaxWidth={FORM_MAX_WIDTH} /> : null}
      <ScrollView
        style={isSplit ? styles.formPane : null}
        contentContainerStyle={[styles.container, isSplit && styles.containerSplit]}
      >
        {isSplit ? null : <LoginHero split={false} columnMaxWidth={FORM_MAX_WIDTH} />}

        <View style={styles.formColumn}>
          {rotation !== null ? (
            <SetPasswordPanel
              email={rotation.response.user.email}
              temporaryPassword={rotation.temporaryPassword}
              onSubmit={handleSetPassword}
              onCancel={handleCancelSetPassword}
            />
          ) : (
            <View style={styles.form}>
              <Text style={styles.intro}>
                Sign in with your staff account to scan tickets and run the door.
              </Text>

              <GalaTextInput
                label="EMAIL"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="you@example.com"
                surface
              />

              <GalaTextInput
                label="PASSWORD"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                surface
                style={styles.passwordInput}
                accessory={
                  <Pressable
                    onPress={() => {
                      setShowPassword((show) => !show);
                    }}
                    style={styles.showButton}
                  >
                    <Text style={styles.showButtonLabel}>{showPassword ? 'HIDE' : 'SHOW'}</Text>
                  </Pressable>
                }
              />

              {choices?.kind === 'ambiguous' ? (
                <View style={styles.venueChoices}>
                  <Text style={styles.venueChoicesLabel}>WHICH VENUE IS THIS HANDSET AT?</Text>
                  {choices.organizations.map((organization) => (
                    <Pressable
                      key={organization.id}
                      style={styles.venueChoice}
                      onPress={() => {
                        handleSelectOrganization(organization.id);
                      }}
                    >
                      <Text style={styles.venueChoiceName}>{organization.name}</Text>
                      <Text style={styles.venueChoiceMeta}>{organization.role.toUpperCase()}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {needsVenueSetup ? (
                <GalaTextInput
                  label="ORGANIZATION ID · OPTIONAL"
                  value={organizationIdDraft}
                  onChangeText={setOrganizationIdDraft}
                  autoCapitalize="none"
                  placeholder="Leave empty if unsure"
                  surface
                />
              ) : null}

              <View style={styles.rememberRow}>
                <Pressable
                  onPress={() => {
                    setRemember((value) => !value);
                  }}
                  style={styles.rememberLeft}
                >
                  <View style={[styles.checkbox, remember && styles.checkboxChecked]}>
                    {remember ? <Text style={styles.checkboxTick}>✓</Text> : null}
                  </View>
                  <Text style={styles.rememberLabel}>Remember this device</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setError(null);
                  }}
                >
                  <Text style={styles.forgotLabel}>Forgot?</Text>
                </Pressable>
              </View>

              {error !== null ? <Text style={styles.error}>{error}</Text> : null}

              <SplitButton label="LOG IN" onPress={handleLogin} loading={loading} />

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <Pressable
                style={styles.gateCodeButton}
                onPress={() => {
                  // The contract has no gate-access-code auth endpoint — a door
                  // code exists, but it's redeemed AFTER staff login (the
                  // /redeem screen), not an alternative to it. This button used
                  // to call `handleLogin`, which silently required the exact
                  // same staff-ID+password fields — a dead affordance identical
                  // to the primary button. Say so honestly instead of faking a
                  // path that doesn't exist yet.
                  setError(
                    'Gate access codes aren’t available yet — sign in with your staff account above.',
                  );
                }}
              >
                <Text style={styles.gateCodeLabel}>Use a gate access code</Text>
              </Pressable>

              <Text style={styles.footNote}>STAFF ACCESS ONLY · v2.4</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
  },
  screenSplit: {
    flexDirection: 'row',
  },
  formPane: {
    flexGrow: 0,
    flexShrink: 0,
    width: '45%',
    maxWidth: 560,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  containerSplit: {
    justifyContent: 'center',
    paddingVertical: 20,
  },
  formColumn: {
    width: '100%',
    maxWidth: FORM_MAX_WIDTH,
    alignSelf: 'center',
  },
  form: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 14,
  },
  intro: {
    ...typography.body,
    color: colors.onSurfaceMuted,
    lineHeight: 20,
  },
  passwordInput: {
    paddingRight: 70,
  },
  showButton: {
    position: 'absolute',
    right: 8,
    top: 8,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showButtonLabel: {
    fontFamily: 'Archivo_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.1,
    color: colors.onSurface,
  },
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxTick: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.onPrimary,
  },
  rememberLabel: {
    fontFamily: 'Archivo_600SemiBold',
    fontSize: 13,
    color: colors.onSurface,
  },
  forgotLabel: {
    fontFamily: 'Archivo_700Bold',
    fontSize: 13,
    color: colors.secondary,
  },
  error: {
    fontFamily: 'Archivo_600SemiBold',
    fontSize: 12,
    color: colors.primary,
  },
  venueChoices: {
    gap: 8,
  },
  venueChoicesLabel: {
    fontFamily: 'Archivo_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.1,
    color: colors.onSurfaceMuted,
  },
  venueChoice: {
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  venueChoiceName: {
    fontFamily: 'Archivo_700Bold',
    fontSize: 15,
    color: colors.onSurface,
    flexShrink: 1,
  },
  venueChoiceMeta: {
    fontFamily: 'Archivo_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1.1,
    color: colors.onSurfaceMuted,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.surfaceRaised,
  },
  dividerLabel: {
    fontFamily: 'Archivo_700Bold',
    fontSize: 11,
    letterSpacing: 1.54,
    color: colors.onSurfaceFaint,
  },
  gateCodeButton: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateCodeLabel: {
    fontFamily: 'Archivo_700Bold',
    fontSize: 14,
    color: colors.onSurface,
  },
  footNote: {
    textAlign: 'center',
    fontFamily: 'Archivo_400Regular',
    fontSize: 11,
    letterSpacing: 0.88,
    color: colors.onSurfaceFaint,
    marginTop: 6,
  },
});
