import { useState } from 'react';
import { Icon } from '../../../components/icons/Icon';
import type { AgentInteraction } from '../../../lib/data/types';
import { rateInteraction } from '../data';
import styles from './RatingControls.module.css';

type Rating = 'up' | 'down';

interface RatingButtonProps {
  value: Rating;
  selected: boolean;
  onSelect: (value: Rating) => void;
}

function RatingButton({ value, selected, onSelect }: RatingButtonProps) {
  const isUp = value === 'up';
  return (
    <button
      type="button"
      className={`${styles.button} ${styles.rating} ${isUp ? styles.ratingUp : styles.ratingDown}`}
      aria-label={isUp ? 'Thumbs up' : 'Thumbs down'}
      aria-pressed={selected}
      onClick={() => onSelect(value)}
    >
      <Icon name="arrow-up" size={13} className={isUp ? undefined : styles.flipped} />
      {isUp ? 'Good' : 'Poor'}
    </button>
  );
}

export interface RatingControlsProps {
  interaction: AgentInteraction;
}

/** The rating row (thumbs, note toggle, note preview) and the note editor below it. */
export function RatingControls({ interaction }: RatingControlsProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesValue, setNotesValue] = useState(interaction.notes ?? '');

  function handleRate(rating: Rating) {
    void rateInteraction(interaction.id, rating, notesValue.trim() || undefined);
  }

  function handleSaveNote() {
    // Saves with the current rating, or "up" when the turn is unrated.
    const rating = interaction.rating ?? 'up';
    void rateInteraction(interaction.id, rating, notesValue.trim() || undefined);
    setNotesOpen(false);
  }

  return (
    <>
      <div className={styles.row}>
        <RatingButton value="up" selected={interaction.rating === 'up'} onSelect={handleRate} />
        <RatingButton value="down" selected={interaction.rating === 'down'} onSelect={handleRate} />

        <button
          type="button"
          className={`${styles.button} ${styles.noteToggle}`}
          onClick={() => setNotesOpen((open) => !open)}
          aria-expanded={notesOpen}
        >
          <Icon name="pencil" size={12} />
          {interaction.notes ? 'Edit note' : 'Add note'}
        </button>

        {interaction.notes && !notesOpen && (
          <span className={styles.notePreview}>{interaction.notes}</span>
        )}
      </div>

      {notesOpen && (
        <div className={styles.editor}>
          <textarea
            className={styles.noteInput}
            value={notesValue}
            onChange={(e) => setNotesValue(e.target.value)}
            placeholder="Add a note about this turn…"
            aria-label="Add a note about this turn"
            rows={2}
          />
          <button type="button" className={styles.saveButton} onClick={handleSaveNote}>
            Save
          </button>
        </div>
      )}
    </>
  );
}
