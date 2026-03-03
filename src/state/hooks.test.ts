// @vitest-environment node
// ---------------------------------------------------------------------------
// Hooks — unit tests for useAppState, useAppSelector & useAppDispatch
//
// useAppState and useAppSelector wrap useContextSelector from
// use-context-selector. useAppDispatch wraps React's useContext.
// We test them in a Node environment (no DOM required) by mocking both
// libraries to simulate "inside provider" vs "outside provider".
// ---------------------------------------------------------------------------

import { useContext } from 'react';
import { useContextSelector } from 'use-context-selector';
import { type Mock, vi } from 'vitest';
import { useAppDispatch, useAppSelector, useAppState } from './hooks';

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return { ...actual, useContext: vi.fn() };
});

vi.mock('use-context-selector', async () => {
  const actual = await vi.importActual<typeof import('use-context-selector')>(
    'use-context-selector',
  );
  return { ...actual, useContextSelector: vi.fn() };
});

const mockedUseContext = useContext as Mock;
const mockedUseContextSelector = useContextSelector as unknown as Mock;

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// useAppState
// ---------------------------------------------------------------------------

describe('useAppState', () => {
  it('throws when called outside AppProvider', () => {
    // useContextSelector invokes the selector with the raw context value.
    // Outside the provider the value is null.
    mockedUseContextSelector.mockImplementation(
      (_ctx: unknown, sel: (v: unknown) => unknown) => sel(null),
    );
    expect(() => useAppState()).toThrow(
      'useAppState must be used within an AppProvider',
    );
  });

  it('returns non-null state when called inside AppProvider', () => {
    const fakeState = {
      workRequests: { data: [], loading: false, error: null },
    };
    mockedUseContextSelector.mockImplementation(
      (_ctx: unknown, sel: (v: unknown) => unknown) => sel(fakeState),
    );
    const result = useAppState();
    expect(result).not.toBeNull();
    expect(result).toBe(fakeState);
  });
});

// ---------------------------------------------------------------------------
// useAppSelector
// ---------------------------------------------------------------------------

describe('useAppSelector', () => {
  it('throws when called outside AppProvider', () => {
    mockedUseContextSelector.mockImplementation(
      (_ctx: unknown, sel: (v: unknown) => unknown) => sel(null),
    );
    expect(() => useAppSelector((s) => s)).toThrow(
      'useAppSelector must be used within an AppProvider',
    );
  });

  it('returns the selected slice when called inside AppProvider', () => {
    const fakeState = {
      workRequests: { data: ['a'], loading: false, error: null },
      selectedWorkRequestId: 'wr-1',
    };
    mockedUseContextSelector.mockImplementation(
      (_ctx: unknown, sel: (v: unknown) => unknown) => sel(fakeState),
    );
    const result = useAppSelector((s) => s.selectedWorkRequestId);
    expect(result).toBe('wr-1');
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
