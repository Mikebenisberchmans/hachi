import { createFileRoute } from '@tanstack/react-router';
import { SkillsScreen } from '../features/skills/components/SkillsScreen';

export const Route = createFileRoute('/skills')({
  component: SkillsScreen,
});
