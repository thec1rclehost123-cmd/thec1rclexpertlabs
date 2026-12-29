import { GuestSkeleton, SkeletonBlock } from '@/components/loading/GuestSkeleton';
import ui from '@/components/ui/ui.module.css';

import styles from './help.module.css';

export default function HelpLoading() {
  return (
    <div className={ui['page']}>
      <div aria-hidden="true" className={styles['wash']} />
      <div className={styles['wrap']}>
        <p className={styles['heading']}>How can we help?</p>
        <GuestSkeleton label="Loading help">
          <SkeletonBlock className="mt-6 h-[58px] max-w-[760px] rounded-[32px] min-[860px]:mt-9 min-[860px]:h-16" />
          <div className={styles['columns']}>
            <div className="grid content-start gap-4">
              {Array.from({ length: 6 }, (_, index) => (
                <SkeletonBlock key={index} className="h-16 rounded-2xl" />
              ))}
            </div>
            <SkeletonBlock className="mt-14 h-[520px] rounded-[28px] min-[860px]:mt-0" />
          </div>
        </GuestSkeleton>
      </div>
    </div>
  );
}
