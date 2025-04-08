// src/pages/signup.tsx
import type { NextPage } from "next";
import PublicLayout from "@/components/layouts/PublicLayout";
import SignupForm from "@/components/signup/SignupForm";
import styles from "@/components/signup/signup.module.css";

const Signup: NextPage = () => {
  return (
    <div className={styles.signupContainer}>
      <SignupForm />
    </div>
  );
};

export default Signup;
