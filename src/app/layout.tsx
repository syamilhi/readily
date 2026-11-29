import type { Metadata } from 'next';
import './globals.css';
import { ReadilyProvider } from '@/context/ReadilyContext';
import { AppSidebar } from '@/components/AppSidebar';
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
          <div className="min-h-screen lg:flex">
            <AppSidebar />
            <FormValidationBridge />
            <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
              <div className="mx-auto max-w-6xl">{children}</div>
            </main>
          </div>
        </ReadilyProvider>
      </body>
    </html>
  );
}
