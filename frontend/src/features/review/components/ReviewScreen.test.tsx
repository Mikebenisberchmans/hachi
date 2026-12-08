// The review screen: loading, empty, and populated states, driven through the gateway mock.

import { cleanup, render, screen } from '@testing-library/react';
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

import { useStore } from '../../../lib/store/store';
import { ReviewScreen } from './ReviewScreen';

function gatewayRecord(id: string, userInput: string) {
  return {
    id,
    session_id: 'sess-1',
    ts: new Date().toISOString(),
    user_input: userInput,
    agent_output: `Answer to ${userInput}`,
  };
}

beforeEach(() => {
  apiGetMock.mockReset();
  apiSendMock.mockReset();
  useStore.setState({
    interactions: [],
    loaded: { ...useStore.getState().loaded, review: false },
  });
});

afterEach(() => {
  cleanup();
});

describe('ReviewScreen', () => {
  it('asks the gateway for the latest 100 interactions on mount', async () => {
    apiGetMock.mockResolvedValue({ interactions: [] });
    render(<ReviewScreen />);

    await screen.findByText(/No interactions to review yet/);
    expect(apiGetMock).toHaveBeenCalledWith('/interactions', { limit: 100 });
  });

  it('shows a loading status until the first load settles', async () => {
    let release: (value: unknown) => void = () => {};
    apiGetMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    render(<ReviewScreen />);

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText(/No interactions to review yet/)).toBeNull();

    release({ interactions: [] });
    await screen.findByText(/No interactions to review yet/);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the empty message and a zero count when there is nothing to review', async () => {
    apiGetMock.mockResolvedValue({ interactions: [] });
    render(<ReviewScreen />);

    await screen.findByText(/No interactions to review yet/);
    expect(screen.getByRole('heading', { name: 'Review' })).toBeTruthy();
    expect(screen.getByText('0 turns')).toBeTruthy();
  });

  it('renders one card per interaction and pluralizes the count', async () => {
    apiGetMock.mockResolvedValue({
      interactions: [gatewayRecord('ix-1', 'First question'), gatewayRecord('ix-2', 'Second one')],
    });
    render(<ReviewScreen />);

    await screen.findByText('First question');
    expect(screen.getByText('Second one')).toBeTruthy();
    expect(screen.getByText('2 turns')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Thumbs up' })).toHaveLength(2);
  });

  it('uses the singular for one turn', async () => {
    apiGetMock.mockResolvedValue({ interactions: [gatewayRecord('ix-1', 'Only question')] });
    render(<ReviewScreen />);

    await screen.findByText('Only question');
    expect(screen.getByText('1 turn')).toBeTruthy();
  });

  it('leaves the loading state when the gateway request fails', async () => {
    apiGetMock.mockRejectedValue(new Error('gateway down'));
    render(<ReviewScreen />);

    await screen.findByText(/No interactions to review yet/);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
