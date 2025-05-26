// src/pages/signup.tsx
import type { NextPage } from "next";
import Head from "next/head";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/hooks/useAuth";
import SignupForm from "@/components/signup/SignupForm";
import styles from "@/components/signup/signup.module.css";
import { clearPendingUserData } from "@/utils/authUtils";

const Signup: NextPage = () => {
  const { user, loading, isIncompleteAccount } = useAuth();
  const router = useRouter();
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    // Clear any pending user data when user visits signup page
    // This ensures a fresh start if they're coming back from onboarding
    clearPendingUserData();
    
    // If user is already logged in and has complete account, redirect to dashboard
    if (!loading && user && !isIncompleteAccount) {
      setIsTransitioning(true);
      setTimeout(() => {
        router.push("/dashboard");
      }, 500);
    }
    // If user has incomplete account, they can stay on signup to complete it
  }, [user, loading, isIncompleteAccount, router]);

  // Show loading while checking auth state
  if (loading) {
    return (
      <>
        <Head>
          <title>Oosht Sign Up</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta charSet="utf-8" />
          <html lang="he" dir="rtl" />
        </Head>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '100vh',
          fontFamily: 'Assistant, sans-serif'
        }}>
          טוען...
        </div>
      </>
    );
  }

  // Show transition state
  if (isTransitioning) {
    return (
      <>
        <Head>
          <title>Oosht Sign Up</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta charSet="utf-8" />
          <html lang="he" dir="rtl" />
        </Head>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '100vh',
          fontFamily: 'Assistant, sans-serif',
          backgroundColor: '#f8f9fa',
          transition: 'all 0.3s ease'
        }}>
          מעביר לדשבורד...
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Oosht Sign Up - צרו אלבום לייב</title>
        <meta name="description" content="הירשמו ל-Oosht וצרו אלבום לייב לאירוע שלכם" />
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
