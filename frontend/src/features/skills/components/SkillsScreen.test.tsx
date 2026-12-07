import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KennelItem, Skill } from '../../../lib/data/types';
import { useStore } from '../../../lib/store/store';
import { SkillsScreen } from './SkillsScreen';

vi.mock('../data', () => ({
  loadSkills: vi.fn(async () => {}),
  loadKennel: vi.fn(async () => {}),
}));

const freshSkill: Skill = {
  id: 'planner',
  icon: 'sparkles',
  name: 'Planner',
  desc: 'role: planner',
  uses: '3 times',
  lastUsed: 'today',
  stale: false,
};

const staleSkill: Skill = { ...freshSkill, id: 'old', name: 'Old skill', stale: true };

const kennelItem: KennelItem = {
  id: 'github',
  icon: 'sparkles',
  name: 'GitHub',
  desc: 'Code hosting',
};

function seed(patch: { skills?: Skill[]; kennel?: KennelItem[]; operator?: boolean }) {
  useStore.setState({ skills: [], kennel: [], operator: false, ...patch });
}

describe('SkillsScreen', () => {
  beforeEach(() => {
    useStore.setState({ kennelConsent: null, kennelBrowseOpen: false });
  });

  afterEach(() => {
    cleanup();
    seed({});
  });

  it('lists installed skills and the kennel catalog', () => {
    seed({ skills: [freshSkill], kennel: [kennelItem] });
    render(<SkillsScreen />);

    expect(screen.getByRole('heading', { level: 1, name: 'The library' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Installed' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'From the kennel' })).toBeTruthy();
    expect(screen.getByText('Planner')).toBeTruthy();
    expect(screen.getByText('GitHub')).toBeTruthy();
  });

  it('shows an empty state that opens the kennel, and hides the empty kennel section', () => {
    seed({});
    render(<SkillsScreen />);

    expect(screen.getByText('No skills installed yet.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'From the kennel' })).toBeNull();

    const browseButtons = screen.getAllByRole('button', { name: 'Browse the kennel' });
    fireEvent.click(browseButtons[browseButtons.length - 1]);
    expect(useStore.getState().kennelBrowseOpen).toBe(true);
  });

  it('asks for consent when a kennel skill is added', () => {
    seed({ skills: [freshSkill], kennel: [kennelItem] });
    render(<SkillsScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(useStore.getState().kennelConsent).toEqual(kennelItem);
  });

  it('removes a stale skill only after a second click, and Escape cancels', () => {
    seed({ skills: [staleSkill] });
    render(<SkillsScreen />);

    fireEvent.click(screen.getByRole('button', { name: /^Remove Old skill skill/ }));
    expect(useStore.getState().skills).toHaveLength(1);

    const confirm = screen.getByRole('button', { name: 'Confirm remove Old skill skill' });
    fireEvent.keyDown(confirm, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Confirm remove Old skill skill' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Remove Old skill skill/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm remove Old skill skill' }));
    expect(useStore.getState().skills).toHaveLength(0);
  });

  it('offers no remove button for a skill that is in use', () => {
    seed({ skills: [freshSkill] });
    render(<SkillsScreen />);

    expect(screen.queryByRole('button', { name: /^Remove Planner skill/ })).toBeNull();
  });

  it('shows a disabled edit button only in operator mode', () => {
    seed({ skills: [freshSkill], operator: false });
    const { unmount } = render(<SkillsScreen />);
    expect(screen.queryByRole('button', { name: 'Edit Planner (coming soon)' })).toBeNull();
    unmount();

    seed({ skills: [freshSkill], operator: true });
    render(<SkillsScreen />);
    const edit = screen.getByRole('button', { name: 'Edit Planner (coming soon)' });
    expect((edit as HTMLButtonElement).disabled).toBe(true);
  });
});
