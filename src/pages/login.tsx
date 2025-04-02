// src/pages/login.tsx
import { useState } from "react";
import type { NextPage } from "next";
import { useRouter } from "next/router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebaseConfig";
import Link from "next/link";
import PublicLayout from '@/components/layouts/PublicLayout'; // Import the layout

const Login: NextPage = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard"); // Redirect to dashboard once logged in
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <PublicLayout> {/* Wrap the page content with PublicLayout */}
      <div style={{ padding: "2rem" }}>
        <h1>Login</h1>
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ display: "block", marginBottom: "1rem" }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ display: "block", marginBottom: "1rem" }}
          />
          {error && <p style={{ color: "red" }}>{error}</p>}
          <button type="submit">Login</button>
        </form>
        <p style={{ marginTop: "1rem" }}>
          <Link href="/forgot-password">Forgot Password?</Link>
        </p>
        <p>
          Don't have an account? <Link href="/signup">Sign Up</Link>
        </p>
      </div>
    </PublicLayout>
  );
};

export default Login;
