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
        <p style={{ fontSize: "1.1rem", color: "#555", marginBottom: "2rem" }}>
          Your one-stop solution to manage and display live event content.
        </p>
        <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "center", gap: "1rem" }}>
          <Link href="/login" style={{ padding: "0.75rem 1.5rem", backgroundColor: "#0070f3", color: "white", textDecoration: "none", borderRadius: "5px", fontWeight: "bold" }}>
            Login
          </Link>
          <Link href="/signup" style={{ padding: "0.75rem 1.5rem", backgroundColor: "#eaeaea", color: "#333", textDecoration: "none", borderRadius: "5px", fontWeight: "bold" }}>
            Sign Up
          </Link>
        </div>
      </main>
    </PublicLayout>
  );
};

export default Home;
