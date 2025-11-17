// src/components/signup/SignupForm.tsx
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebaseConfig";
import { signInWithGoogleCentered } from "@/utils/googleSignIn";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import Image from "next/image";

import styles from "./signup.module.css";

const SignupForm: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const router = useRouter();
  const { user, loading: authLoading, isIncompleteAccount } = useAuth();
  
  // Redirect if user is already authenticated and has complete account
  useEffect(() => {
    if (!authLoading && user && !isIncompleteAccount) {
      setRedirecting(true);
      setTimeout(() => {
        router.push("/dashboard");
      }, 500);
    }
  }, [user, authLoading, isIncompleteAccount, router]);
  
  const handleGoogleSignup = async () => {
    setLoading(true);
    setError("");
    
    try {
      const result = await signInWithGoogleCentered(auth);
      const googleUser = result.user;

      // Check if user already has a document in Firestore
      const userDocRef = doc(db, "users", googleUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        // Existing user, redirect to dashboard
        setRedirecting(true);
        setTimeout(() => {
          router.push("/dashboard");
        }, 500);
      } else {
        // Store name and email in localStorage for use during onboarding
        localStorage.setItem('pendingUserName', googleUser.displayName || '');
        localStorage.setItem('pendingUserEmail', googleUser.email || '');
        localStorage.setItem('pendingAuthMethod', 'google');
        localStorage.setItem('pendingGoogleUser', JSON.stringify({
          uid: googleUser.uid,
          email: googleUser.email,
          displayName: googleUser.displayName,
          photoURL: googleUser.photoURL
        }));
        
        // New user, redirect to onboarding with smooth transition
        setRedirecting(true);
        setTimeout(() => {
          router.push("/onboarding");
        }, 500);
      }
    } catch (error: any) {
      console.error("Error signing in with Google:", error);
      
      // Handle specific error messages
      if (error.message?.includes('blocked')) {
        setError("החלון נחסם. אנא אפשרו חלונות קופצים עבור האתר הזה ונסו שוב.");
      } else if (error.message?.includes('cancelled') || error.code === 'auth/cancelled-popup-request') {
        // User cancelled or closed popup - don't show error, just silently fail
        setError("");
      } else if (error.code === 'auth/popup-blocked') {
        setError("החלון נחסם. אנא אפשרו חלונות קופצים עבור האתר הזה ונסו שוב.");
      } else if (error.code === 'auth/popup-closed-by-user') {
        // User closed popup - silently handle
        setError("");
      } else if (error.code === 'auth/cancelled-popup-request') {
        // Popup was cancelled - silently handle
        setError("");
      } else {
        setError("שגיאה בהתחברות עם גוגל. אנא נסו שוב.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      // Validate input
      if (!name.trim()) {
        setError("אנא הזינו שם מלא");
        return;
      }
      
      if (!email.trim()) {
        setError("אנא הזינו כתובת מייל");
        return;
      }
      
      if (!password.trim()) {
        setError("אנא הזינו סיסמא");
        return;
      }
      
      if (password.length < 6) {
        setError("הסיסמא חייבת להכיל לפחות 6 תווים");
        return;
      }

      // Store credentials temporarily in localStorage (will be used after onboarding)
      localStorage.setItem('pendingUserName', name);
      localStorage.setItem('pendingUserEmail', email);
      localStorage.setItem('pendingUserPassword', password);
      localStorage.setItem('pendingAuthMethod', 'email');
      
      // Redirect to onboarding with smooth transition
      setRedirecting(true);
      setTimeout(() => {
      router.push("/onboarding");
      }, 500);
      
    } catch (err: any) {
      setError("שגיאה ברישום. אנא נסו שוב.");
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className={styles.signupContainer}>
      <div className={styles.overlap}>
        <div className={styles.background}>
          <div className={styles.blurryGradient}>
            <img 
              src="/assets/backgrounds/bg_sign.svg"
              alt="Background pattern"
              width={1920}
              height={1024}
              className={styles.backgroundImage}
            />
            <img 
              src="/assets/backgrounds/bg_sign_p.svg"
              alt="Mobile background pattern"
              width={393}
              height={852}
              className={styles.mobileBackgroundImage}
            />
          </div>
        </div>
        
        <div className={styles.formWrapper}>
    <div className={styles.signupCard}>
      <div className={styles.logoContainer}>
              <img 
                src="/assets/icons/logos/oosht_logo.svg" 
                alt="Oosht logo" 
                width={208} 
                height={220}
                className={styles.logo}
              />
      </div>
      
            <h1 className={styles.formTitle}>בואו נתחיל בלהירשם</h1>
      <form onSubmit={handleSignup} className={styles.form}>
        <div className={styles.formGroup}>
                <label className={styles.inputLabel}>
                  <span>שם מלא</span>
          <input
            type="text"
            className={styles.inputField}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
                    disabled={loading}
          />
                </label>
        </div>
        
        <div className={styles.formGroup}>
                <label className={styles.inputLabel}>
                  <span>מייל</span>
          <input
            type="email"
            className={styles.inputField}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
                    disabled={loading}
          />
                </label>
        </div>
        
        <div className={styles.formGroup}>
                <label className={styles.inputLabel}>
                  <span>סיסמא</span>
          <div className={styles.passwordContainer}>
            <input
              type={showPassword ? "text" : "password"}
              className={styles.inputField}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
                      disabled={loading}
            />
            <button 
              type="button" 
              className={styles.passwordToggle}
              onClick={togglePasswordVisibility}
              aria-label={showPassword ? "Hide password" : "Show password"}
                      disabled={loading}
                    >
                      <img 
                        src={showPassword ?  "/assets/icons/show.svg": "/assets/icons/hide.svg"} 
                        alt={showPassword ? "Hide password" : "Show password"}
                        width={22}
                        height={20}
                      />
            </button>
          </div>
                </label>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.termsContainer}>
                בהתחברותכם ל- Oosht אתם מציינים שאתם מסכימים ל
                <Link href="#" className={styles.termsLink}> תנאי השימוש </Link>
                ו
                <Link href="#" className={styles.termsLink}> מדיניות הפרטיות </Link>
                שלנו
        </div>

              <button type="submit" className={styles.primaryBtn} disabled={loading || redirecting}>
                {redirecting ? "מעביר לשלב הבא..." : loading ? "מכין..." : "צרו אלבום לייב"}
        </button>
      </form>

      <div className={styles.separator}>
              <span className={styles.line}></span>
              <span className={styles.orText}>או</span>
              <span className={styles.line}></span>
      </div>

            <button className={styles.googleBtn} onClick={handleGoogleSignup} disabled={loading || redirecting}>
              <img 
                src="/assets/icons/logos/google.png" 
                alt="Google icon"
                width={18}
                height={18}
              />
              {redirecting ? "מעביר..." : loading ? "מתחבר..." : "רישום באמצעות גוגל"}
      </button>
          </div>

      <p className={styles.signInLink}>
            כבר יש לכם משתמש רשום?
            <Link href="/login" className={styles.link}> התחברו</Link>
      </p>
        </div>
      </div>
    </div>
  );
};

export default SignupForm;
