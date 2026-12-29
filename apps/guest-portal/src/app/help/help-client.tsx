'use client';

import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import { guestMessage } from '@/lib/api/guest-message';

import {
  MAX_REQUEST_LENGTH,
  TOPICS,
  URGENCY,
  helpDataSource,
  isRequestOver,
  requestOf,
  requestProblem,
  requestStatus,
  type Night,
  type TopicId,
} from './help-requests';
import styles from './help.module.css';
import { HelpArticles } from './HelpArticles';
import { RequestThread } from './RequestThread';

import type { SupportTicketDto, SupportTicketPriority } from '@c1rcle/contracts';

const DELETION_SUBJECT = 'Account deletion request';
const DELETION_TEXT =
  'I would like to request deletion of my C1RCLE account. Please verify my identity and let me know the next steps.';

const LIST_ERROR = 'We couldn’t load your requests.';
const OPEN_ERROR = 'We couldn’t open this request.';

export function HelpClient({
  requestType = null,
  topic: startTopic,
  booking = null,
}: {
  readonly requestType?: 'account-deletion' | null;
  /** What the guest came to write about, from the link they followed. */
  readonly topic?: TopicId | undefined;
  /** The booking number they came from. */
  readonly booking?: string | null;
} = {}) {
  const deleting = requestType === 'account-deletion';
  const [requests, setRequests] = useState<SupportTicketDto[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [topic, setTopic] = useState<TopicId>(deleting ? 'account' : (startTopic ?? 'door'));
  const [nights, setNights] = useState<readonly Night[]>(
    booking
      ? [{ id: booking, title: `booking ${booking}`, label: 'Your booking', reference: booking }]
      : [],
  );
  const [nightId, setNightId] = useState(booking ?? '');
  const [priority, setPriority] = useState<SupportTicketPriority>('medium');
  const [text, setText] = useState(deleting ? DELETION_TEXT : '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [selected, setSelected] = useState<{ id: string; title: string } | null>(null);
  const [detail, setDetail] = useState<SupportTicketDto | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  // The request the guest last opened, so a slower earlier answer cannot replace it.
  const openRequestId = useRef<string | null>(null);
  const contact = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    helpDataSource
      .list()
      .then((items) => {
        if (active) setRequests(items);
      })
      .catch((error: unknown) => {
        if (active) setListError(guestMessage(error, LIST_ERROR));
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    // Only a shortcut: without it the guest can still write which night in the message.
    helpDataSource
      .nights()
      .then((items) => {
        if (!active || items.length === 0) return;
        const from = booking ? items.find((night) => night.reference === booking) : undefined;
        if (from) setNightId((current) => (current === booking ? from.id : current));
        setNights((current) => (from ? items : [...current, ...items]));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [booking]);

  // On a phone the form sits below the questions, so go straight to it when that's why they came.
  const cameToWrite = deleting || startTopic !== undefined || booking !== null;
  useEffect(() => {
    if (cameToWrite && window.innerWidth < 860) {
      contact.current?.scrollIntoView({ block: 'start' });
    }
  }, [cameToWrite]);

  async function loadRequests() {
    setLoadingList(true);
    setListError(null);
    try {
      setRequests(await helpDataSource.list());
    } catch (error) {
      setListError(guestMessage(error, LIST_ERROR));
    } finally {
      setLoadingList(false);
    }
  }

  function select(request: { id: string; title: string }) {
    openRequestId.current = request.id;
    setSelected(request);
    setDetail(null);
    setDetailError(null);
    setNotice(null);
    setReplyText('');
    setReplyError(null);
  }

  async function openRequest(request: { id: string; title: string }) {
    select(request);
    try {
      const loaded = await helpDataSource.detail(request.id);
      if (openRequestId.current === request.id) setDetail(loaded);
    } catch (error) {
      if (openRequestId.current === request.id) setDetailError(guestMessage(error, OPEN_ERROR));
    }
  }

  function closeRequest() {
    openRequestId.current = null;
    setSelected(null);
    setDetail(null);
    requestAnimationFrame(() => contact.current?.focus({ preventScroll: true }));
  }

  async function handleSubmit() {
    const problem = requestProblem(text);
    if (problem) {
      setSubmitError(problem);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await helpDataSource.submit(
        requestOf({
          topic,
          text,
          priority,
          night: nights.find((night) => night.id === nightId),
          subject: deleting && topic === 'account' ? DELETION_SUBJECT : undefined,
        }),
      );
      setText('');
      setNightId('');
      select({ id: created.id, title: created.subject });
      setDetail(created);
      setNotice('Sent. We’ll reply here.');
      await loadRequests();
    } catch (error) {
      setSubmitError(guestMessage(error, 'We couldn’t send your message. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply() {
    if (selected === null || replyText.trim() === '' || sending) return;
    const { id } = selected;
    setSending(true);
    setReplyError(null);
    try {
      const updated = await helpDataSource.message(id, replyText.trim());
      if (openRequestId.current === id) {
        setDetail(updated);
        setReplyText('');
        setNotice(null);
      }
      await loadRequests();
    } catch (error) {
      if (openRequestId.current === id)
        setReplyError(guestMessage(error, 'We couldn’t send your reply. Please try again.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={ui['page']}>
      <div aria-hidden="true" className={styles['wash']} />
      <div className={styles['wrap']}>
        <h1 className={styles['heading']}>How can we help?</h1>
        <HelpArticles>
          <div ref={contact} tabIndex={-1} className={styles['contact']}>
            {selected ? (
              <RequestThread
                key={selected.id}
                title={selected.title}
                request={detail?.id === selected.id ? detail : null}
                loadError={detailError}
                notice={notice}
                reply={replyText}
                sending={sending}
                replyError={replyError}
                onBack={closeRequest}
                onRetry={() => void openRequest(selected)}
                onReplyChange={setReplyText}
                onSend={() => void handleReply()}
              />
            ) : (
              <>
                <form
                  noValidate
                  className={styles['form']}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!submitting) void handleSubmit();
                  }}
                >
                  <h2>Write to us</h2>
                  {deleting ? (
                    <p className={styles['guide']}>
                      Send this and our team will check it’s you, then tell you what happens next.
                      Your account is not deleted by sending it.
                    </p>
                  ) : null}
                  <label htmlFor="help-topic">What it’s about</label>
                  <select
                    id="help-topic"
                    value={topic}
                    onChange={(event) => {
                      setTopic(event.target.value as TopicId);
                    }}
                  >
                    {TOPICS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  {nights.length > 0 ? (
                    <>
                      <label htmlFor="help-night">Which night</label>
                      <select
                        id="help-night"
                        value={nightId}
                        onChange={(event) => {
                          setNightId(event.target.value);
                        }}
                      >
                        <option value="">Not about a booking</option>
                        {nights.map((night) => (
                          <option key={night.id} value={night.id}>
                            {night.label}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : null}
                  <label htmlFor="help-urgency">How urgent is it</label>
                  <select
                    id="help-urgency"
                    value={priority}
                    onChange={(event) => {
                      setPriority(event.target.value as SupportTicketPriority);
                    }}
                  >
                    {URGENCY.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <label htmlFor="help-text">What happened</label>
                  <textarea
                    id="help-text"
                    maxLength={MAX_REQUEST_LENGTH}
                    placeholder="Tell us in a line or two"
                    value={text}
                    aria-invalid={submitError !== null}
                    aria-describedby="help-problem"
                    onChange={(event) => {
                      setText(event.target.value);
                      setSubmitError(null);
                    }}
                  />
                  <p id="help-problem" role="alert" className={styles['problem']}>
                    {submitError}
                  </p>
                  <button type="submit" className={ui['cta']} disabled={submitting}>
                    {submitting ? 'Sending…' : 'Send'}
                  </button>
                </form>
                <RequestList
                  requests={requests}
                  loading={loadingList}
                  error={listError}
                  onRefresh={() => void loadRequests()}
                  onOpen={(request) => void openRequest({ id: request.id, title: request.subject })}
                />
              </>
            )}
          </div>
        </HelpArticles>
      </div>
    </div>
  );
}

function RequestList({
  requests,
  loading,
  error,
  onRefresh,
  onOpen,
}: {
  readonly requests: readonly SupportTicketDto[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly onRefresh: () => void;
  readonly onOpen: (request: SupportTicketDto) => void;
}) {
  // Nothing sent yet: the form above says all there is to say.
  if (!loading && requests.length === 0 && error === null) return null;
  return (
    <section aria-labelledby="help-requests" className={styles['requests']}>
      <div className={styles['requestsTop']}>
        <h2 id="help-requests">Your requests</h2>
        <button type="button" disabled={loading} onClick={onRefresh}>
          {error === null ? 'Refresh' : 'Try again'}
        </button>
      </div>
      {error === null ? null : (
        <p role="alert" className={styles['listProblem']}>
          {error}
        </p>
      )}
      {loading && requests.length === 0 ? (
        <div role="status" className={styles['listLoading']}>
          <span className={ui['hidden']}>Loading your requests…</span>
          <span />
          <span />
        </div>
      ) : (
        <ul>
          {requests.map((request) => (
            <li key={request.id}>
              <button
                type="button"
                onClick={() => {
                  onOpen(request);
                }}
              >
                <span>
                  <span className={styles['subject']}>{request.subject}</span>
                  <span className={isRequestOver(request) ? styles['done'] : styles['live']}>
                    {requestStatus(request)}
                  </span>
                </span>
                <Icon name="next" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
