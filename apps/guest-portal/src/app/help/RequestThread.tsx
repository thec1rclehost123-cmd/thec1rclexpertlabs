'use client';

import { useEffect, useRef } from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import { MAX_REPLY_LENGTH, isRequestOver, messageTime, requestStatus } from './help-requests';
import styles from './help.module.css';

import type { SupportTicketDto } from '@c1rcle/contracts';

/** One request and its replies. `request` is null while it loads. */
export function RequestThread({
  title,
  request,
  loadError,
  notice,
  reply,
  sending,
  replyError,
  onBack,
  onRetry,
  onReplyChange,
  onSend,
}: {
  readonly title: string;
  readonly request: SupportTicketDto | null;
  readonly loadError: string | null;
  readonly notice: string | null;
  readonly reply: string;
  readonly sending: boolean;
  readonly replyError: string | null;
  readonly onBack: () => void;
  readonly onRetry: () => void;
  readonly onReplyChange: (value: string) => void;
  readonly onSend: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest('section')?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <section aria-labelledby="help-request" className={styles['thread']}>
      <div className={styles['threadTop']}>
        <button
          type="button"
          aria-label="Back to your requests"
          className={ui['round']}
          onClick={onBack}
        >
          <Icon name="back" />
        </button>
        <div>
          <h2 ref={heading} id="help-request" tabIndex={-1}>
            {title}
          </h2>
          {request ? <p>{requestStatus(request)}</p> : null}
        </div>
      </div>
      {notice ? (
        <p role="status" className={styles['notice']}>
          {notice}
        </p>
      ) : null}
      {request ? (
        <>
          <ul className={styles['messages']}>
            <Message mine text={request.description} at={request.createdAt} />
            {request.messages.map((message) => (
              <Message
                key={message.id}
                mine={message.senderRole !== 'admin'}
                text={message.content}
                at={message.createdAt}
              />
            ))}
          </ul>
          {request.status === 'closed' ? (
            <p className={styles['over']}>
              This request is closed. Need more help? Go back and write to us again.
            </p>
          ) : (
            <form
              className={styles['reply']}
              onSubmit={(event) => {
                event.preventDefault();
                onSend();
              }}
            >
              <label htmlFor="help-reply" className={ui['hidden']}>
                Reply
              </label>
              <textarea
                id="help-reply"
                rows={1}
                maxLength={MAX_REPLY_LENGTH}
                placeholder={isRequestOver(request) ? 'Still need help? Reply' : 'Reply'}
                value={reply}
                onChange={(event) => {
                  onReplyChange(event.target.value);
                }}
              />
              <button
                type="submit"
                aria-label={sending ? 'Sending…' : 'Send reply'}
                disabled={sending || reply.trim() === ''}
              >
                <Icon name="send" />
              </button>
            </form>
          )}
          {replyError ? (
            <p role="alert" className={styles['problem']}>
              {replyError}
            </p>
          ) : null}
        </>
      ) : loadError ? (
        <div className={styles['failed']}>
          <p role="alert">{loadError}</p>
          <button type="button" className={ui['grey']} onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : (
        <div role="status" className={styles['threadLoading']}>
          <span className={ui['hidden']}>Loading your request…</span>
          <span />
          <span />
        </div>
      )}
    </section>
  );
}

function Message({
  mine = false,
  text,
  at,
}: {
  readonly mine?: boolean;
  readonly text: string;
  readonly at: string;
}) {
  const time = messageTime(at);
  return (
    <li className={mine ? styles['mine'] : undefined}>
      <p className={styles['bubble']}>{text}</p>
      <p className={styles['by']}>
        {mine ? 'You' : 'THE C1RCLE'}
        {time ? `, ${time}` : ''}
      </p>
    </li>
  );
}
