// One interaction card: metadata, transcript, chips, and the rating and note controls.

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const apiGetMock = vi.fn();
const apiSendMock = vi.fn();
vi.mock('../../../lib/data/client', () => ({
  USE_MOCKS: false,
  apiGet: (path: string, params?: unknown) => apiGetMock(path, params),
  apiSend: (method: string, path: string, body?: unknown) => apiSendMock(method, path, body),
  registerReconnectCallback: vi.fn(),
  isNetworkError: () => false,
  API_BASE: '/api',
  authHeaders: () => ({}),
  ApiError: class ApiError extends Error {},
}));

import type { AgentInteraction } from '../../../lib/data/types';
import { useStore } from '../../../lib/store/store';
import { fmtTokens, fmtUSD } from '../../../lib/ui/format';
import { InteractionCard } from './InteractionCard';

function makeInteraction(overrides: Partial<AgentInteraction> = {}): AgentInteraction {
  return {
    id: 'ix-1',
    sessionId: 'sess-1',
    turnId: null,
    ts: '2026-01-01T00:00:00Z',
    tsHuman: '5m ago',
    userInput: 'What is in the report?',
    agentOutput: 'The report covers Q3 revenue.',
    toolCalls: [],
    memoryHits: [],
    modelUsed: '',
    tokenCost: null,
    tokens: null,
    rating: null,
    notes: null,
    ...overrides,
  };
}

beforeEach(() => {
  apiGetMock.mockReset();
  apiSendMock.mockReset();
  apiSendMock.mockResolvedValue({ ok: true });
  apiGetMock.mockResolvedValue({ interactions: [] });
  useStore.setState({ interactions: [] });
});

afterEach(() => {
  cleanup();
});

describe('InteractionCard: transcript and metadata', () => {
  it('shows the timestamp, the user input, and the agent output', () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    expect(screen.getByText('5m ago')).toBeTruthy();
    expect(screen.getByText('What is in the report?')).toBeTruthy();
    expect(screen.getByText(/report covers Q3 revenue/)).toBeTruthy();
  });

  it('hides the injected attachment instructions from the user input', () => {
    const userInput =
      'Summarize this\n[Attached file: notes.txt]\n(Use the read tool with path: /tmp/notes.txt)';
    render(<InteractionCard interaction={makeInteraction({ userInput })} />);

    expect(screen.getByText('Summarize this')).toBeTruthy();
    expect(screen.queryByText(/Attached file/)).toBeNull();
  });

  it('omits the transcript blocks when the turn has no input or output', () => {
    render(<InteractionCard interaction={makeInteraction({ userInput: '', agentOutput: '' })} />);

    expect(screen.queryByText('You')).toBeNull();
    expect(screen.queryByText('Hachi')).toBeNull();
  });

  it('shows the model, the cost, and the token count when they are present', () => {
    const interaction = makeInteraction({
      modelUsed: 'claude-haiku-4-5',
      tokenCost: 0.5,
      tokens: 850,
    });
    render(<InteractionCard interaction={interaction} />);

    expect(screen.getByText('claude-haiku-4-5')).toBeTruthy();
    expect(screen.getByText(fmtUSD(0.5))).toBeTruthy();
    expect(screen.getByText(`${fmtTokens(850)} tok`)).toBeTruthy();
  });

  it('lists every tool call and memory hit, including repeats', () => {
    const interaction = makeInteraction({
      toolCalls: ['read_file', 'read_file', 'list_dir'],
      memoryHits: ['Prefers dark mode'],
    });
    render(<InteractionCard interaction={interaction} />);

    expect(screen.getAllByText('read_file')).toHaveLength(2);
    expect(screen.getByText('list_dir')).toBeTruthy();
    expect(screen.getByText('Prefers dark mode')).toBeTruthy();
  });
});

describe('InteractionCard: rating', () => {
  it('marks the selected thumb as pressed and shows a rating badge', () => {
    render(<InteractionCard interaction={makeInteraction({ rating: 'down' })} />);

    const up = screen.getByRole('button', { name: 'Thumbs up' });
    const down = screen.getByRole('button', { name: 'Thumbs down' });
    expect(up.getAttribute('aria-pressed')).toBe('false');
    expect(down.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('thumbs down')).toBeTruthy();
    expect(screen.queryByText('thumbs up')).toBeNull();
  });

  it('shows no rating badge for an unrated turn', () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    expect(screen.queryByText('thumbs up')).toBeNull();
    expect(screen.queryByText('thumbs down')).toBeNull();
  });

  it('sends the rating to the gateway when a thumb is clicked', async () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Thumbs down' }));

    await waitFor(() =>
      expect(apiSendMock).toHaveBeenCalledWith('PUT', '/interactions/ix-1/rating', {
        rating: 'down',
        notes: undefined,
      }),
    );
  });
});

describe('InteractionCard: notes', () => {
  it('opens the note editor from the toggle and closes it again', () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    const toggle = screen.getByRole('button', { name: 'Add note' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Add a note about this turn')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByLabelText('Add a note about this turn')).toBeTruthy();

    fireEvent.click(toggle);
    expect(screen.queryByLabelText('Add a note about this turn')).toBeNull();
  });

  it('previews an existing note and hides the preview while editing', () => {
    render(<InteractionCard interaction={makeInteraction({ notes: 'Too vague' })} />);

    expect(screen.getByText('Too vague')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    expect(screen.queryByText('Too vague', { selector: 'span' })).toBeNull();
    const input = screen.getByLabelText('Add a note about this turn');
    if (!(input instanceof HTMLTextAreaElement)) throw new Error('expected a textarea');
    expect(input.value).toBe('Too vague');
  });

  it('saves a note on an unrated turn as a thumbs up', async () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Add a note about this turn'), {
      target: { value: '  Needs a source  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(apiSendMock).toHaveBeenCalledWith('PUT', '/interactions/ix-1/rating', {
        rating: 'up',
        notes: 'Needs a source',
      }),
    );
    expect(screen.queryByLabelText('Add a note about this turn')).toBeNull();
  });

  it('saves a note with the rating the turn already has', async () => {
    render(<InteractionCard interaction={makeInteraction({ rating: 'down' })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Add a note about this turn'), {
      target: { value: 'Wrong number' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(apiSendMock).toHaveBeenCalledWith('PUT', '/interactions/ix-1/rating', {
        rating: 'down',
        notes: 'Wrong number',
      }),
    );
  });

  it('includes the typed note when a thumb is clicked', async () => {
    render(<InteractionCard interaction={makeInteraction()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Add a note about this turn'), {
      target: { value: 'Clear and short' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Thumbs up' }));

    await waitFor(() =>
      expect(apiSendMock).toHaveBeenCalledWith('PUT', '/interactions/ix-1/rating', {
        rating: 'up',
        notes: 'Clear and short',
      }),
    );
  });
});
