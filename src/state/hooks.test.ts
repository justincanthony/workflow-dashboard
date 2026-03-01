// @vitest-environment node
// ---------------------------------------------------------------------------
// Hooks — unit tests for useAppState & useAppDispatch
//
// These hooks are thin useContext wrappers with null-guards.
// We test them in a Node environment (no DOM required) by spying on
// React.useContext to simulate "inside provider" vs "outside provider".
// ---------------------------------------------------------------------------

import { useContext } from 'react';
import { type Mock, vi } from 'vitest';
import { useAppDispatch, useAppState } from './hooks';

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return { ...actual, useContext: vi.fn() };
});

const mockedUseContext = useContext as Mock;

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// useAppState
// ---------------------------------------------------------------------------

describe('useAppState', () => {
  it('throws when called outside AppProvider', () => {
    mockedUseContext.mockReturnValue(null);
    expect(() => useAppState()).toThrow(
      'useAppState must be used within an AppProvider',
    );
  });

  it('returns non-null state when called inside AppProvider', () => {
    const fakeState = {
      workRequests: { data: [], loading: false, error: null },
    };
    mockedUseContext.mockReturnValue(fakeState);
    const result = useAppState();
    expect(result).not.toBeNull();
    expect(result).toBe(fakeState);
  });
});

// ---------------------------------------------------------------------------
// useAppDispatch
// ---------------------------------------------------------------------------

describe('useAppDispatch', () => {
  it('throws when called outside AppProvider', () => {
    mockedUseContext.mockReturnValue(null);
    expect(() => useAppDispatch()).toThrow(
      'useAppDispatch must be used within an AppProvider',
    );
  });

  it('returns non-null dispatch when called inside AppProvider', () => {
    const fakeDispatch = vi.fn();
    mockedUseContext.mockReturnValue(fakeDispatch);
    const result = useAppDispatch();
    expect(result).not.toBeNull();
    expect(typeof result).toBe('function');
    expect(result).toBe(fakeDispatch);
  });
});
