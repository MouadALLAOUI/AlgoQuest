'use client';

import { I18nProvider } from '@/lib/i18n';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/lib/themeProvider';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        {children}
      </ThemeProvider>
      <Toaster />
    </I18nProvider>
  );
}
