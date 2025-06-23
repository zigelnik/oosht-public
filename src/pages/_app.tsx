import type { AppProps } from 'next/app';
import { Roboto, Assistant } from 'next/font/google';
import Head from 'next/head';
import '../styles/globals.css';
import LoadingBar from '@/components/LoadingBar';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/router';
import Sidebar from '@/components/Sidebar';
import React from 'react';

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
  const router = useRouter();

  const mainContentStyle: React.CSSProperties = {
    paddingTop: '1rem',
    paddingLeft: '270px',
    paddingRight: '1rem',
    transition: 'padding-left 0.3s ease-in-out',
  };

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Event Live Feed</title>
      </Head>
      <main className={`${roboto.variable} ${assistant.variable}`}>
        <LoadingBar />
        <Sidebar />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={router.asPath}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            style={mainContentStyle}
          >
            <Component {...pageProps} />
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  );
} 