// ---------------------------------------------------------------------------
// Context definitions — Separate file to satisfy react-refresh.
// ---------------------------------------------------------------------------

import type { Dispatch } from 'react';
import { createContext } from 'react';
import type { AppAction, AppState } from './reducer';

export const AppStateContext = createContext<AppState | null>(null);
export const AppDispatchContext = createContext<Dispatch<AppAction> | null>(
  null,
);
