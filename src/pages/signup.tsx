// src/pages/signup.tsx
import type { NextPage } from "next";
import Head from "next/head";
import SignupForm from "@/components/signup/SignupForm";
import styles from "@/components/signup/signup.module.css";

const Signup: NextPage = () => {
  return (
    <>
      <Head>
        <title>Oosht Sign Up</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta charSet="utf-8" />
        <html lang="he" dir="rtl" />
      </Head>
      <main className={styles.signupContainer} dir="rtl">
        <SignupForm />
      </main>
    </>
  );
};

export default Signup;
