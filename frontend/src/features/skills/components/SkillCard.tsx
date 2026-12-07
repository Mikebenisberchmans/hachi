import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../components/icons/Icon';
import type { Skill } from '../../../lib/data/types';
import { useStore } from '../../../lib/store/store';
import styles from './SkillCard.module.css';

const CONFIRM_REMOVE_MS = 4000;

export type SkillCardProps = {
  skill: Skill;
  operator: boolean;
};

export function SkillCard({ skill, operator }: SkillCardProps) {
  const removeSkill = useStore((s) => s.removeSkill);
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    },
    [],
  );

  function handleRemoveClick() {
    if (!isConfirmingRemove) {
      setIsConfirmingRemove(true);
      confirmTimerRef.current = setTimeout(() => setIsConfirmingRemove(false), CONFIRM_REMOVE_MS);
      return;
    }
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    setIsConfirmingRemove(false);
    removeSkill(skill.id);
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.icon}>
          <Icon name={skill.icon} size={18} />
        </span>
        <span className={styles.name}>{skill.name}</span>
        {operator && (
          <button
            type="button"
            className={styles.editButton}
            disabled
            aria-disabled="true"
            title="Skill editing is coming soon"
            aria-label={`Edit ${skill.name} (coming soon)`}
          >
            <Icon name="pencil" size={15} />
          </button>
        )}
      </div>

      <div className={styles.description}>{skill.desc}</div>

      <div className={styles.usage}>
        <span>
          used {skill.uses} · {skill.lastUsed}
        </span>
        {skill.stale && (
          <button
            type="button"
            className={
              isConfirmingRemove
                ? `${styles.removeButton} ${styles.removeButtonConfirming}`
                : styles.removeButton
            }
            onClick={handleRemoveClick}
            onBlur={() => setIsConfirmingRemove(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && isConfirmingRemove) {
                e.stopPropagation();
                setIsConfirmingRemove(false);
              }
            }}
            aria-label={
              isConfirmingRemove
                ? `Confirm remove ${skill.name} skill`
                : `Remove ${skill.name} skill (not used in 90 days)`
            }
          >
            {isConfirmingRemove ? 'Click again to confirm removal' : 'not used in 90 days. Remove?'}
          </button>
        )}
      </div>
    </div>
  );
}
