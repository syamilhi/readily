import type { Metadata } from 'next';
import './globals.css';
import { ReadilyProvider } from '@/context/ReadilyContext';
import { TopNav } from '@/components/TopNav';
import { FormValidationBridge } from '@/components/FormValidationBridge';

export const metadata: Metadata = {
  title: {
    default: 'Pods | Readily',
    template: '%s | Readily',
  },
  description: 'Role-locked pods with proof-gated slots and mutual launch.',
};

const colorSchemeInitScript = `(function(){try{var s=localStorage.getItem("color-scheme");var m=document.querySelector('meta[name="color-scheme"]');if(s==="light"||s==="dark"){if(m)m.content=s;document.documentElement.setAttribute("data-theme",s);}else if(m){m.content="light dark";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0&family=Roboto+Mono:wght@400;500&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[var(--bg-subtle)] text-[var(--text)]">
        <ReadilyProvider>
          <TopNav />
          <FormValidationBridge />
          <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
        </ReadilyProvider>
      </body>
    </html>
  );
}
