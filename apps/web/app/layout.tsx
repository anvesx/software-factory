/** The one document every page sits in. */

import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import '@/styles';
import { lookScript } from '@/lib/look';
import { Providers } from './providers';

export const metadata: Metadata = { title: 'Company OS' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html
      lang="en"
      data-theme="google"
      data-font="google"
      data-density="cozy"
      suppressHydrationWarning
    >
      <body>
        {/* Applies the remembered look before first paint, so the page never flashes. */}
        <script nonce={nonce} suppressHydrationWarning>
          {lookScript}
        </script>
        <AppRouterCacheProvider>
          <Providers>{children}</Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
