import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Image from "next/image";
import { 
  sendPasswordResetEmail, 
  confirmPasswordReset, 
  verifyPasswordResetCode 
} from "firebase/auth";
import { auth } from "@/lib/firebaseConfig";
import styles from "./password-reset.module.css";

enum ResetStep {
  REQUEST = 1,
  RESET = 2,
  COMPLETE = 3
}

const PasswordResetForm = () => {
  const router = useRouter();
  const { oobCode, mode } = router.query;
  
  const [step, setStep] = useState<ResetStep>(ResetStep.REQUEST);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionCode, setActionCode] = useState("");
  
  // Check for oobCode in URL params when component mounts
  useEffect(() => {
    if (oobCode && typeof oobCode === 'string' && mode === 'resetPassword') {
      handleVerifyCode(oobCode);
    }
  }, [oobCode, mode]);

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setLoading(true);
    setError("");
    setSuccess("");
    
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(".הודעת איפוס סיסמא נשלחה! אנא בדוק את את הדואר שלך ועקוב אחר הקישור המצורף");
    } catch (err: any) {
      setError(err.message || "Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (code: string) => {
    setLoading(true);
    setError("");
    
    try {
      // Verify the action code is valid
      await verifyPasswordResetCode(auth, code);
      setActionCode(code);
      setStep(ResetStep.RESET);
    } catch (err: any) {
      setError(err.message || "Invalid or expired reset link. Please try again.");
      setStep(ResetStep.REQUEST);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPassword || !confirmPassword) return;
    
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    
    setLoading(true);
    setError("");
    
    try {
      await confirmPasswordReset(auth, actionCode, newPassword);
      setSuccess("Password has been reset successfully!");
      setStep(ResetStep.COMPLETE);
      
      // Redirect to login after a short delay
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className={styles.resetCard}>
      <div className={styles.logoContainer}>
        <img
          src="/assets/icons/logos/oosht_logo.svg"
          alt="Oosht Logo"
          width={208}
          height={79}
          className={styles.logoImage}
        />
      </div>
      
      {step === ResetStep.REQUEST && (
        <>
          <h1 className={styles.title}>אוי, שכחת את הסיסמא?</h1>
          <p className={styles.subtitle}>לא נורא, כולנו מכירים את זה!</p>
          
          <form onSubmit={handleSendEmail} className={styles.form}>
            <label className={styles.inputLabel}>מייל לשליחת קוד איפוס סיסמא</label>
            <input
              type="email"
              className={styles.inputField}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            
            {error && <p className={styles.error}>{error}</p>}
            {success && <p className={styles.success}>{success}</p>}
            
            <button 
              type="submit" 
              className={styles.button}
              disabled={loading}
            >
              {loading ? "שולח..." : "שלח"}
            </button>
          </form>
          
          <div className={styles.linkContainer}>
            <Link href="/login" className={styles.link}>
              חזרה להתחברות
            </Link>
          </div>
        </>
      )}
      
      {step === ResetStep.RESET && (
        <>
          <h1 className={styles.title}>בחר סיסמא חדשה</h1>
          
          <form onSubmit={handleResetPassword} className={styles.form}>
            <label className={styles.inputLabel}>סיסמא חדשה</label>
            <div className={styles.passwordContainer}>
              <input
                type={showPassword ? "text" : "password"}
                className={styles.inputField}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className={styles.passwordToggle}
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "הסתר סיסמא" : "הצג סיסמא"}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  {showPassword ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            
            <label className={styles.inputLabel}>אימות סיסמא</label>
            <div className={styles.passwordContainer}>
              <input
                type={showPassword ? "text" : "password"}
                className={styles.inputField}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className={styles.passwordToggle}
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "הסתר סיסמא" : "הצג סיסמא"}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  {showPassword ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            
            {error && <p className={styles.error}>{error}</p>}
            {success && <p className={styles.success}>{success}</p>}
            
            <button 
              type="submit" 
              className={styles.button}
              disabled={loading}
            >
              {loading ? "מעדכן..." : "עדכן סיסמא"}
            </button>
          </form>
        </>
      )}
      
      {step === ResetStep.COMPLETE && (
        <>
          <h1 className={styles.title}>איפוס הסיסמא הושלם!</h1>
          <p className={styles.subtitle}>הסיסמא שלך עודכנה בהצלחה.</p>
          
          <button 
            className={styles.button}
            onClick={() => router.push('/login')}
          >
            חזרה להתחברות
          </button>
        </>
      )}
    </div>
  );
};

export default PasswordResetForm; 