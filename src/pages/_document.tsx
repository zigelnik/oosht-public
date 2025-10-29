// pages/_document.tsx
import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="he" dir="ltr">
      <Head>
        {/* Favicon (classic) */}
        <link rel="icon" href="/favicon.svg" />

        {/* PNG icons (fallbacks + PWA) 
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        */}

        {/* Optional: color for mobile UI */}
        <meta name="theme-color" content="#311f62" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
