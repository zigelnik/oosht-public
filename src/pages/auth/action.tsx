import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import PasswordResetForm from '@/components/password-reset/PasswordResetForm';
import styles from '@/components/password-reset/password-reset.module.css';

const AuthAction = () => {
  const router = useRouter();
  const { mode } = router.query;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If no mode is provided, redirect to home
    if (router.isReady && !mode) {
      router.push('/');
    } else if (router.isReady) {
      setLoading(false);
    }
  }, [router, mode]);

  if (loading) {
    return (
      <div className={styles.resetContainer}>
        <div className={styles.loadingContainer}>Loading...</div>
      </div>
    );
  }

  // Handle different action modes
  switch (mode) {
    case 'resetPassword':
      return (
        <div className={styles.resetContainer}>
          <PasswordResetForm />
        </div>
      );
    // Add other action types if needed (verifyEmail, etc.)
    default:
      router.push('/');
      return null;
  }
};

export default AuthAction; 