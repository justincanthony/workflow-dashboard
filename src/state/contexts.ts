// ---------------------------------------------------------------------------
// Context definitions — Separate file to satisfy react-refresh.
//
// AppStateContext uses use-context-selector's createContext so consumers
// can subscribe to state slices via useContextSelector, avoiding full-tree
// re-renders on every dispatch. See ADR 012.
//
// AppDispatchContext stays on React's createContext — dispatch identity is
// ref-stable from useReducer, so selector-based subscription adds no value.
// ---------------------------------------------------------------------------

import type { Dispatch } from 'react';
import { createContext as createReactContext } from 'react';
import { createContext } from 'use-context-selector';
import type { AppAction, AppState } from './reducer';

export const AppStateContext = createContext<AppState | null>(null);
export const AppDispatchContext =
  createReactContext<Dispatch<AppAction> | null>(null);
