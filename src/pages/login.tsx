// src/pages/login.tsx
import type { NextPage } from "next";
import Head from "next/head";
import Link from "next/link";
import LoginForm from "@/components/login/LoginForm";
import styles from "@/components/login/login.module.css";

const Login: NextPage = () => {
  return (
    <>
      <Head>
        <title>Oosht Sign In</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta charSet="utf-8" />
        <html lang="he" dir="rtl" />
      </Head>
      <main className={styles.loginContainer} dir="rtl">
        <LoginForm />
        <Link href="/vendor" className={styles.vendorLink}>
          מעבר לכניסת ספקים
        </Link>
      </main>
    </>
  );
};

export default Login;
