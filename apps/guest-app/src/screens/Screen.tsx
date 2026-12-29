import * as React from 'react';

import { eventFor } from '@/data/event';
import { calm } from '@/ui/calm';
import { copyText, shareText, textSomeone } from '@/ui/device';

import type { Sample } from '@/data/demo';

// Sample records have no fixed shape yet, so neither do the props that carry them.
// eslint-disable-next-line unused-imports/no-unused-vars -- Only types the props.
export interface Screen<P, S> {
  readonly props: Sample;
}

/** What every screen starts from. `this.state` is up to date straight after `setState`. */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- See above.
export class Screen<P = Sample, S = Sample> extends React.Component<P, S> {
  _tt: ReturnType<typeof setTimeout> | undefined;

  override setState(change: Sample, done?: () => void): void {
    const next = typeof change === 'function' ? change(this.state) : change;
    // Screens read the new state at once.
    this.state = { ...this.state, ...next };
    super.setState(next, done);
  }

  /** A message at the top of the screen that leaves by itself. */
  toast = (text: string, bad = false): void => {
    clearTimeout(this._tt);
    this.setState({
      toastT: text,
      toastBad: bad,
      toastN: ((this.state as Sample).toastN ?? 0) + 1,
    });
    this._tt = setTimeout(() => {
      this.setState({ toastT: '' });
    }, 2600);
  };

  toastVals = (): Sample => {
    const { toastT, toastN, toastBad } = (this.state ?? {}) as Sample;
    return {
      toastBad: !!toastBad,
      toastOn: !!toastT,
      toastT: toastT ?? '',
      toastKey: `t${String(toastN ?? 0)}`,
    };
  };

  shareVals = (link: string): Sample => {
    const { sharing, copied } = (this.state ?? {}) as Sample;
    const done = (text: string) => () => {
      this.setState({ sharing: false });
      this.toast(text);
    };
    return {
      sharing: !!sharing,
      openShare: () => {
        this.setState({ sharing: true, copied: false });
      },
      shutShare: () => {
        this.setState({ sharing: false });
      },
      shareLink: link,
      copyLink: () => {
        copyText(link);
        this.setState({ copied: true });
      },
      copyT: copied ? 'Copied' : 'Copy',
      cbg: copied ? '#FF6B3F' : '#fff',
      cc: copied ? '#fff' : '#000',
      sh_story: done('Added to your story'),
      sh_msg: () => {
        this.setState({ sharing: false });
        textSomeone(link);
      },
      sh_friends: done('Sent to your friends'),
      sh_more: () => {
        this.setState({ sharing: false });
        shareText(link);
      },
    };
  };

  evOf = (event: Sample): Sample => eventFor(event);
  still = (): boolean => calm();
}
