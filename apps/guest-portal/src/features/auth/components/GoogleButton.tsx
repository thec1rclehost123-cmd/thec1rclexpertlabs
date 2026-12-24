import Image from 'next/image';

import { SocialButton } from './SocialButton';

export function GoogleButton({ next }: { readonly next: string }) {
  return (
    <SocialButton
      provider="google"
      name="Google"
      next={next}
      logo={<Image src="/auth/google-g.png" width={20} height={20} alt="" aria-hidden />}
    />
  );
}
