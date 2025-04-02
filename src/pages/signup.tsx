// src/pages/signup.tsx
import { useState } from "react";
import type { NextPage } from "next";
import { useRouter } from "next/router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebaseConfig";
import Link from "next/link";
import PublicLayout from '@/components/layouts/PublicLayout';

const Signup: NextPage = () => {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name: name,
        email: email,
        role: "eventManager",
        createdAt: serverTimestamp(),
      });

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <PublicLayout>
      <div style={{ padding: "2rem" }}>
        <h1>Sign Up</h1>
        <form onSubmit={handleSignup}>
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ display: "block", marginBottom: "1rem" }}
          />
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
          <button type="submit">Sign Up</button>
        </form>
        <p style={{ marginTop: "1rem" }}>
          Already have an account? <Link href="/login">Login</Link>
        </p>
      </div>
    </PublicLayout>
  );
};

export default Signup;
