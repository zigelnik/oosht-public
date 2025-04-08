// src/pages/forgot-password.tsx
import type { NextPage } from "next";
import PasswordResetForm from "@/components/password-reset/PasswordResetForm";
import styles from "@/components/password-reset/password-reset.module.css";

const ForgotPassword: NextPage = () => {
  return (
    <div className={styles.resetContainer}>
      <PasswordResetForm />
    </div>
  );
};

export default ForgotPassword;
