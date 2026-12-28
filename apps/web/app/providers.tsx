/** The Material UI theme. Page styles come from the design stylesheets, so no CssBaseline. */
'use client';
import { ThemeProvider, useColorScheme } from '@mui/material/styles';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { theme } from '@/theme/theme';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <FollowLook />
      {children}
    </ThemeProvider>
  );
}

/** Material UI is light or dark as the chosen look is, never as the operating system is. */
function FollowLook() {
  const { setMode } = useColorScheme();
  useEffect(() => {
    const root = document.documentElement;
    const follow = () => setMode(getComputedStyle(root).colorScheme === 'dark' ? 'dark' : 'light');
    follow();
    const observer = new MutationObserver(follow);
    observer.observe(root, { attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [setMode]);
  return null;
}
