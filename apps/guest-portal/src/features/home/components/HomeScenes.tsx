import Image from 'next/image';
import Link from 'next/link';

import { SCENES, sceneHref } from '../home-sections';
import { sceneFontVariables } from '../scene-fonts';

import styles from './Home.module.css';
import { SectionTitle } from './SectionTitle';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

export function HomeScenes({ events }: { readonly events: readonly ExploreEvent[] }) {
  return (
    <section aria-labelledby="home-scenes-heading" className={styles['section']}>
      <SectionTitle id="home-scenes-heading" start="Choose your" accent="scene" />
      <div className={`${styles['scenes'] ?? ''} ${sceneFontVariables}`}>
        {SCENES.map((scene) => (
          <Link
            key={scene.key}
            href={sceneHref(scene, events)}
            aria-label={`${scene.name} events`}
            data-scene={scene.key}
            className={styles['scene']}
          >
            <Image
              src={`/home/scenes/${scene.image}.webp`}
              alt=""
              fill
              sizes="(max-width: 859px) 100vw, 360px"
              className={styles['sceneArt']}
            />
            <span aria-hidden="true" className={styles['sceneTint']} />
            {scene.key === 'bollywood' ? (
              <span aria-hidden="true" className={styles['sceneLights']} />
            ) : null}
            <span aria-hidden="true" className={styles['sceneWord']}>
              {scene.word}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
