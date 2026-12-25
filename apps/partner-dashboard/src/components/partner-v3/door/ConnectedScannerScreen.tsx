'use client';

import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';

import { isApiClientError } from '@c1rcle/api-client';
import { useSession } from '@c1rcle/auth';
import {
  doorDraftResponseSchema,
  eventCodeCreateBodySchema,
  eventCodeDtoSchema,
  eventCodeListResponseSchema,
  scanResponseSchema,
  startShiftResponseSchema,
  ticketAddonRedemptionResponseSchema,
  ticketLookupResponseSchema,
} from '@c1rcle/contracts';

import { describeApiError } from '@/lib/api/describe-error';
import { bffClient } from '@/lib/bff/bff-client';
import { doorDeviceId } from '@/lib/door-device';
import { csrfHeaders } from '@/lib/onboarding/csrf';

import type { EventCodeDto, ScanResponse, TicketLookupResponse } from '@c1rcle/contracts';
import type { ZodType } from 'zod';

interface BarcodeDetectorLike {
  detect(video: HTMLVideoElement): Promise<readonly { rawValue: string }[]>;
}
type BarcodeDetectorConstructor = new (options: {
  formats: readonly ['qr_code'];
}) => BarcodeDetectorLike;

/** The scanner token is not kept here; `/api/bff/door` holds it in a cookie. */
interface ActiveShift {
  readonly sessionId: string;
  readonly gate: string | null;
}

async function post<T>(body: Record<string, unknown>, schema: ZodType<T>): Promise<T> {
  return bffClient.post({
    path: '/api/bff/door',
    body,
    headers: csrfHeaders(),
    schema,
    retries: 0,
  });
}

/** Typing is saved shortly after it stops; a cleared ticket is saved at once. */
const DRAFT_SAVE_DELAY_MS = 400;

/** `/api/bff/door` answers 410 when the shift itself is over. */
function isShiftEnded(reason: unknown): boolean {
  return isApiClientError(reason) && reason.status === 410;
}

export function ConnectedScannerScreen({
  eventId,
  organizationId,
  eventTitle,
  eventEndAt,
}: {
  readonly eventId: string;
  readonly organizationId: string;
  readonly eventTitle: string;
  readonly eventEndAt: string | null;
}) {
  const [code, setCode] = useState('');
  const session = useSession();
  const canUseDraft = session.isHydrated && session.isAuthenticated;
  const [shift, setShift] = useState<ActiveShift | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);
  const draftSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const [payload, setPayload] = useState('');
  const [preview, setPreview] = useState<TicketLookupResponse | null>(null);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [eligibilityVerified, setEligibilityVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codesOpen, setCodesOpen] = useState(false);
  const [codes, setCodes] = useState<EventCodeDto[]>([]);
  const [codesLoading, setCodesLoading] = useState(false);
  const [codesError, setCodesError] = useState<string | null>(null);
  const [codeNotice, setCodeNotice] = useState<string | null>(null);
  const [creatingCode, setCreatingCode] = useState(false);
  const [revokeCodeId, setRevokeCodeId] = useState<string | null>(null);
  const [revokingCode, setRevokingCode] = useState(false);
  const codeIntentKey = useRef<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopCameraRef = useRef<((updateState?: boolean) => void) | null>(null);
  const startIntentKey = useRef<string | null>(null);
  const scanIntentKey = useRef<string | null>(null);
  const confirmIntentKey = useRef<string | null>(null);
  const addonIntentKeys = useRef(new Map<string, string>());

  useEffect(
    () => () => {
      stopCameraRef.current?.(false);
    },
    [],
  );

  // Put the shift and the unfinished ticket back after a page refresh.
  useEffect(() => {
    if (!canUseDraft) return;
    let cancelled = false;
    const isCancelled = () => cancelled;
    void Promise.resolve().then(async () => {
      if (isCancelled()) return;
      setRestoring(true);
      try {
        const { draft } = await post(
          { operation: 'resume', organizationId, eventId, deviceId: doorDeviceId() },
          doorDraftResponseSchema,
        );
        if (isCancelled() || draft === null) return;
        // Never replace what the operator started while this was loading.
        setPayload((current) => (current === '' ? draft.qrPayload : current));
        if (draft.shiftActive) {
          setShift((current) => current ?? { sessionId: draft.sessionId, gate: draft.gate });
        } else {
          setError('Your door shift has ended. Enter the door code to start again.');
        }
      } catch {
        if (isCancelled()) return;
        setError(
          'Your saved shift could not be loaded. Check your connection and refresh the page.',
        );
      } finally {
        if (!isCancelled()) setRestoring(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [canUseDraft, eventId, organizationId]);

  // A finished ticket is not a draft. The operator's eligibility check is never
  // saved either: it has to be made again after a refresh.
  const ticketFinished = result !== null && result.status !== 'confirmation_required';
  const draftPayload = ticketFinished ? '' : payload;
  const shiftSessionId = shift?.sessionId ?? null;
  useEffect(() => {
    if (!canUseDraft || shiftSessionId === null) return;
    const timer = window.setTimeout(
      () => {
        // One at a time, so an older save can never land after a newer one.
        draftSaveQueue.current = draftSaveQueue.current
          .then(() =>
            post(
              {
                operation: 'saveDraft',
                organizationId,
                eventId,
                sessionId: shiftSessionId,
                qrPayload: draftPayload,
              },
              doorDraftResponseSchema,
            ),
          )
          .then(
            () => {
              setDraftSaveFailed(false);
            },
            () => {
              setDraftSaveFailed(true);
            },
          );
      },
      draftPayload === '' ? 0 : DRAFT_SAVE_DELAY_MS,
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [canUseDraft, draftPayload, eventId, organizationId, shiftSessionId]);

  async function startCamera() {
    setError(null);
    const Constructor = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor })
      .BarcodeDetector;
    if (!Constructor) {
      setError('Camera QR scanning is not supported in this browser. Enter the QR value manually.');
      return;
    }
    let stream: MediaStream | undefined;
    try {
      const activeStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      stream = activeStream;
      const video = videoRef.current;
      if (!video) {
        activeStream.getTracks().forEach((track) => {
          track.stop();
        });
        return;
      }
      video.srcObject = activeStream;
      await video.play();
      const detector = new Constructor({ formats: ['qr_code'] });
      let cancelled = false;
      const isCancelled = () => cancelled;
      let frame = 0;
      const stop = (updateState = true) => {
        cancelled = true;
        cancelAnimationFrame(frame);
        activeStream.getTracks().forEach((track) => {
          track.stop();
        });
        if (video.srcObject === activeStream) video.srcObject = null;
        if (updateState) setCameraActive(false);
      };
      stopCameraRef.current = stop;
      setCameraActive(true);
      const detect = async () => {
        if (cancelled) return;
        try {
          const codes = await detector.detect(video);
          if (isCancelled()) return;
          const value = codes.find((item) => item.rawValue.length > 0)?.rawValue;
          if (value) {
            setPayload(value);
            stop();
            stopCameraRef.current = null;
            return;
          }
        } catch {
          setError('Camera scanning stopped. Enter the QR value manually.');
          stop();
          stopCameraRef.current = null;
          return;
        }
        if (!isCancelled()) {
          frame = requestAnimationFrame(() => {
            void detect();
          });
        }
      };
      frame = requestAnimationFrame(() => {
        void detect();
      });
    } catch {
      stream?.getTracks().forEach((track) => {
        track.stop();
      });
      setError('Camera access is unavailable. Allow camera access or enter the QR value manually.');
    }
  }

  async function loadDoorCodes() {
    setCodesLoading(true);
    setCodesError(null);
    try {
      const result = await post(
        { operation: 'codesList', organizationId, eventId },
        eventCodeListResponseSchema,
      );
      setCodes(result.items);
    } catch {
      setCodesError('Organizer access is required to view scanner codes.');
    } finally {
      setCodesLoading(false);
    }
  }

  async function createDoorCode() {
    setCreatingCode(true);
    setCodesError(null);
    setCodeNotice(null);
    try {
      codeIntentKey.current ??= crypto.randomUUID();
      const created = await post(
        {
          operation: 'codesCreate',
          organizationId,
          eventId,
          idempotencyKey: codeIntentKey.current,
          ...eventCodeCreateBodySchema.parse({
            type: 'scan_only',
            gate: null,
            maxDevices: 5,
            allowReuse: false,
            expiresAt: eventEndAt,
          }),
        },
        eventCodeDtoSchema,
      );
      setCodes((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      setCodeNotice('Scanner code created. Share it only with staff assigned to this event.');
      codeIntentKey.current = null;
    } catch {
      setCodesError(
        'The scanner code could not be created. Check your organizer access and try again.',
      );
    } finally {
      setCreatingCode(false);
    }
  }

  async function revokeDoorCode(codeId: string) {
    setCodesError(null);
    setCodeNotice(null);
    setRevokingCode(true);
    try {
      await post(
        {
          operation: 'codeRevoke',
          organizationId,
          codeId,
          reason: 'Revoked by the event organizer in Partner Dashboard.',
        },
        eventCodeDtoSchema,
      );
      setCodes((current) => current.filter((item) => item.id !== codeId));
      setCodeNotice('Scanner code revoked and active shifts closed.');
    } catch {
      setCodesError(
        'The scanner code could not be revoked. Check your organizer access and try again.',
      );
    } finally {
      setRevokingCode(false);
      setRevokeCodeId(null);
    }
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      // The QR value stays, so the ticket can be checked after a new code.
      if (isShiftEnded(reason)) leaveShift();
      setError(describeApiError(reason, 'The scanner request failed.'));
    } finally {
      setBusy(false);
    }
  }

  function clearTicketCheck() {
    setPreview(null);
    setResult(null);
    setEligibilityVerified(false);
    scanIntentKey.current = null;
    confirmIntentKey.current = null;
    addonIntentKeys.current.clear();
  }

  function resetTicket() {
    setPayload('');
    setError(null);
    clearTicketCheck();
  }

  function leaveShift() {
    stopCameraRef.current?.();
    stopCameraRef.current = null;
    setShift(null);
    setDraftSaveFailed(false);
    clearTicketCheck();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-stone-100 sm:px-6">
      <section className="rounded-2xl border border-white/15 bg-neutral-950 p-5">
        <h1 className="text-2xl font-bold">Door Mode · {eventTitle}</h1>

        <section className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Organizer scanner access</h2>
              <p className="mt-1 text-sm text-stone-400">
                Create an event-only scanner code, share it with assigned door staff, or revoke it.
              </p>
            </div>
            <button
              type="button"
              className="rounded-lg border border-white/20 px-3 py-2 text-sm"
              aria-expanded={codesOpen}
              onClick={() => {
                const next = !codesOpen;
                setCodesOpen(next);
                if (next) void loadDoorCodes();
              }}
            >
              {codesOpen ? 'Hide organizer controls' : 'Manage scanner codes'}
            </button>
          </div>
          {codesOpen ? (
            <div className="mt-4 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-stone-300">
                  Codes grant ticket scanning and walk-in access for this event and expire
                  {eventEndAt
                    ? ` at ${new Date(eventEndAt).toLocaleString()}`
                    : ' only when revoked'}
                  .
                </p>
                <button
                  type="button"
                  className="rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-black disabled:opacity-50"
                  disabled={creatingCode}
                  onClick={() => void createDoorCode()}
                >
                  {creatingCode ? 'Creating…' : 'Create scanner code'}
                </button>
              </div>
              {codesLoading ? (
                <p role="status" className="mt-3 text-sm">
                  Loading codes…
                </p>
              ) : null}
              {codesError ? (
                <p role="alert" className="mt-3 text-sm text-red-300">
                  {codesError}
                </p>
              ) : null}
              {codeNotice ? (
                <p role="status" className="mt-3 text-sm text-emerald-300">
                  {codeNotice}
                </p>
              ) : null}
              {!codesLoading && codes.length === 0 && !codesError ? (
                <p className="mt-3 text-sm text-stone-400">
                  No active scanner codes for this event.
                </p>
              ) : null}
              <ul className="mt-3 grid gap-3">
                {codes.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3"
                  >
                    <div>
                      <code className="text-lg font-semibold tracking-wider">{item.code}</code>
                      <p className="text-xs text-stone-400">
                        {item.type === 'scan_only' ? 'Ticket scanning + walk-in access' : item.type}{' '}
                        · {item.gate ?? 'All gates'} · {item.stats.activeSessions}/{item.maxDevices}{' '}
                        devices
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="rounded-lg border border-white/20 px-3 py-2 text-sm"
                        onClick={() => {
                          void navigator.clipboard.writeText(item.code).then(
                            () => {
                              setCodeNotice('Scanner code copied.');
                            },
                            () => {
                              setCodesError(
                                'Copy is unavailable. Select and copy the code manually.',
                              );
                            },
                          );
                        }}
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-red-400/40 px-3 py-2 text-sm text-red-200"
                        onClick={() => {
                          setRevokeCodeId(item.id);
                        }}
                      >
                        Revoke
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {!shift ? (
          <form
            className="mt-6 grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                startIntentKey.current ??= crypto.randomUUID();
                const deviceId = doorDeviceId();
                const started = await post(
                  {
                    operation: 'start',
                    organizationId,
                    idempotencyKey: startIntentKey.current,
                    eventId,
                    code: code.trim(),
                    deviceId,
                    deviceName: `Door device ${deviceId.slice(0, 6)}`,
                    sessionType: 'staff',
                  },
                  startShiftResponseSchema,
                ).catch((cause: unknown) => {
                  // A refused code ends this attempt, so the next code needs a new key.
                  if (isApiClientError(cause) && !cause.isRetryable) startIntentKey.current = null;
                  throw cause;
                });
                if (!started.permissions.canScan)
                  throw new Error('This door code cannot scan tickets.');
                startIntentKey.current = null;
                setCode('');
                setShift({ sessionId: started.sessionId, gate: started.gate });
              });
            }}
          >
            <label className="grid gap-2 text-sm">
              Event door code
              <input
                className="rounded-lg border border-white/20 bg-black px-3 py-3"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.trimStart());
                }}
                autoComplete="one-time-code"
                required
              />
            </label>
            <button
              className="rounded-lg bg-orange-500 px-4 py-3 font-semibold text-black disabled:opacity-50"
              disabled={busy || restoring}
            >
              {restoring
                ? 'Checking for a saved shift…'
                : busy
                  ? 'Starting shift…'
                  : 'Start scanner shift'}
            </button>
          </form>
        ) : (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-400/30 bg-emerald-950/30 p-3 text-sm">
              <p role="status">
                Scanner shift active · {eventTitle} · {shift.gate ?? 'All gates'}
              </p>
              <button
                type="button"
                className="rounded-lg border border-white/20 px-3 py-2 disabled:opacity-50"
                disabled={busy}
                onClick={() => {
                  void run(async () => {
                    await draftSaveQueue.current;
                    await post(
                      {
                        operation: 'end',
                        organizationId,
                        eventId,
                        sessionId: shift.sessionId,
                        deviceId: doorDeviceId(),
                      },
                      z.object({ ended: z.literal(true) }),
                    );
                    leaveShift();
                    setPayload('');
                  });
                }}
              >
                End shift
              </button>
            </div>
            {draftSaveFailed ? (
              <p role="status" className="mt-2 text-xs text-amber-200">
                This ticket is not saved yet. Refreshing the page may lose it.
              </p>
            ) : null}
            {!result ? (
              <form
                className="mt-5 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(async () => {
                    const checked = await post(
                      {
                        operation: 'lookup',
                        organizationId,
                        sessionId: shift.sessionId,
                        eventId,
                        qrPayload: payload.trim(),
                      },
                      ticketLookupResponseSchema,
                    );
                    setPreview(checked);
                    setEligibilityVerified(false);
                    scanIntentKey.current = null;
                    confirmIntentKey.current = null;
                    addonIntentKeys.current.clear();
                  });
                }}
              >
                <video
                  ref={videoRef}
                  className={
                    cameraActive ? 'max-h-72 w-full rounded-lg bg-black object-contain' : 'hidden'
                  }
                  aria-label="Ticket QR camera view"
                  muted
                  playsInline
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="rounded-lg border border-white/20 px-4 py-3 font-semibold"
                    disabled={busy || cameraActive}
                    onClick={() => {
                      void startCamera();
                    }}
                  >
                    Scan with camera
                  </button>
                  {cameraActive ? (
                    <button
                      type="button"
                      className="rounded-lg border border-white/20 px-4 py-3"
                      onClick={() => {
                        stopCameraRef.current?.();
                        stopCameraRef.current = null;
                      }}
                    >
                      Stop camera
                    </button>
                  ) : null}
                </div>
                <label className="grid gap-2 text-sm">
                  Ticket QR payload
                  <textarea
                    className="min-h-24 rounded-lg border border-white/20 bg-black px-3 py-3 font-mono text-sm"
                    value={payload}
                    onChange={(event) => {
                      setPayload(event.target.value);
                    }}
                    autoComplete="off"
                    required
                  />
                </label>
                <p className="text-xs text-stone-400">
                  Camera scanning uses browser QR detection when available. Enter the QR value
                  manually if it is unsupported.
                </p>
                <button
                  className="rounded-lg border border-white/20 px-4 py-3 font-semibold disabled:opacity-50"
                  disabled={busy}
                >
                  {busy ? 'Checking…' : 'Check ticket'}
                </button>
              </form>
            ) : null}

            {preview ? (
              <div className="mt-5 rounded-xl border border-white/15 p-4">
                <h2 className="font-semibold">
                  {preview.status === 'valid' ? 'Ticket found' : 'Ticket cannot be admitted'}
                </h2>
                {preview.entitlement ? (
                  <p className="mt-2 text-sm text-stone-300">
                    {preview.entitlement.tierName} · {preview.entitlement.holderName}
                  </p>
                ) : null}
                {preview.entitlement?.ticketAddons?.length ? (
                  <section className="mt-4 rounded-lg border border-white/10 p-3">
                    <h3 className="font-semibold">Ticket extras</h3>
                    <ul className="mt-2 grid gap-3">
                      {preview.entitlement.ticketAddons.map((addon) => (
                        <li
                          key={addon.id}
                          className="flex flex-wrap items-center justify-between gap-3 text-sm"
                        >
                          <span>
                            {addon.name} · {addon.status}
                          </span>
                          {addon.status === 'active' ? (
                            <button
                              type="button"
                              className="rounded-lg border border-white/20 px-3 py-2 font-semibold disabled:opacity-50"
                              disabled={busy}
                              onClick={() => {
                                void run(async () => {
                                  const idempotencyKey =
                                    addonIntentKeys.current.get(addon.id) ?? crypto.randomUUID();
                                  addonIntentKeys.current.set(addon.id, idempotencyKey);
                                  const redeemed = await post(
                                    {
                                      operation: 'redeemAddon',
                                      organizationId,
                                      idempotencyKey,
                                      sessionId: shift.sessionId,
                                      eventId,
                                      entitlementId: preview.entitlement?.id,
                                      addonEntitlementId: addon.id,
                                    },
                                    ticketAddonRedemptionResponseSchema,
                                  );
                                  addonIntentKeys.current.delete(addon.id);
                                  setPreview((current) =>
                                    current?.entitlement
                                      ? {
                                          ...current,
                                          entitlement: {
                                            ...current.entitlement,
                                            ticketAddons: current.entitlement.ticketAddons?.map(
                                              (item) =>
                                                item.id === redeemed.addon.id
                                                  ? redeemed.addon
                                                  : item,
                                            ),
                                          },
                                        }
                                      : current,
                                  );
                                });
                              }}
                            >
                              Redeem extra
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {preview.denyMessage ? (
                  <p className="mt-2 text-sm text-rose-300">{preview.denyMessage}</p>
                ) : null}
                {preview.status === 'valid' && preview.entitlement?.eligibilityPolicy ? (
                  <div className="mt-4 rounded-lg border border-amber-300/30 bg-amber-950/20 p-3 text-sm">
                    <p>
                      Eligibility check: {preview.entitlement.eligibilityPolicy.audienceType}
                      {preview.entitlement.eligibilityPolicy.minAge !== null
                        ? ` · minimum age ${String(preview.entitlement.eligibilityPolicy.minAge)}`
                        : ''}
                      {preview.entitlement.eligibilityPolicy.maxAge !== null
                        ? ` · maximum age ${String(preview.entitlement.eligibilityPolicy.maxAge)}`
                        : ''}
                    </p>
                    <label className="mt-3 flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={eligibilityVerified}
                        onChange={(event) => {
                          setEligibilityVerified(event.target.checked);
                        }}
                        className="mt-1"
                      />
                      <span>I checked that each ticket holder meets this entry policy.</span>
                    </label>
                  </div>
                ) : null}
                {preview.status === 'valid' ? (
                  <button
                    type="button"
                    className="mt-4 rounded-lg bg-orange-500 px-4 py-3 font-semibold text-black disabled:opacity-50"
                    disabled={
                      busy ||
                      (Boolean(preview.entitlement?.eligibilityPolicy) && !eligibilityVerified)
                    }
                    onClick={() => {
                      void run(async () => {
                        scanIntentKey.current ??= crypto.randomUUID();
                        const scanned = await post(
                          {
                            operation: 'scan',
                            organizationId,
                            idempotencyKey: scanIntentKey.current,
                            sessionId: shift.sessionId,
                            eventId,
                            qrPayload: payload.trim(),
                            ...(eligibilityVerified ? { eligibilityVerified: true } : {}),
                          },
                          scanResponseSchema,
                        );
                        scanIntentKey.current = null;
                        setResult(scanned);
                      });
                    }}
                  >
                    {busy ? 'Admitting…' : 'Admit ticket'}
                  </button>
                ) : null}
              </div>
            ) : null}

            {result ? (
              <div className="mt-5 rounded-xl border border-white/15 p-4" role="status">
                <h2 className="font-semibold">
                  {result.status === 'consumed'
                    ? 'Admission recorded'
                    : result.status === 'confirmation_required'
                      ? 'Confirm both ticket holders'
                      : 'Admission denied'}
                </h2>
                {result.denyMessage ? (
                  <p className="mt-2 text-sm text-rose-300">{result.denyMessage}</p>
                ) : null}
                {result.status === 'confirmation_required' && result.confirmation ? (
                  <button
                    type="button"
                    className="mt-4 rounded-lg bg-orange-500 px-4 py-3 font-semibold text-black disabled:opacity-50"
                    disabled={busy}
                    onClick={() => {
                      void run(async () => {
                        confirmIntentKey.current ??= crypto.randomUUID();
                        const confirmed = await post(
                          {
                            operation: 'confirm',
                            organizationId,
                            idempotencyKey: confirmIntentKey.current,
                            sessionId: shift.sessionId,
                            eventId,
                            confirmationToken: result.confirmation?.token,
                            confirmed: true,
                          },
                          scanResponseSchema,
                        );
                        confirmIntentKey.current = null;
                        setResult(confirmed);
                      });
                    }}
                  >
                    Both holders are present
                  </button>
                ) : null}
                <button
                  type="button"
                  className="ml-3 mt-4 rounded-lg border border-white/20 px-4 py-3"
                  onClick={resetTicket}
                >
                  Scan next ticket
                </button>
              </div>
            ) : null}
          </div>
        )}
        {error ? (
          <p role="alert" className="mt-4 text-sm text-rose-300">
            {error}
          </p>
        ) : null}
      </section>
      {revokeCodeId ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="revoke-door-code-title"
          aria-describedby="revoke-door-code-description"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-neutral-950 p-6 text-white shadow-2xl">
            <h2 id="revoke-door-code-title" className="text-xl font-semibold">
              Revoke scanner code?
            </h2>
            <p id="revoke-door-code-description" className="mt-3 text-sm text-stone-300">
              Any scanner shifts using this code will be closed.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-lg border border-white/20 px-4 py-2"
                disabled={revokingCode}
                onClick={() => {
                  setRevokeCodeId(null);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-red-500 px-4 py-2 font-semibold text-black disabled:opacity-50"
                disabled={revokingCode}
                onClick={() => {
                  void revokeDoorCode(revokeCodeId);
                }}
              >
                {revokingCode ? 'Revoking…' : 'Revoke code'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
