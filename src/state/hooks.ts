// ---------------------------------------------------------------------------
// Hooks — Typed accessors for App state and dispatch contexts.
//
// useAppSelector(selector) is the primary state hook. It subscribes to a
// state slice via use-context-selector — the component re-renders only when
// the selected value changes (Object.is comparison).
//
// useAppState() is kept for components that need the full state object
// (e.g., parametric selectors called in a loop). It selects the identity,
// so it re-renders on every dispatch — same behaviour as plain useContext.
//
// useAppDispatch() uses React's useContext (dispatch ref is stable).
// ---------------------------------------------------------------------------

import type { Dispatch } from 'react';
import { useContext } from 'react';
import { useContextSelector } from 'use-context-selector';
import { AppDispatchContext, AppStateContext } from './contexts';
import type { AppAction, AppState } from './reducer';

/**
 * Select a derived value from AppState. The component only re-renders when
 * the selected value changes (Object.is). Prefer this over useAppState.
 */
export const useAppSelector = <T>(selector: (state: AppState) => T): T =>
  useContextSelector(AppStateContext, (state) => {
    if (state === null) {
      throw new Error('useAppSelector must be used within an AppProvider');
    }
    return selector(state);
  });

/**
 * Access the full AppState object. Re-renders on every dispatch.
 * Prefer useAppSelector where possible.
 */
export const useAppState = (): AppState => {
  const state = useContextSelector(AppStateContext, (s) => s);
  if (state === null) {
    throw new Error('useAppState must be used within an AppProvider');
  }
  return state;
};

export const useAppDispatch = (): Dispatch<AppAction> => {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === null) {
    throw new Error('useAppDispatch must be used within an AppProvider');
  }
  return dispatch;
};
