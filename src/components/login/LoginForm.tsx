import { useState } from "react";
import { useRouter } from "next/router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, query, collection, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebaseConfig";
import { signInWithGoogleCentered } from "@/utils/googleSignIn";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import Image from "next/image";
import styles from "./login.module.css";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { isIncompleteAccount, refreshAuth } = useAuth();
  
  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    
    try {
      const result = await signInWithGoogleCentered(auth);
      const user = result.user;

      const displayName = user.displayName ?? "";
      const userEmail = user.email ?? "";

      // Check if user doc exists
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        // New user, create account
        await setDoc(userDocRef, {
          name: displayName,
          email: userEmail,
          role: "eventManager",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        
        // Refresh auth state to reflect the new user document
        await refreshAuth();
        
        // Check if the user has any existing events
        const eventsQuery = query(
          collection(db, "events"),
          where("userId", "==", user.uid)
        );
        const eventsSnapshot = await getDocs(eventsQuery);
        
        if (eventsSnapshot.empty) {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
      } else {
        // Existing user, check if they have events
        const eventsQuery = query(
          collection(db, "events"),
          where("userId", "==", user.uid)
        );
        const eventsSnapshot = await getDocs(eventsQuery);
        
        if (eventsSnapshot.empty) {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      
      // If user has incomplete account, they'll be redirected by AuthContext
      // Otherwise, check if they have events
      const user = auth.currentUser;
      if (user) {
        const eventsQuery = query(
          collection(db, "events"),
          where("userId", "==", user.uid)
        );
        const eventsSnapshot = await getDocs(eventsQuery);
        
        if (eventsSnapshot.empty) {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      
      // Handle specific Firebase auth errors
      if (err.code === 'auth/user-not-found') {
        setError("משתמש לא נמצא. אנא בדקו את כתובת המייל.");
      } else if (err.code === 'auth/wrong-password') {
        setError("סיסמא שגויה. אנא נסו שוב.");
      } else if (err.code === 'auth/invalid-email') {
        setError("כתובת מייל לא תקינה.");
      } else if (err.code === 'auth/user-disabled') {
        setError("החשבון הושבת. אנא פנו לתמיכה.");
      } else if (err.code === 'auth/too-many-requests') {
        setError("יותר מדי ניסיונות. אנא נסו שוב מאוחר יותר.");
      } else {
        setError("שגיאה בהתחברות. אנא בדקו את הפרטים ונסו שוב.");
      }
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
      <div className={styles.loginCard}>
        <div className={styles.logoContainer}>
          <img 
            src="/assets/icons/logos/oosht_logo.svg" 
            alt="Oosht logo" 
            width={208} 
            height={79}
            className={styles.logoImage}
          />
        </div>
        
        <h1 className={styles.formTitle}>ברוך שובך!</h1>
        <form onSubmit={handleLogin} className={styles.form}>
          <div className={styles.formGroup}>
            <label className={styles.inputLabel}>מייל</label>
            <input
              type="email"
              className={styles.inputField}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div className={styles.formGroup}>
            <label className={styles.inputLabel}>סיסמא</label>
            <div className={styles.passwordContainer}>
              <input
                type={showPassword ? "text" : "password"}
                className={styles.inputField}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className={styles.passwordToggle}
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "הסתר סיסמא" : "הראה סיסמא"}
              >
                <img 
                  src={showPassword ?  "/assets/icons/show.svg" : "/assets/icons/hide.svg"} 
                  alt={showPassword ? "הסתר סיסמא" : "הראה סיסמא"}
                  width={22}
                  height={20}
                />
              </button>
            </div>
          </div>

          {error && <p className={styles.error}>{error}</p>}
          
          <div className={styles.forgotPassword}>
            <Link href="/forgot-password" className={styles.link}>שכחת סיסמא?</Link>
          </div>

          <button type="submit" className={styles.primaryBtn} disabled={loading}>
            {loading ? "מתחבר..." : "כניסה"}
          </button>
        </form>

        <div className={styles.separator}>
          <span>או</span>
        </div>

        <button className={styles.googleBtn} onClick={handleGoogleLogin} disabled={loading}>
          <div className={styles.googleIcon}>
            <img 
              src="/assets/icons/logos/google.png" 
              alt=" "
              width={18}
              height={18}
            />
          </div>
          {loading ? "מתחבר..." : "כניסה באמצעות גוגל"}
        </button>
      </div>

      <p className={styles.signUpLink}>
        אין לכם משתמש רשום? <Link href="/signup" className={styles.link}>הירשמו</Link>
      </p>
    </>
  );
};

export default LoginForm; 