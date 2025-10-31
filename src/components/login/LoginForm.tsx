import { useState } from "react";
import { useRouter } from "next/router";
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, query, collection, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebaseConfig";
import Link from "next/link";
import Image from "next/image";
import styles from "./login.module.css";

const LoginForm = () => {
  const googleProvider = new GoogleAuthProvider();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  
  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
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
        
        // Check if the user has any existing events
        router.push("/onboarding");
      } else {
        // Existing user, redirect to dashboard
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Error signing in with Google:", error);
      setError("שגיאה בהתחברות עם גוגל. אנא נסו שוב.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError("שגיאה בהתחברות. אנא בדקו את הפרטים ונסו שוב.");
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
            src="/assets/oosht_logo.svg" 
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
                  src={showPassword ?  "/assets/show.svg" : "/assets/hide.svg"} 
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

          <button type="submit" className={styles.primaryBtn}>
            כניסה
          </button>
        </form>

        <div className={styles.separator}>
          <span>או</span>
        </div>

        <button className={styles.googleBtn} onClick={handleGoogleLogin}>
          <div className={styles.googleIcon}>
            <img 
              src="/assets/google.png" 
              alt=" "
              width={18}
              height={18}
            />
          </div>
          כניסה באמצעות גוגל
        </button>
      </div>

      <p className={styles.signUpLink}>
        אין לכם משתמש רשום? <Link href="/signup" className={styles.link}>הירשמו</Link>
      </p>
    </>
  );
};

export default LoginForm; 