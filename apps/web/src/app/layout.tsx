import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Quantum Assistant',
  description: 'Omnichannel AI CRM',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        style={{ fontFamily: 'system-ui, sans-serif', margin: 0, padding: '1rem' }}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
