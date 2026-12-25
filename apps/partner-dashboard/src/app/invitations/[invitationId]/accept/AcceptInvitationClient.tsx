'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { logout, refresh as refreshAuthSession, useSessionStore } from '@c1rcle/auth';

import { Button } from '@/components/partner-v3/Button';
import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { EmptyState, ErrorState } from '@/components/partner-v3/States';
import { describeApiError } from '@/lib/api/describe-error';
import { staffApi } from '@/lib/api/staff-api';
import { authErrorMessage } from '@/lib/auth/auth-error-message';
import { sendOtp, verifyOtp } from '@/lib/onboarding/otp';
import { setActiveOrg } from '@/lib/org/active-org';
import { resolveLandingPath } from '@/lib/org/route-after-auth';

type AcceptState =
  | { readonly status: 'idle' }
  | { readonly status: 'resolving' }
  | { readonly status: 'done'; readonly title: string }
  | { readonly status: 'verify_email' }
  | { readonly status: 'wrong_email'; readonly message: string }
  | { readonly status: 'not_found'; readonly message: string }
  | { readonly status: 'expired'; readonly message: string }
  | { readonly status: 'error'; readonly message: string };

function errorMessage(error: unknown): string {
  return describeApiError(error, 'Something went wrong. Please try again.');
}

/**
 * Matches the backend's already-a-member rejection. Newer backends accept
 * idempotently instead of throwing, but older ones (and races) can still
 * surface this — and for the invitee it means the same thing: they're in.
 */
function isAlreadyMemberError(error: unknown): boolean {
  return /already a member/i.test(errorMessage(error));
}

/** The backend refuses invitees whose account email isn't verified yet. */
function isEmailNotVerifiedError(error: unknown): boolean {
  return /\b(email|e-mail)\b.*\bverif|\bverif\w*\b.*\bemail\b/i.test(errorMessage(error));
}

function errorStatus(error: unknown): number | undefined {
  return isApiClientError(error) ? error.status : undefined;
}

/** A status-coded failure (expired, revoked, invalid) — retrying is futile. */
function isTerminalError(error: unknown): boolean {
  return isApiClientError(error) && typeof error.status === 'number';
}

/**
 * The invitee landing for the email's Accept CTA. Signed-out visitors get a
 * sign-in prompt (email prefilled); signed-in visitors are accepted
 * automatically — the click that brought them here WAS the confirmation —
 * then handed to the dashboard. No second Accept button to wonder about.
 */
export function AcceptInvitationClient({
  invitationId,
  emailHint,
}: {
  readonly invitationId: string;
  readonly emailHint: string | null;
}) {
  const sessionState = useSessionStore();
  const sessionStatus = sessionState.status;
  const hydrated = sessionState.hydrated;
  const router = useRouter();
  const [state, setState] = useState<AcceptState>({ status: 'idle' });
  const attemptedRef = useRef(false);

  const mustChangePassword = sessionState.session?.user.mustChangePassword === true;
  // Only an explicit `false` counts — older sessions omit the flag, and those
  // still try to accept (the backend's rejection routes them here too).
  const emailUnverified = sessionState.session?.user.emailVerified === false;
  const sessionEmail = sessionState.session?.user.email ?? '';

  useEffect(() => {
    // Flagged accounts are bounced to the rotation screen by
    // PasswordChangeGuard (with ?next= back here) — never accept on a
    // temporary credential.
    if (!hydrated || sessionStatus !== 'authenticated' || mustChangePassword) return;
    // Unverified invitees get the verify step (rendered below) first.
    if (emailUnverified) return;
    if (attemptedRef.current || state.status !== 'idle') return;
    attemptedRef.current = true;
    setState({ status: 'resolving' });
    void staffApi
      .acceptInvitation(invitationId)
      .then(async (organization) => {
        setActiveOrg(organization.id);
        setState({ status: 'done', title: `You're on the ${organization.name} team` });
        // Straight into the studio — no workspace picker in between. The
        // overview path resolves from the org's own access record (venue team
        // lands on venue, host team on host), falling back to the picker only
        // when that lookup fails.
        router.replace(await resolveLandingPath(organization.id));
      })
      .catch(async (error: unknown) => {
        if (isAlreadyMemberError(error)) {
          // Legacy backends reject instead of accepting idempotently. The
          // invite still names the org — join it directly the same way.
          try {
            const { items } = await staffApi.listMyInvitations();
            const mine = items.find((invite) => invite.id === invitationId);
            if (mine) {
              setActiveOrg(mine.organizationId);
              setState({ status: 'done', title: "You're already on this team" });
              router.replace(await resolveLandingPath(mine.organizationId));
              return;
            }
          } catch {
            // Fall through to the picker below.
          }
          setState({ status: 'done', title: "You're already on this team" });
          router.replace('/partner/select-organization');
          return;
        }
        if (isEmailNotVerifiedError(error)) {
          setState({ status: 'verify_email' });
          return;
        }
        const status = errorStatus(error);
        if (status === 403) {
          setState({ status: 'wrong_email', message: errorMessage(error) });
          return;
        }
        if (status === 404) {
          setState({ status: 'not_found', message: errorMessage(error) });
          return;
        }
        if (isTerminalError(error)) {
          setState({ status: 'expired', message: errorMessage(error) });
          return;
        }
        setState({ status: 'error', message: errorMessage(error) });
      });
  }, [
    hydrated,
    sessionStatus,
    mustChangePassword,
    emailUnverified,
    state.status,
    invitationId,
    router,
  ]);

  const retryAccept = () => {
    attemptedRef.current = false;
    setState({ status: 'idle' });
  };

  if (!hydrated || sessionStatus === 'unknown') {
    return (
      <PageContainer>
        <EmptyState title="Checking your session…" description="One moment." />
      </PageContainer>
    );
  }

  if (sessionStatus !== 'authenticated') {
    const signInHref =
      `/login?next=${encodeURIComponent(`/invitations/${invitationId}/accept`)}` +
      (emailHint ? `&email=${encodeURIComponent(emailHint)}` : '');
    return (
      <PageContainer>
        <EmptyState
          title="You've been invited to join a team"
          description="Sign in with your invitation credentials to accept. You'll set your own password right after — then you're in."
          action={<Link href={signInHref}>Sign in to accept</Link>}
        />
      </PageContainer>
    );
  }

  if (state.status === 'done') {
    return (
      <PageContainer>
        <EmptyState title={state.title} description="Taking you to your dashboard…" />
      </PageContainer>
    );
  }

  if (state.status === 'verify_email' || (emailUnverified && state.status === 'idle')) {
    return (
      <PageContainer>
        <VerifyEmailStep email={sessionEmail} onVerified={retryAccept} />
      </PageContainer>
    );
  }

  if (state.status === 'wrong_email') {
    return (
      <PageContainer>
        <EmptyState
          title="Use the invited email"
          description={`This invite was sent to a different email${emailHint ? ` (${emailHint})` : ''}. Sign in with that email to accept it.`}
          action={
            <>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  void logout().then(retryAccept);
                }}
              >
                Sign in with another email
              </Button>
              <Link href="/partner/select-organization">Open dashboard</Link>
            </>
          }
        />
      </PageContainer>
    );
  }

  if (state.status === 'not_found') {
    return (
      <PageContainer>
        <EmptyState
          title="Invitation not found"
          description="Check the link in your email, or ask your manager to send a new invite."
          action={<Link href="/partner/select-organization">Open dashboard</Link>}
        />
      </PageContainer>
    );
  }

  if (state.status === 'expired') {
    return (
      <PageContainer>
        <EmptyState
          title="This invite is no longer valid"
          description={`${state.message} Ask your manager for a fresh invite.`}
          action={<Link href="/partner/select-organization">Open dashboard</Link>}
        />
      </PageContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <ErrorState
          title="Couldn't accept this invite"
          description={state.message}
          onRetry={retryAccept}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <EmptyState
        title="Accepting your invite…"
        description="One moment — we're adding you to the team."
      />
    </PageContainer>
  );
}

/** The gateway quietly ignores a second request inside a minute. */
const RESEND_SECONDS = 60;

/**
 * Invitees must verify their account email before the backend lets them
 * join. Sends a 6-digit code, confirms it, refreshes the session so the
 * verified flag is current, then hands back to the auto-accept.
 */
function VerifyEmailStep({
  email,
  onVerified,
}: {
  readonly email: string;
  readonly onVerified: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => {
      setWait(wait - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [wait]);

  const send = async () => {
    setError('');
    setBusy(true);
    try {
      await sendOtp(email);
      setSent(true);
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError(authErrorMessage(err, 'Could not send the code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError('');
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code.');
      return;
    }
    setBusy(true);
    try {
      await verifyOtp(email, code);
      const refreshed = await refreshAuthSession();
      if (!refreshed || useSessionStore.getState().session?.user.emailVerified === false) {
        throw new Error('Email verification could not be confirmed. Please sign in again.');
      }
      onVerified();
    } catch (err) {
      setError(authErrorMessage(err, 'Invalid or expired code.'));
      setBusy(false);
    }
  };

  return (
    <EmptyState
      title="Verify your email"
      description={
        sent
          ? `Enter the 6-digit code we sent to ${email}.`
          : `Verify ${email || 'your email'} to accept this invite. We'll send you a 6-digit code.`
      }
      action={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void (sent ? verify() : send());
          }}
        >
          {sent ? (
            <input
              aria-label="Verification code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, ''));
              }}
              disabled={busy}
            />
          ) : null}
          <button type="submit" disabled={busy || !email}>
            {sent ? (busy ? 'Verifying…' : 'Verify and accept') : busy ? 'Sending…' : 'Send code'}
          </button>
          {sent ? (
            <button
              type="button"
              onClick={() => {
                void send();
              }}
              disabled={busy || wait > 0}
            >
              {wait > 0 ? `Resend in ${String(wait)}s` : 'Resend code'}
            </button>
          ) : null}
          {error ? <p role="alert">{error}</p> : null}
        </form>
      }
    />
  );
}
