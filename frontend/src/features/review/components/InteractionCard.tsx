import type { ReactNode } from 'react';
import { Icon } from '../../../components/icons/Icon';
import { Markdown } from '../../../components/ui/Markdown';
import { extractInjectedAttachments } from '../../../lib/data/domains/chat';
import type { AgentInteraction } from '../../../lib/data/types';
import { fmtTokens, fmtUSD } from '../../../lib/ui/format';
import styles from './InteractionCard.module.css';
import { RatingControls } from './RatingControls';

interface RatingBadgeProps {
  rating: AgentInteraction['rating'];
}

function RatingBadge({ rating }: RatingBadgeProps) {
  if (rating === null) return null;
  const isUp = rating === 'up';
  return (
    <span className={`${styles.badge} ${isUp ? styles.badgeUp : styles.badgeDown}`}>
      <Icon name="arrow-up" size={13} className={isUp ? undefined : styles.flipped} />
      {isUp ? 'thumbs up' : 'thumbs down'}
    </span>
  );
}

interface TranscriptBlockProps {
  label: string;
  boxClassName: string;
  children: ReactNode;
}

function TranscriptBlock({ label, boxClassName, children }: TranscriptBlockProps) {
  return (
    <div>
      <div className={styles.blockLabel}>{label}</div>
      <div className={boxClassName}>{children}</div>
    </div>
  );
}

/** Pairs each string with a key built from its text and its occurrence count. */
function withKeys(items: string[]): { key: string; text: string }[] {
  const seen = new Map<string, number>();
  return items.map((text) => {
    const occurrence = (seen.get(text) ?? 0) + 1;
    seen.set(text, occurrence);
    return { key: `${text}:${occurrence}`, text };
  });
}

export interface InteractionCardProps {
  interaction: AgentInteraction;
}

export function InteractionCard({ interaction }: InteractionCardProps) {
  const toolCalls = withKeys(interaction.toolCalls);
  const memoryHits = withKeys(interaction.memoryHits);

  return (
    <div className={styles.card}>
      <div className={styles.metaRow}>
        <span className={styles.timestamp}>{interaction.tsHuman}</span>
        {interaction.modelUsed && (
          <>
            <span className={styles.dot}>·</span>
            <span>{interaction.modelUsed}</span>
          </>
        )}
        {interaction.tokenCost != null && (
          <>
            <span className={styles.dot}>·</span>
            <span className={styles.numeric}>{fmtUSD(interaction.tokenCost)}</span>
          </>
        )}
        {interaction.tokens != null && (
          <>
            <span className={styles.dot}>·</span>
            <span className={styles.numeric}>{fmtTokens(interaction.tokens)} tok</span>
          </>
        )}
        <div className={styles.spacer} />
        <RatingBadge rating={interaction.rating} />
      </div>

      {interaction.userInput && (
        <TranscriptBlock label="You" boxClassName={`${styles.block} ${styles.userBlock}`}>
          {extractInjectedAttachments(interaction.userInput).text}
        </TranscriptBlock>
      )}

      {interaction.agentOutput && (
        <TranscriptBlock
          label="Hachi"
          boxClassName={`${styles.block} ${styles.agentBlock} hachi-scroll`}
        >
          <Markdown text={interaction.agentOutput} />
        </TranscriptBlock>
      )}

      {(toolCalls.length > 0 || memoryHits.length > 0) && (
        <div className={styles.chips}>
          {toolCalls.map(({ key, text }) => (
            <span key={key} className={`${styles.chip} ${styles.toolChip}`}>
              <Icon name="terminal" size={11} />
              {text}
            </span>
          ))}
          {memoryHits.map(({ key, text }) => (
            <span key={key} className={`${styles.chip} ${styles.memoryChip}`}>
              <Icon name="memory" size={11} />
              {text}
            </span>
          ))}
        </div>
      )}

      <RatingControls interaction={interaction} />
    </div>
  );
}
