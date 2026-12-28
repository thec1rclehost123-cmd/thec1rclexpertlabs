'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useSession } from '@c1rcle/auth';
import { useMounted } from '@c1rcle/hooks';
import {
  AdminIcon,
  ApprovedIcon,
  ComplianceIcon,
  DashboardIcon,
  InviteIcon,
  RefundIcon,
  WalletIcon,
} from '@c1rcle/icons';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@c1rcle/ui';

import {
  listAdmins,
  listOnboardingApplications,
  listProposals,
  listRefunds,
} from '@/lib/admin/admin-api';
import { formatPaise } from '@/lib/admin/format';

import type { IconProps } from '@c1rcle/icons';
import type { ComponentType } from 'react';

interface LiveStats {
  readonly pendingProposals: number;
  readonly pendingRefunds: number;
  readonly refundValuePaise: number;
  readonly refundValueHint: string;
  readonly onboardingInReview: number;
  readonly activeAdmins: number;
  readonly activeAdminsHint: string;
}

interface CountPage {
  readonly pageInfo: { readonly total: number };
}

interface RefundPage extends CountPage {
  readonly items: readonly { readonly amountPaise: number }[];
}

interface AdminPage extends CountPage {
  readonly items: readonly { readonly isActive: boolean }[];
}

/**
 * The overview makes two bounded list reads. Keep the displayed totals honest:
 * the API gives an exact count, but not a sum/count for records beyond this
 * page, so this helper never labels a page-local aggregate as platform-wide.
 */
export function toLiveStats(
  proposals: CountPage,
  refunds: RefundPage,
  onboarding: CountPage,
  admins: AdminPage,
): LiveStats {
  const boundedHint = (loaded: number, total: number, noun: string): string =>
    loaded < total
      ? `most recent ${String(loaded)} of ${String(total)} ${noun}`
      : `across all ${noun}`;

  return {
    pendingProposals: proposals.pageInfo.total,
    pendingRefunds: refunds.pageInfo.total,
    refundValuePaise: refunds.items.reduce((sum, item) => sum + item.amountPaise, 0),
    refundValueHint: boundedHint(refunds.items.length, refunds.pageInfo.total, 'pending requests'),
    onboardingInReview: onboarding.pageInfo.total,
    activeAdmins: admins.items.filter((admin) => admin.isActive).length,
    activeAdminsHint: boundedHint(admins.items.length, admins.pageInfo.total, 'admin accounts'),
  };
}

/** A clickable stat: the whole card opens the section it summarises. */
function StatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
}: {
  readonly label: string;
  readonly value: string;
  readonly hint: string;
  readonly href: string;
  readonly icon: ComponentType<IconProps>;
}) {
  return (
    <Link
      href={href}
      aria-label={`${label}: ${value} ${hint}. Open ${label}`}
      className="group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Card className="h-full transition-colors duration-(--duration-fast) group-hover:border-primary/60 group-hover:bg-muted/40">
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-semibold tracking-tight text-foreground">{value}</p>
          <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{hint}</span>
            <span
              aria-hidden="true"
              className="font-medium text-primary opacity-70 transition-opacity group-hover:opacity-100"
            >
              View →
            </span>
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

export function LiveStatsCards() {
  const { user } = useSession();
  // Keyed on the id: every token refresh stores a new `user` object for the
  // same admin, which must not re-request the summary.
  const userId = user?.id ?? null;
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [reloadAttempt, setReloadAttempt] = useState(0);
  // `useSession()` reads a client-only singleton that is always
  // unauthenticated during SSR (the server bootstrap proves a session exists
  // but never feeds this store). A returning admin's browser already has it
  // authenticated, so without this gate the very first client render would
  // show the skeleton while the server-rendered HTML shows nothing — a
  // hydration mismatch on every soft navigation back to this page.
  const mounted = useMounted();

  useEffect(() => {
    // No signed-in admin → nothing to fetch (also keeps the jsdom smoke test
    // offline and silent).
    if (userId === null) {
      return;
    }
    let cancelled = false;
    // `proposals`/`onboarding` only need `pageInfo.total`, so limit=1 is
    // correct (and cheap) for them. `refunds`/`admins` are also summed/
    // filtered over `.items`, which limit=1 would silently truncate to the
    // single most-recent row — fetch a real page (100, matching this app's
    // other list pages) for those two. Still an approximation beyond 100
    // pending refunds or 100 admins, which is a known, accepted gap rather
    // than a paginated true total.
    Promise.all([
      listProposals({ status: 'pending', limit: 1 }),
      listRefunds({ status: 'pending', limit: 100 }),
      listOnboardingApplications({ status: 'submitted', limit: 1 }),
      listAdmins({ limit: 100 }),
    ])
      .then(([proposals, refunds, onboarding, admins]) => {
        if (cancelled) {
          return;
        }
        setStats(toLiveStats(proposals, refunds, onboarding, admins));
      })
      .catch(() => {
        if (!cancelled) {
          setUnavailable(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadAttempt, userId]);

  if (!mounted || userId === null) {
    return null;
  }

  if (stats === null && !unavailable) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true">
        {[0, 1, 2, 3, 4].map((index) => (
          <Card key={index}>
            <CardContent className="flex h-28 items-center justify-center text-sm text-muted-foreground">
              Loading…
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (stats === null) {
    return (
      <div className="rounded-lg border border-border p-5 text-sm text-muted-foreground">
        <p>The operational summary could not be loaded.</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => {
            setStats(null);
            setUnavailable(false);
            setReloadAttempt((attempt) => attempt + 1);
          }}
        >
          Retry summary
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StatCard
        label="Proposals"
        value={String(stats.pendingProposals)}
        hint="waiting on confirmation"
        href="/proposals?status=pending"
        icon={ApprovedIcon}
      />
      <StatCard
        label="Refunds"
        value={String(stats.pendingRefunds)}
        hint="pending decision"
        href="/refunds"
        icon={RefundIcon}
      />
      <StatCard
        label="Refund value"
        value={formatPaise(stats.refundValuePaise)}
        hint={stats.refundValueHint}
        href="/refunds"
        icon={WalletIcon}
      />
      <StatCard
        label="Onboarding"
        value={String(stats.onboardingInReview)}
        hint="awaiting review"
        href="/onboarding"
        icon={InviteIcon}
      />
      <StatCard
        label="Admins"
        value={String(stats.activeAdmins)}
        hint={stats.activeAdminsHint}
        href="/admins"
        icon={AdminIcon}
      />
    </div>
  );
}

const PRINCIPLES = [
  {
    icon: ApprovedIcon,
    title: 'Dual control',
    description: 'Tier 3 actions move only through the proposal desk.',
    body: 'Financial and provisioning decisions are proposed, confirmed by a second admin, and then executed — the review trail is immutable.',
  },
  {
    icon: ComplianceIcon,
    title: 'Gate at the gateway',
    description: 'No browser-side role checks decide what you can do.',
    body: 'The console is a thin client over /api/v2/admin/*; the backend re-evaluates role and permission on every request.',
  },
  {
    icon: DashboardIcon,
    title: 'Audit first',
    description: 'Every admin action lands in the trail.',
    body: 'Open the Audit desk to trace who changed what, against which target, with the before/after payload and reason.',
  },
] as const;

export function OverviewDesk() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">C1RCLE Admin Console</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Platform operations, users and oversight. Every privileged action here requires the
          gateway&apos;s tiered admin authority and is appended to the audit trail.
        </p>
      </div>

      <LiveStatsCards />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRINCIPLES.map(({ icon: Icon, title, description, body }) => (
          <Card key={title}>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{body}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
