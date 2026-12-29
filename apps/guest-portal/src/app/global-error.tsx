'use client';

import { MessageScreen, mainActionClass, quietActionClass } from '@/features/info/MessageScreen';

import './globals.css';

/** Last resort: the page frame itself failed, so this draws the whole document without the menus. */
export default function GlobalError({ error }: { readonly error: Error & { digest?: string } }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-black text-white antialiased">
        <title>Something went wrong | THE C1RCLE</title>
        <main>
          <MessageScreen
            title="Something went wrong"
            text="It’s on our side, not yours. Try again in a moment."
            note={error.digest ? `Error code: ${error.digest}` : undefined}
          >
            <button
              type="button"
              className={mainActionClass}
              onClick={() => {
                window.location.reload();
              }}
            >
              Try again
            </button>
            <button
              type="button"
              className={quietActionClass}
              onClick={() => {
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the app itself failed, so load Help fresh
                window.location.assign('/help');
              }}
            >
              Get help
            </button>
          </MessageScreen>
        </main>
      </body>
    </html>
  );
}
