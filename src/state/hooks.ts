// ---------------------------------------------------------------------------
// Hooks — Typed accessors for App state and dispatch contexts.
// ---------------------------------------------------------------------------

import type { Dispatch } from 'react';
import { useContext } from 'react';
import { AppDispatchContext, AppStateContext } from './contexts';
import type { AppAction, AppState } from './reducer';

export const useAppState = (): AppState => {
  const state = useContext(AppStateContext);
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
