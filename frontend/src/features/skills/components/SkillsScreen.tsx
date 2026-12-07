import { useEffect } from 'react';
import { Icon } from '../../../components/icons/Icon';
import { OgExplainer } from '../../../components/ui/OgExplainer';
import { useStore } from '../../../lib/store/store';
import { loadKennel, loadSkills } from '../data';
import { KennelCard } from './KennelCard';
import { SkillCard } from './SkillCard';
import styles from './SkillsScreen.module.css';

/** The "library" screen: installed skills and the kennel catalog. */
export function SkillsScreen() {
  const skills = useStore((s) => s.skills);
  const kennel = useStore((s) => s.kennel);
  const operator = useStore((s) => s.operator);
  const openKennelBrowse = useStore((s) => s.openKennelBrowse);

  useEffect(() => {
    void loadSkills();
    void loadKennel();
  }, []);

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <h1 className={styles.title}>The library</h1>
        <span className={styles.subtitle}>what Hachi can do</span>
        <div className={styles.spacer} />
        <button
          type="button"
          className={styles.browseButton}
          onClick={openKennelBrowse}
          aria-label="Browse the kennel"
        >
          <Icon name="skills" size={15} />
          Browse the kennel
        </button>
      </div>

      <div className={`hachi-scroll ${styles.body}`}>
        <div className={styles.content}>
          <OgExplainer
            headline="What is a .og skill file?"
            body={
              <>
                Skills are stored as <code className={styles.inlineCode}>.og</code> (ObjectGraph)
                files. Hachi reads them in three passes (first a short routing index, then
                summaries, then full content only when needed), so it uses far fewer tokens than
                loading a whole document. You can browse, add, and remove skills from the kennel
                below.
              </>
            }
          />

          <section>
            <h2 className={styles.sectionTitle}>Installed</h2>

            {skills.length === 0 ? (
              <div className={styles.empty}>
                <span>No skills installed yet.</span>
                <button type="button" className={styles.emptyButton} onClick={openKennelBrowse}>
                  Browse the kennel
                </button>
              </div>
            ) : (
              <div className={styles.installedGrid}>
                {skills.map((skill) => (
                  <SkillCard key={skill.id} skill={skill} operator={operator} />
                ))}
              </div>
            )}
          </section>

          {kennel.length > 0 && (
            <section>
              <h2 className={styles.sectionTitle}>From the kennel</h2>
              <div className={styles.kennelGrid}>
                {kennel.map((item) => (
                  <KennelCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
