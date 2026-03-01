// ---------------------------------------------------------------------------
// Context wiring — Connects useReducer to the component tree.
// No API calls, no effects. Pure wiring only.
// ---------------------------------------------------------------------------

import type { ReactNode } from 'react';
import { useReducer } from 'react';
import { AppDispatchContext, AppStateContext } from './contexts';
import { appReducer, initialState } from './reducer';

// --- Provider -------------------------------------------------------------

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
};
