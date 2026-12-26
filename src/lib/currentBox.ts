import { createContext, useContext } from 'react';
import type { Box } from './boxes';

/** The box whose tabs are open. The tabs' layout loads it once and only shows them to someone who can read it. */
export type CurrentBox = { box: Box; me: string; isHost: boolean };

export const BoxContext = createContext<CurrentBox | null>(null);

export function useCurrentBox(): CurrentBox {
  const current = useContext(BoxContext);
  if (!current) throw new Error('useCurrentBox only works inside a box’s tabs.');
  return current;
}
