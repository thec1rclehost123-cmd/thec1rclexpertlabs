'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { logout, useSessionStore } from '@c1rcle/auth';

import { Button } from '@/components/partner-v3/Button';
import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { EmptyState, ErrorState } from '@/components/partner-v3/States';
import { staffApi } from '@/lib/api/staff-api';
import { setActiveOrg } from '@/lib/org/active-org';
import { resolveLandingPath } from '@/lib/org/route-after-auth';

import { VerifyInvitationEmail } from './VerifyInvitationEmail';

type AcceptState =
  | { readonly status: 'idle' }
  | { readonly status: 'resolving' }
  | { readonly status: 'done'; readonly title: string }
  | { readonly status: 'wrong-account'; readonly message: string }
  | { readonly status: 'refused'; readonly title: string; readonly message: string }
  | { readonly status: 'error'; readonly message: string };

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

/**
 * Matches the backend's already-a-member rejection. Newer backends accept
 * idempotently instead of throwing, but older ones (and races) can still
 * surface this — and for the invitee it means the same thing: they're in.
 */
function isAlreadyMemberError(error: unknown): boolean {
  return /already a member/i.test(errorMessage(error));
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

  const user = sessionState.session?.user;
  const mustChangePassword = user?.mustChangePassword === true;
  // The gateway only lets a verified address accept. Someone who registered
  // themselves before being invited can prove it here instead of hitting a wall.
  const unverifiedEmail = !mustChangePassword && user?.emailVerified === false ? user.email : null;
  const needsEmailVerification = unverifiedEmail !== null;

  useEffect(() => {
    // Flagged accounts are bounced to the rotation screen by
    // PasswordChangeGuard (with ?next= back here) — never accept on a
    // temporary credential.
    if (!hydrated || sessionStatus !== 'authenticated' || mustChangePassword) return;
    if (needsEmailVerification) return;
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
        if (isApiClientError(error) && error.status === 403) {
          setState({ status: 'wrong-account', message: errorMessage(error) });
          return;
        }
        if (isTerminalError(error)) {
          setState({
            status: 'refused',
            title:
              isApiClientError(error) && error.status === 404
                ? 'Invitation not found'
                : 'This invite is no longer valid',
            message: errorMessage(error),
          });
          return;
        }
        setState({ status: 'error', message: errorMessage(error) });
      });
  }, [
    hydrated,
    sessionStatus,
    mustChangePassword,
    needsEmailVerification,
    state.status,
    invitationId,
    router,
  ]);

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

  if (unverifiedEmail !== null) {
    return (
      <PageContainer>
        <VerifyInvitationEmail email={unverifiedEmail} />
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

  if (state.status === 'wrong-account') {
    return (
      <PageContainer>
        <EmptyState
          title="Use the invited email"
          description={state.message}
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                void logout().then(() => {
                  attemptedRef.current = false;
                  setState({ status: 'idle' });
                });
              }}
            >
              Sign in with another email
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (state.status === 'refused') {
    return (
      <PageContainer>
        <EmptyState
          title={state.title}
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
          onRetry={() => {
            attemptedRef.current = false;
            setState({ status: 'idle' });
          }}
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
