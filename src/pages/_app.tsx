import type { AppProps } from 'next/app';
import { Roboto, Assistant } from 'next/font/google';
import Head from 'next/head';
import '../styles/globals.css';
import LoadingBar from '@/components/LoadingBar';
import { AuthProvider } from '@/context/AuthContext';

// Define the fonts
const roboto = Roboto({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto',
});

const assistant = Assistant({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin', 'hebrew'],
  display: 'swap',
  variable: '--font-assistant',
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Event Live Feed</title>
      </Head>
      <main className={`${roboto.variable} ${assistant.variable}`}>
        <AuthProvider>
          <LoadingBar />
          <Component {...pageProps} />
        </AuthProvider>
      </main>
    </>
  );
}
