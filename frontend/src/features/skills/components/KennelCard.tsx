import { Icon } from '../../../components/icons/Icon';
import type { KennelItem } from '../../../lib/data/types';
import { useStore } from '../../../lib/store/store';
import styles from './KennelCard.module.css';

export type KennelCardProps = {
  item: KennelItem;
};

export function KennelCard({ item }: KennelCardProps) {
  const addSkill = useStore((s) => s.addSkill);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.icon}>
          <Icon name={item.icon} size={17} />
        </span>
        <span className={styles.name}>{item.name}</span>
      </div>

      <div className={styles.description}>{item.desc}</div>

      <button type="button" className={styles.addButton} onClick={() => addSkill(item.id)}>
        Add
      </button>
    </div>
  );
}
