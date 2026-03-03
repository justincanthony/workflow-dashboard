// ---------------------------------------------------------------------------
// Hooks — Typed accessors for App state and dispatch contexts.
//
// useAppSelector(selector) is the primary state hook. It subscribes to a
// state slice via use-context-selector — the component re-renders only when
// the selected value changes (Object.is comparison).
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
 * the selected value changes (Object.is). Prefer map-based selectors so each
 * component subscribes only to the slices it needs.
 */
export const useAppSelector = <T>(selector: (state: AppState) => T): T =>
  useContextSelector(AppStateContext, (state) => {
    if (state === null) {
      throw new Error('useAppSelector must be used within an AppProvider');
    }
    return selector(state);
  });

export const useAppDispatch = (): Dispatch<AppAction> => {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === null) {
    throw new Error('useAppDispatch must be used within an AppProvider');
  }
  return dispatch;
};
