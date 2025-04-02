// src/pages/forgot-password.tsx
import { useState } from "react";
import type { NextPage } from "next";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../lib/firebaseConfig";
import Link from "next/link";
import PublicLayout from '@/components/layouts/PublicLayout';

const ForgotPassword: NextPage = () => {
  const [email, setEmail] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent!");
      setError("");
    } catch (err: any) {
      setError(err.message);
      setMessage("");
    }
  };

  return (
    <PublicLayout>
      <div style={{ padding: "2rem" }}>
        <h1>Forgot Password</h1>
        <form onSubmit={handleReset}>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ display: "block", marginBottom: "1rem" }}
          />
          <button type="submit">Reset Password</button>
        </form>
        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}
        <p style={{ marginTop: "1rem" }}>
          <Link href="/login">Back to Login</Link>
        </p>
      </div>
    </PublicLayout>
  );
};

export default ForgotPassword;
