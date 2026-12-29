import styles from './Place.module.css';

/** Section heading with the glowing bar; the last words are orange. */
export function PlaceHeading({
  id,
  text,
  orange,
}: {
  readonly id: string;
  readonly text: string;
  readonly orange?: string | undefined;
}) {
  return (
    <h2 id={id} className={styles['heading']}>
      <span aria-hidden="true" className={styles['bar']} />
      <span>
        {text}
        {orange ? (
          <>
            {' '}
            <span className={styles['orange']}>{orange}</span>
          </>
        ) : null}
      </span>
    </h2>
  );
}
