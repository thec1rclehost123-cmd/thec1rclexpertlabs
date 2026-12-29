import Link from 'next/link';

import { MessageScreen, mainActionClass, quietActionClass } from '@/features/info/MessageScreen';

export default function NotFound() {
  return (
    <MessageScreen
      title="This page doesn’t exist"
      text="The link may be old, or the night may be over."
    >
      <Link href="/explore" className={mainActionClass}>
        Browse events
      </Link>
      <Link href="/search" className={quietActionClass}>
        Search
      </Link>
    </MessageScreen>
  );
}
