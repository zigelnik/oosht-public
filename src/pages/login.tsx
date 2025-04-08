// src/pages/login.tsx
import type { NextPage } from "next";
import LoginForm from "@/components/login/LoginForm";
import styles from "@/components/login/login.module.css";

const Login: NextPage = () => {
  return (
    <div className={styles.loginContainer}>
      <LoginForm />
    </div>
  );
};

export default Login;
