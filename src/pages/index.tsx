// src/pages/index.tsx
import Link from "next/link";
import type { NextPage } from "next";
import Head from "next/head";
import PublicLayout from '@/components/layouts/PublicLayout';

const Home: NextPage = () => {
  return (
    <PublicLayout>
      <Head>
        <title>Event Live Feed App</title>
      </Head>
      <main style={{ textAlign: "center", padding: "2rem" }}>
        <h1>Welcome to Event Live Feed</h1>
        <p>Your one-stop solution to manage and display live event content.</p>
        <div style={{ marginTop: "1.5rem" }}>
        <Link href="/login">Login</Link>

          <Link href="/signup">Sign Up</Link>
        </div>
      </main>
    </PublicLayout>
  );
};

export default Home;
