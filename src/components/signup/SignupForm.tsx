// src/components/signup/SignupForm.tsx
import { useState } from "react";
import { useRouter } from "next/router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebaseConfig";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import Link from "next/link";
import Image from "next/image";

import styles from "./signup.module.css";

const SignupForm: React.FC = () => {
  const googleProvider = new GoogleAuthProvider();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  
  const handleGoogleSignup = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const displayName = user.displayName ?? "";
      const userEmail = user.email ?? "";

      // Check if user doc exists
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        // If doc doesn't exist, create one (new user)
        await setDoc(userDocRef, {
          name: displayName,
          email: userEmail,
          role: "eventManager",
          createdAt: serverTimestamp(),
        });
        
        // Redirect new users to onboarding
        router.push("/onboarding");
      } else {
        // Existing user, redirect to dashboard
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Error signing in with Google:", error);
      setError("Failed to sign in with Google. Please try again.");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name,
        email,
        role: "eventManager",
        createdAt: serverTimestamp(),
      });

      router.push("/onboarding");
    } catch (err: any) {
      setError(err.message);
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
            <Image 
              src="/assets/blurry-gradient.svg"
              alt="Background pattern"
              width={1920}
              height={1024}
              priority
              className={styles.backgroundImage}
            />
            <Image 
              src="/assets/blurry-gradient-phone.svg"
              alt="Mobile background pattern"
              width={393}
              height={852}
              priority
              className={styles.mobileBackgroundImage}
            />
          </div>
        </div>
        
        <div className={styles.formWrapper}>
          <div className={styles.signupCard}>
            <div className={styles.logoContainer}>
              <Image 
                src="/assets/oosht_logo.svg" 
                alt="Oosht logo" 
                width={208} 
                height={220}
                priority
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
                    />
                    <button 
                      type="button" 
                      className={styles.passwordToggle}
                      onClick={togglePasswordVisibility}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      <Image 
                        src={showPassword ? "/assets/hide.svg" : "/assets/show.svg"} 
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

              <button type="submit" className={styles.primaryBtn}>
                צרו אלבום לייב
              </button>
            </form>

            <div className={styles.separator}>
              <span className={styles.line}></span>
              <span className={styles.orText}>או</span>
              <span className={styles.line}></span>
            </div>

            <button className={styles.googleBtn} onClick={handleGoogleSignup}>
              <Image 
                src="/assets/google-icon.svg" 
                alt="Google icon"
                width={18}
                height={18}
              />
              רישום באמצעות גוגל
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
