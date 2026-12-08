import { useEffect } from 'react';
import { Icon } from '../../../components/icons/Icon';
import { PendingCard } from '../../../components/ui/PendingCard';
import { useStore } from '../../../lib/store/store';
import { loadInteractions } from '../data';
import { InteractionCard } from './InteractionCard';
import styles from './ReviewScreen.module.css';

/** The review screen: lists agent turns and lets the user rate each one. */
export function ReviewScreen() {
  const interactions = useStore((s) => s.interactions);
  const loadedReview = useStore((s) => s.loaded.review);

  useEffect(() => {
    void loadInteractions();
  }, []);

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <h1 className={styles.title}>Review</h1>
        <span className={styles.subtitle}>rate each turn to improve Hachi</span>
        <div className={styles.spacer} />
        <span className={styles.count}>
          {interactions.length} turn{interactions.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className={`${styles.body} hachi-scroll`}>
        <div className={styles.list}>
          {!loadedReview ? (
            <PendingCard label="Loading interactions…" />
          ) : interactions.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <Icon name="eye" size={28} />
              </div>
              No interactions to review yet. Start a conversation with Hachi.
            </div>
          ) : (
            interactions.map((interaction) => (
              <InteractionCard key={interaction.id} interaction={interaction} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
