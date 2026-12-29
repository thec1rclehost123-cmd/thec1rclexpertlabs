import Link from 'next/link';

import { MessageScreen, mainActionClass, quietActionClass } from '@/features/info/MessageScreen';

export function PrivateDataUnavailable({ title }: { readonly title: string }) {
  return (
    <MessageScreen title={title} text="We can’t show this right now. Please check back soon.">
      <Link href="/explore" className={mainActionClass}>
        Browse events
      </Link>
      <Link href="/help" className={quietActionClass}>
        Get help
      </Link>
    </MessageScreen>
  );
}
