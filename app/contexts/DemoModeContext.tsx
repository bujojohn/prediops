'use client';

import { createContext, useContext } from 'react';
import type { TopLeague } from '@/app/components/navigation/sidebar/types';

/** The demo leagues to list as top leagues, or null when the data is real. */
const DemoLeaguesContext = createContext<TopLeague[] | null>(null);

export function DemoLeaguesProvider({
  value,
  children,
}: {
  value: TopLeague[] | null;
  children: React.ReactNode;
}) {
  return (
    <DemoLeaguesContext.Provider value={value}>
      {children}
    </DemoLeaguesContext.Provider>
  );
}

export function useDemoLeagues(): TopLeague[] | null {
  return useContext(DemoLeaguesContext);
}
